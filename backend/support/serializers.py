from rest_framework import serializers

from .models import Holiday, Ticket


def _iso(clock: dict) -> dict:
    return {k: v.isoformat() if hasattr(v, "isoformat") else v for k, v in clock.items()}


def ticket_public(t: Ticket, holidays) -> dict:
    """What the client may see: no contact data, no internal note."""
    return {
        "number": t.number,
        "status": t.status,
        "priority": t.priority,
        "requestedPriority": t.requested_priority,
        "subject": t.subject,
        "note": t.public_note,
        "finalFixDate": t.final_fix_date.isoformat() if t.final_fix_date else None,
        "createdAt": t.created_at.isoformat(),
        "clock": _iso(t.clock(holidays)),
    }


def ticket_admin(t: Ticket, holidays) -> dict:
    return {
        **ticket_public(t, holidays),
        "id": t.pk,
        "name": t.name,
        "email": t.email,
        "phone": t.phone,
        "company": t.company,
        "systemName": t.system_name,
        "description": t.description,
        "internalNote": t.internal_note,
        "lang": t.lang,
    }


class TicketCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.CharField(required=False, allow_blank=True, max_length=40)
    company = serializers.CharField(max_length=150)
    systemName = serializers.CharField(required=False, allow_blank=True, max_length=150)
    priority = serializers.ChoiceField(choices=Ticket.Priority.choices)
    subject = serializers.CharField(max_length=160)
    description = serializers.CharField(max_length=5000)
    lang = serializers.ChoiceField(choices=["ar", "en"], required=False, default="ar")


class TicketUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[c for c in Ticket.Status.choices if c[0] != "new"], required=False)
    priority = serializers.ChoiceField(choices=Ticket.Priority.choices, required=False)
    note = serializers.CharField(required=False, allow_blank=True, max_length=3000)
    internalNote = serializers.CharField(required=False, allow_blank=True, max_length=3000)
    finalFixDate = serializers.DateField(required=False, allow_null=True)
    notify = serializers.BooleanField(required=False, default=False)


class HolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = ["id", "date", "name"]
