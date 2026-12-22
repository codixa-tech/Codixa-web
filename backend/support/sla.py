"""The SLA clock: response and resolution deadlines counted in Codixa's working hours only.

Working hours are Sunday to Thursday, 09:00-17:00 Cairo time, except official holidays.
Keep the numbers here in step with src/lib/sla.js, which draws the same clock on /sla.
"""
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Africa/Cairo")
OPEN, CLOSE = time(9), time(17)
WORKDAYS = {6, 0, 1, 2, 3}  # date.weekday(): Sunday to Thursday
HOUR = 3600
DAY = 8 * HOUR  # one business day

# Working seconds from ticket registration; `escalate` is how far past the resolution deadline
# the ticket goes to the CEO (None: escalated as soon as it is registered).
TARGETS = {
    "urgent": {"response": 2 * HOUR, "resolve": 8 * HOUR, "escalate": None},
    "medium": {"response": 8 * HOUR, "resolve": 3 * DAY, "escalate": 1 * DAY},
    "low": {"response": 1 * DAY, "resolve": 7 * DAY, "escalate": 3 * DAY},
}


def window(day: date, holidays=frozenset()):
    """Opening and closing time of a day, or None when the clock does not run at all."""
    if day.weekday() not in WORKDAYS or day in holidays:
        return None
    return datetime.combine(day, OPEN, TZ), datetime.combine(day, CLOSE, TZ)


def add(start: datetime, seconds: float, holidays=frozenset()) -> datetime:
    """The moment `seconds` of working time have passed since `start`."""
    cur = start.astimezone(TZ)
    day, left = cur.date(), seconds
    while True:
        w = window(day, holidays)
        if w:
            begin = max(cur, w[0])
            available = (w[1] - begin).total_seconds()
            if available > 0:
                if left <= available:
                    return begin + timedelta(seconds=left)
                left -= available
        day += timedelta(days=1)


def between(a: datetime, b: datetime, holidays=frozenset()) -> int:
    """Working seconds between two moments."""
    a, b = a.astimezone(TZ), b.astimezone(TZ)
    total, day = 0.0, a.date()
    while day <= b.date():
        w = window(day, holidays)
        if w:
            total += max(0.0, (min(b, w[1]) - max(a, w[0])).total_seconds())
        day += timedelta(days=1)
    return int(total)
