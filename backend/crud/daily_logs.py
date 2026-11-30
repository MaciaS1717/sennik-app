from datetime import date, datetime, timedelta
from typing import Optional, Tuple, Sequence

from sqlmodel import Session, select

from ..models import DailyLog, User
from ..models.daily_log import NapType, ScreensLastHour
from ..schemas.daily_logs import DailyLogCreateMorning, DailyLogUpdateEvening, DailyLogUpdate

def _get_daily_log_for_date(db: Session, user_id: int, log__date: date) -> Optional[DailyLog]:
    statement= select(DailyLog).where(
        DailyLog.user_id == user_id,
        DailyLog.date == log__date,
    )
    return db.exec(statement).first()

def _get_or_create_daily_log(db: Session, user_id: int, log__date: date) -> DailyLog:
    log = _get_daily_log_for_date(db, user_id, log__date)
    if log is None:
        log = DailyLog(user_id=user_id, date=log__date)
        db.add(log)
        db.commit()
        db.refresh(log)
    return log

def _validate_sleep_time(
    sleep_start: Optional[datetime],
    sleep_end: Optional[datetime],
) -> None:
    if sleep_start is None or sleep_end is None:
        return

    delta_sleep = sleep_end - sleep_start
    if delta_sleep.total_seconds() < 0 or delta_sleep.total_seconds() > 18 * 3600:
        raise ValueError("Czas w łóżku musi być między 0 a 18 godzin.")

#data wpisu to dzień pobudki - dzięki temu sen trafia do rekordu D (logika D / D+1)
def _validate_log_date(log_date: date, sleep_end: Optional[datetime]) -> None:
    if sleep_end is None:
        return

    if sleep_end.date() != log_date:
        raise ValueError("Data wpisu musi być taka sama jak data zakończenia snu.")

def _compute_sleep_duration(user: User, log: DailyLog) -> Optional[float]:
    if log.sleep_start is None or log.sleep_end is None:
        return None
    
    typical_latency = user.typical_sleep_latency
    extra_latency = log.sleep_latency_extra or 0
    latency_seconds = (typical_latency + extra_latency) * 60
    sleep_time_wit_latency = (log.sleep_end - log.sleep_start).total_seconds()
    total_sleep_time = sleep_time_wit_latency - latency_seconds
    if total_sleep_time < 0:
        return 0.0
    return round(total_sleep_time / 3600, 2)  # godziny z dwoma miejscami po przecinku

def _compute_day_score(log: DailyLog) -> Optional[float]:
    if log.sleep_quality is None or log.morning_energy is None or log.day_rating is None:
        return None
    score = (  #srednia ważona
        log.sleep_quality * 0.25 +
        log.morning_energy * 0.25 +
        log.day_rating * 0.5
    )
    return round(score, 2)

def create_or_update_morning_log(db: Session, user: User, payload: DailyLogCreateMorning) -> DailyLog:
    _validate_sleep_time(payload.sleep_start, payload.sleep_end)
    _validate_log_date(payload.date, payload.sleep_end)

    log= _get_or_create_daily_log(db, user.id, payload.date)

    log.sleep_start = payload.sleep_start
    log.sleep_latency_extra = payload.sleep_latency_extra
    log.sleep_end = payload.sleep_end
    log.sleep_quality = payload.sleep_quality
    log.night_awakenings = payload.night_awakenings
    log.morning_energy = payload.morning_energy

    log.sleep_duration = _compute_sleep_duration(user, log)
    log.day_score = _compute_day_score(log) #może być None jeśli brak danych
    log.updated_at = datetime.utcnow()
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

def create_or_update_evening_log(db: Session, user: User, payload: DailyLogUpdateEvening) -> Tuple[DailyLog, DailyLog]:
    base_date= payload.date
    #dzien D
    today_log= _get_or_create_daily_log(db, user.id, base_date)
    if payload.day_rating is not None:
        today_log.day_rating = payload.day_rating
    today_log.day_score = _compute_day_score(today_log)
    today_log.updated_at = datetime.utcnow()

    #dzien D+1
    next_date= base_date + timedelta(days=1)
    tomorrow_log= _get_or_create_daily_log(db, user.id, next_date)
    if payload.stress_level is not None:
        tomorrow_log.stress_level = payload.stress_level
    if payload.coffee_last_6h is not None:
        tomorrow_log.coffee_last_6h = payload.coffee_last_6h
    if payload.alcohol_last_4h is not None:
        tomorrow_log.alcohol_last_4h = payload.alcohol_last_4h
    if payload.screens_last_hour is not None:
        tomorrow_log.screens_last_hour = ScreensLastHour(payload.screens_last_hour)
    if payload.nap_type is not None:
        tomorrow_log.nap_type = NapType(payload.nap_type)
    
    tomorrow_log.updated_at = datetime.utcnow()
    db.add(today_log)
    db.add(tomorrow_log)
    db.commit()
    db.refresh(today_log)
    db.refresh(tomorrow_log)
    return today_log, tomorrow_log

#odczytuje zapisany raport wieczorny z dnia D: ocena dnia jest w wierszu D,
#a stres i nawyki w wierszu D+1 (pola puste = wieczór jeszcze nie zapisany)
def get_evening_log(db: Session, user_id: int, base_date: date) -> DailyLogUpdateEvening:
    today_log = _get_daily_log_for_date(db, user_id, base_date)
    tomorrow_log = _get_daily_log_for_date(db, user_id, base_date + timedelta(days=1))

    evening = DailyLogUpdateEvening(date=base_date)
    if today_log is not None:
        evening.day_rating = today_log.day_rating
    if tomorrow_log is not None:
        evening.stress_level = tomorrow_log.stress_level
        evening.coffee_last_6h = tomorrow_log.coffee_last_6h
        evening.alcohol_last_4h = tomorrow_log.alcohol_last_4h
        evening.screens_last_hour = tomorrow_log.screens_last_hour
        evening.nap_type = tomorrow_log.nap_type
    return evening

#pobiera listę logów danego usera
def get_user_daily_logs(
    db: Session,
    user_id: int,
    include_today: bool = True,
    limit: int = 50,
    offset: int = 0,
) -> Sequence[DailyLog]:
    statement = select(DailyLog).where(
        DailyLog.user_id == user_id,
        DailyLog.date <= date.today(), #bez wierszy z przyszłą datą (tych niedokończonych)
    )

    if not include_today:
        statement = statement.where(DailyLog.date < date.today())

    statement = (
        statement
        .order_by(DailyLog.date.desc())
        .offset(offset)
        .limit(limit)
    )

    return db.exec(statement).all()

#pobiera log danego usera po jego ID
def get_user_daily_log_by_id(
    db: Session,
    user_id: int,
    log_id: int,
) -> Optional[DailyLog]:
    statement = select(DailyLog).where(
        DailyLog.id == log_id,
        DailyLog.user_id == user_id,
    )
    return db.exec(statement).first()

# aktualizuje log danego usera po jego ID
def update_user_daily_log(
    db: Session,
    user: User,
    log: DailyLog,
    payload: DailyLogUpdate,
) -> DailyLog:
    update_data = payload.model_dump(exclude_unset=True)

    sleep_start = update_data.get("sleep_start", log.sleep_start)
    sleep_end = update_data.get("sleep_end", log.sleep_end)
    _validate_sleep_time(sleep_start, sleep_end)
    _validate_log_date(log.date, sleep_end)

    for field, value in update_data.items():
        setattr(log, field, value)

    log.sleep_duration = _compute_sleep_duration(user, log)
    log.day_score = _compute_day_score(log)
    log.updated_at = datetime.utcnow()

    db.add(log)
    db.commit()
    db.refresh(log)
    return log
