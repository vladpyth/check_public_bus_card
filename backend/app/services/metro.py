import re

import httpx
from bs4 import BeautifulSoup
from fastapi import HTTPException, status

from app.config import settings

NOT_FOUND_MARKERS = (
    "не найден",
    "не найдена",
    "неверно",
    "неверный",
    "ошибка",
    "не удалось",
)


class MetroCardInfo:
    def __init__(self, as_of_text: str | None, details: str | None, raw_html: str):
        self.as_of_text = as_of_text
        self.details = details
        self.raw_html = raw_html


def _parse_metro_html(html: str) -> MetroCardInfo:
    soup = BeautifulSoup(html, "html.parser")
    container = soup.select_one(".container-items")
    if container is None:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Неожиданный ответ от сайта метрополитена",
        )

    text = container.get_text(" ", strip=True).lower()
    if any(marker in text for marker in NOT_FOUND_MARKERS) and "имеются следующие сведения" not in text:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Карта не найдена или номер указан неверно")

    message_state = container.select_one(".message-state")
    as_of_text = message_state.get_text(strip=True) if message_state else None

    details = None
    for paragraph in container.find_all("p"):
        classes = paragraph.get("class") or []
        if "message" in classes:
            continue
        paragraph_text = paragraph.get_text(" ", strip=True)
        if paragraph_text:
            details = paragraph_text
            break

    if not details and not as_of_text:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Карта не найдена или номер указан неверно")

    return MetroCardInfo(as_of_text=as_of_text, details=details, raw_html=html)


async def fetch_card_info(card_number: str) -> MetroCardInfo:
    digits = re.sub(r"\D", "", card_number)
    if len(digits) != 16:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Номер карты должен содержать 16 цифр")

    headers = {
        "X-Requested-With": "XMLHttpRequest",
        "Referer": "https://metropoliten.by/",
        "User-Agent": "BusCart/1.0",
    }

    async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as client:
        await client.get("https://metropoliten.by/", headers=headers)
        response = await client.post(
            settings.metro_ajax_url,
            data={"FILTER[UF_NUMBER]": f"%{digits}%", "language": "ru"},
            headers=headers,
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Сайт метрополитена временно недоступен",
        )

    response.encoding = "utf-8"
    return _parse_metro_html(response.text)
