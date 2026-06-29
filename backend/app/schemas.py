from datetime import datetime

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: EmailStr
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class CardCreate(BaseModel):
    card_number: str = Field(min_length=16, max_length=19)
    label: str | None = Field(default=None, max_length=100)

    @field_validator("card_number")
    @classmethod
    def normalize_card_number(cls, value: str) -> str:
        digits = "".join(ch for ch in value if ch.isdigit())
        if len(digits) != 16:
            raise ValueError("Номер карты должен содержать 16 цифр")
        return digits


class CardOut(BaseModel):
    id: int
    card_number: str
    label: str | None
    created_at: datetime
    masked_number: str

    model_config = {"from_attributes": True}


class CardInfo(BaseModel):
    as_of_text: str | None = None
    details: str | None = None
    fetched_at: datetime | None = None


class CardWithInfo(CardOut):
    info: CardInfo | None = None
