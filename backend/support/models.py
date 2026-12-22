"""Support tickets registered on codixa.tech/sla, the official support channel in client contracts."""
from django.db import IntegrityError, models, transaction
from django.utils import timezone

from core.models import TimeStamped

from . import sla


class Holiday(models.Model):
    """Official holiday in Egypt: the SLA clock does not run on this day."""

    date = models.DateField(unique=True)
    name = models.CharField(max_length=120, blank=True)

    class Meta:
        ordering = ["date"]

    def __str__(self):
        return f"{self.date} {self.name}".strip()

    @classmethod
    def dates(cls) -> frozenset:
        return frozenset(cls.objects.values_list("date", flat=True))


class Ticket(TimeStamped):
    class Priority(models.TextChoices):
        URGENT = "urgent", "Urgent"
        MEDIUM = "medium", "Medium"
        LOW = "low", "Low"

    class Status(models.TextChoices):
        NEW = "new", "New"
        IN_PROGRESS = "in_progress", "In progress"
        WAITING = "waiting", "Waiting for client"
        WORKAROUND = "workaround", "Workaround provided"
        RESOLVED = "resolved", "Resolved"
        CLOSED = "closed", "Closed"

    FIXED = {Status.WORKAROUND, Status.RESOLVED, Status.CLOSED}
    DONE = {Status.RESOLVED, Status.CLOSED}

    number = models.CharField(max_length=20, unique=True, editable=False)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW)
    priority = models.CharField(max_length=8, choices=Priority.choices)
    requested_priority = models.CharField(max_length=8, choices=Priority.choices)  # what the client chose
    name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    company = models.CharField(max_length=150)
    system_name = models.CharField(max_length=150, blank=True)
    subject = models.CharField(max_length=160)
    description = models.TextField(max_length=5000)
    lang = models.CharField(max_length=2, default="ar")
    ip = models.GenericIPAddressField(null=True, blank=True)
    public_note = models.TextField(max_length=3000, blank=True)  # the client sees this when tracking
    internal_note = models.TextField(max_length=3000, blank=True)
    final_fix_date = models.DateField(null=True, blank=True)  # promised date when only a workaround was given
    responded_at = models.DateTimeField(null=True, blank=True)
    fixed_at = models.DateTimeField(null=True, blank=True)  # resolved, or a workaround was provided
    paused_at = models.DateTimeField(null=True, blank=True)
    paused_seconds = models.PositiveIntegerField(default=0)  # working time spent waiting for the client

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "-created_at"], name="ticket_status_idx")]

    def __str__(self):
        return f"{self.number} {self.subject}"

    @classmethod
    def register(cls, **fields) -> "Ticket":
        """Create a ticket with the next number of the year (SLA-2026-0001)."""
        prefix = f"SLA-{timezone.localdate().year}-"
        for _ in range(8):
            numbers = cls.objects.filter(number__startswith=prefix).values_list("number", flat=True)
            seq = max((int(n[len(prefix):]) for n in numbers), default=0) + 1
            try:
                with transaction.atomic():
                    return cls.objects.create(number=f"{prefix}{seq:04d}", requested_priority=fields["priority"], **fields)
            except IntegrityError:  # another request took the number a moment ago
                continue
        raise IntegrityError("could not allocate a ticket number")

    def set_status(self, status: str, holidays=frozenset(), now=None) -> None:
        """Move the ticket and keep its clock right. Does not save."""
        if status == self.status:
            return
        now = now or timezone.now()
        if self.paused_at:
            self.paused_seconds += sla.between(self.paused_at, now, holidays)
            self.paused_at = None
        if status in self.FIXED:
            self.fixed_at = self.fixed_at or now
        elif self.fixed_at:  # reopened: the time it was considered fixed is not counted
            self.paused_seconds += sla.between(self.fixed_at, now, holidays)
            self.fixed_at = None
        if status == self.Status.WAITING:
            self.paused_at = now
        self.responded_at = self.responded_at or now
        self.status = status

    def clock(self, holidays=frozenset(), now=None) -> dict:
        now = now or timezone.now()
        t = sla.TARGETS[self.priority]
        paused = self.paused_seconds + (sla.between(self.paused_at, now, holidays) if self.paused_at else 0)
        response_due = sla.add(self.created_at, t["response"], holidays)
        resolve_due = sla.add(self.created_at, t["resolve"] + paused, holidays)
        escalate_at = self.created_at if t["escalate"] is None else sla.add(resolve_due, t["escalate"], holidays)
        resolve_state = self._deadline_state(self.fixed_at, resolve_due, now)
        if self.paused_at and resolve_state == "pending":
            resolve_state = "paused"
        return {
            "responseDue": response_due,
            "resolveDue": resolve_due,
            "escalateAt": escalate_at,
            "respondedAt": self.responded_at,
            "fixedAt": self.fixed_at,
            "responseState": self._deadline_state(self.responded_at, response_due, now),
            "resolveState": resolve_state,
            "escalated": not self.fixed_at and now >= escalate_at,
        }

    @staticmethod
    def _deadline_state(done_at, due, now) -> str:
        if done_at:
            return "met" if done_at <= due else "late"
        return "pending" if now <= due else "overdue"
