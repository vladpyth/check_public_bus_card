from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, mask_card_number
from app.database import get_db
from app.models import CardSnapshot, TransitCard, User
from app.schemas import CardCreate, CardInfo, CardOut, CardWithInfo
from app.services.metro import fetch_card_info

router = APIRouter(prefix="/cards", tags=["cards"])


def _card_out(card: TransitCard) -> CardOut:
    return CardOut(
        id=card.id,
        card_number=card.card_number,
        label=card.label,
        created_at=card.created_at,
        masked_number=mask_card_number(card.card_number),
    )


def _latest_snapshot(card: TransitCard) -> CardInfo | None:
    if not card.snapshots:
        return None
    snapshot = card.snapshots[0]
    return CardInfo(
        as_of_text=snapshot.as_of_text,
        details=snapshot.details,
        fetched_at=snapshot.fetched_at,
    )


@router.get("", response_model=list[CardWithInfo])
async def list_cards(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cards = (
        db.query(TransitCard)
        .filter(TransitCard.user_id == current_user.id)
        .order_by(TransitCard.created_at.desc())
        .all()
    )
    return [CardWithInfo(**_card_out(card).model_dump(), info=_latest_snapshot(card)) for card in cards]


@router.post("", response_model=CardWithInfo, status_code=status.HTTP_201_CREATED)
async def add_card(
    payload: CardCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(TransitCard)
        .filter(TransitCard.user_id == current_user.id, TransitCard.card_number == payload.card_number)
        .first()
    )
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Эта карта уже привязана")

    metro_info = await fetch_card_info(payload.card_number)

    card = TransitCard(user_id=current_user.id, card_number=payload.card_number, label=payload.label)
    db.add(card)
    db.flush()

    snapshot = CardSnapshot(
        card_id=card.id,
        as_of_text=metro_info.as_of_text,
        details=metro_info.details,
        raw_html=metro_info.raw_html,
    )
    db.add(snapshot)
    db.commit()
    db.refresh(card)

    return CardWithInfo(**_card_out(card).model_dump(), info=_latest_snapshot(card))


@router.get("/{card_id}", response_model=CardWithInfo)
async def get_card(
    card_id: int,
    refresh: bool = False,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    card = (
        db.query(TransitCard)
        .filter(TransitCard.id == card_id, TransitCard.user_id == current_user.id)
        .first()
    )
    if card is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Карта не найдена")

    if refresh:
        metro_info = await fetch_card_info(card.card_number)
        snapshot = CardSnapshot(
            card_id=card.id,
            as_of_text=metro_info.as_of_text,
            details=metro_info.details,
            raw_html=metro_info.raw_html,
        )
        db.add(snapshot)
        db.commit()
        db.refresh(card)

    return CardWithInfo(**_card_out(card).model_dump(), info=_latest_snapshot(card))


@router.delete("/{card_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_card(
    card_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    card = (
        db.query(TransitCard)
        .filter(TransitCard.id == card_id, TransitCard.user_id == current_user.id)
        .first()
    )
    if card is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Карта не найдена")
    db.delete(card)
    db.commit()
