from typing import Optional

from sqlmodel import Session, select

from backend.schemas.user import UserCreate

from ..models import DailyLog, User
from ..auth.security import hash_password, verify_password


def get_user_by_email(db: Session, email: str) -> Optional[User]: 
    #zwraca usera lub None
    statement = select(User).where(User.email == email)
    return db.exec(statement).first()


def create_user(db: Session, user_in: UserCreate) -> User:
    user = User(
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
        name=user_in.name,
        gender=user_in.gender,
        age=user_in.age,
        typical_sleep_latency=user_in.typical_sleep_latency,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    #zwraca usera lub None jesli logowanie sie nie powiodlo
    user = get_user_by_email(db, email)
    if not user:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user

def save_user(db: Session, user: User) -> User:
    # Zapis zmian w koncie (czas zasypiania, hasło, e-mail)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def delete_user(db: Session, user: User) -> None:
    # Najpierw wpisy, bo daily_logs.user_id nie ma kaskadowego usuwania.
    # Wszystko w jednej transakcji: błąd w połowie niczego nie usunie.
    logs = db.exec(select(DailyLog).where(DailyLog.user_id == user.id)).all()
    for log in logs:
        db.delete(log)
    db.flush()
    db.delete(user)
    db.commit()
