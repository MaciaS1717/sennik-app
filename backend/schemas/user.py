#walidacja user
from pydantic import BaseModel, EmailStr, Field
from ..models.user import Gender

# Granice jak w formularzach frontendu (rejestracja, konto)
PASSWORD_MIN = 6
LATENCY_MAX = 120  # minuty


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=PASSWORD_MIN)
    name: str = Field(min_length=1, max_length=100)
    gender: Gender
    age: int = Field(ge=1, le=120)
    typical_sleep_latency: int = Field(ge=0, le=LATENCY_MAX)  # minuty

class UserRead(BaseModel):
    id: int
    email: EmailStr
    name: str
    gender: Gender
    age: int
    typical_sleep_latency: int  # minuty
    class Config:
        from_attributes = True


# Zmiana czasu zasypiania (działa na nowe wpisy; zapisane noce zostają bez zmian)
class UserUpdate(BaseModel):
    typical_sleep_latency: int = Field(ge=0, le=LATENCY_MAX)


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=PASSWORD_MIN)


# Nowy e-mail potwierdzony hasłem
class EmailChange(BaseModel):
    email: EmailStr
    password: str


class AccountDelete(BaseModel):
    password: str
