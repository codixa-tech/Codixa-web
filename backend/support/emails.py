"""Ticket e-mails: alert for the owner, receipt and updates for the client. Sent through core's outbox."""
from django.conf import settings
from django.template.loader import render_to_string
from django.utils import timezone

from core.models import SiteSettings
from core.services import notify

from .models import Ticket
from . import sla

PRIORITY = {"ar": {"urgent": "عاجل", "medium": "متوسط", "low": "منخفض"}, "en": {"urgent": "Urgent", "medium": "Medium", "low": "Low"}}
STATUS = {
    "ar": {"new": "مسجّلة", "in_progress": "قيد العمل", "waiting": "في انتظار ردك", "workaround": "حل مؤقت", "resolved": "تم الحل", "closed": "مغلقة"},
    "en": {"new": "Registered", "in_progress": "In progress", "waiting": "Waiting for your reply", "workaround": "Workaround in place", "resolved": "Resolved", "closed": "Closed"},
}
TEXT = {
    "ar": {
        "receipt": "سجّلنا تذكرتك", "update": "تحديث على تذكرتك", "number": "رقم التذكرة", "priority": "الأولوية", "status": "الحالة",
        "response": "الرد الأول قبل", "resolve": "الحل أو الحل المؤقت قبل", "fix": "الموعد المتوقع للحل النهائي",
        "button": "متابعة التذكرة", "foot": "المواعيد محسوبة بساعات العمل: الأحد إلى الخميس، 9 صباحًا إلى 5 مساءً بتوقيت القاهرة، ما عدا الإجازات الرسمية.",
    },
    "en": {
        "receipt": "Your ticket is registered", "update": "Update on your ticket", "number": "Ticket number", "priority": "Priority", "status": "Status",
        "response": "First response by", "resolve": "Solution or workaround by", "fix": "Expected date of the final fix",
        "button": "Track the ticket", "foot": "Times are counted in working hours: Sunday to Thursday, 9 AM to 5 PM Cairo time, except official holidays.",
    },
}


def _when(d) -> str:
    return d.astimezone(sla.TZ).strftime("%Y-%m-%d %H:%M")


def _send(to, subject, ctx, reply_to=""):
    ctx = {"foot": "", "note": "", **ctx}
    return notify.queue(
        to=to,
        reply_to=reply_to,
        subject=subject,
        text=render_to_string("support/ticket.txt", ctx),
        html=render_to_string("support/ticket.html", ctx),
    )


def notify_owner(t: Ticket, clock: dict):
    """Tickets carry contractual deadlines, so this alert ignores the message/order notification switches."""
    to = notify.recipient(SiteSettings.load())
    if not to:
        return None
    rows = [
        ("الأولوية", PRIORITY["ar"][t.priority]), ("الشركة", t.company), ("الاسم", t.name), ("البريد", t.email), ("الهاتف", t.phone),
        ("النظام", t.system_name), ("الرد الأول قبل", _when(clock["responseDue"])), ("الحل قبل", _when(clock["resolveDue"])),
    ]
    return _send(to, f"[{PRIORITY['ar'][t.priority]}] {t.number}: {t.subject}", {
        "lang": "ar", "dir": "rtl", "title": f"تذكرة دعم جديدة {t.number}", "rows": [r for r in rows if r[1]],
        "note": f"{t.subject}\n\n{t.description}", "url": f"{settings.PUBLIC_BASE_URL}/dashboard/tickets?open={t.pk}", "button": "فتح في لوحة التحكم",
    }, reply_to=t.email)


def notify_client(t: Ticket, clock: dict, *, update=False):
    """The receipt repeats nothing the visitor typed, so the form cannot be used to mail text to strangers."""
    x = TEXT[t.lang]
    rows = [(x["number"], t.number), (x["priority"], PRIORITY[t.lang][t.priority]), (x["status"], STATUS[t.lang][t.status])]
    if not t.responded_at:
        rows.append((x["response"], _when(clock["responseDue"])))
    if not t.fixed_at and not t.paused_at:
        rows.append((x["resolve"], _when(clock["resolveDue"])))
    if t.final_fix_date and t.status not in Ticket.DONE:
        rows.append((x["fix"], t.final_fix_date.isoformat()))
    base = settings.PUBLIC_BASE_URL + ("/en" if t.lang == "en" else "")
    title = x["update" if update else "receipt"]
    return _send(t.email, f"{t.number}: {title}", {
        "lang": t.lang, "dir": "rtl" if t.lang == "ar" else "ltr", "title": title, "rows": rows,
        "note": t.public_note if update else "", "url": f"{base}/sla?ticket={t.number}#ticket", "button": x["button"], "foot": x["foot"],
    }, reply_to=notify.recipient(SiteSettings.load()))
