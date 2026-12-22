"""Public ticket registration and tracking for /sla, and the dashboard API to work on tickets."""
import re

from django.db.models import Case, IntegerField, Q, Value, When
from django.shortcuts import get_object_or_404
from rest_framework import mixins, viewsets
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle

from core.views.public import client_ip, is_spam

from . import emails
from .models import Holiday, Ticket
from .serializers import HolidaySerializer, TicketCreateSerializer, TicketUpdateSerializer, ticket_admin, ticket_public


class _IpThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class TicketThrottle(_IpThrottle):
    scope = "ticket"


class TrackThrottle(_IpThrottle):
    scope = "ticket_track"


# ------------------------------------------------------------------ public
@api_view(["GET"])
@permission_classes([AllowAny])
def public_calendar(request):
    """Holidays the live clock on /sla has to skip."""
    resp = Response({"holidays": sorted(d.isoformat() for d in Holiday.dates())})
    resp["Cache-Control"] = "public, max-age=300"
    return resp


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([TicketThrottle])
def public_ticket(request):
    # Unlike the contact form, a rejected ticket must never look registered.
    if is_spam(request):
        return Response({"error": "rejected"}, status=400)
    s = TicketCreateSerializer(data=request.data)
    s.is_valid(raise_exception=True)
    d = s.validated_data
    d["system_name"] = d.pop("systemName", "")
    ticket = Ticket.register(ip=client_ip(request), **d)
    holidays = Holiday.dates()
    clock = ticket.clock(holidays)
    emails.notify_owner(ticket, clock)
    emails.notify_client(ticket, clock)
    return Response(ticket_public(ticket, holidays), status=201)


def _digits(v: str) -> str:
    return re.sub(r"\D", "", v or "")


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([TrackThrottle])
def public_track(request):
    """Ticket numbers are easy to guess, so the e-mail or phone used to register is required too."""
    number = str(request.data.get("number") or "").strip().upper()
    contact = str(request.data.get("contact") or "").strip()
    ticket = Ticket.objects.filter(number=number).first()
    ok = False
    if ticket and "@" in contact:
        ok = ticket.email.lower() == contact.lower()
    elif ticket and len(_digits(contact)) >= 8:
        ok = _digits(ticket.phone)[-9:] == _digits(contact)[-9:]
    if not ok:
        return Response({"error": "not_found"}, status=404)
    return Response(ticket_public(ticket, Holiday.dates()))


# ------------------------------------------------------------------ dashboard
class TicketViewSet(viewsets.ViewSet):
    def list(self, request):
        rank = Case(When(priority="urgent", then=Value(0)), When(priority="medium", then=Value(1)), default=Value(2), output_field=IntegerField())
        qs = Ticket.objects.all()
        state = request.query_params.get("state") or "open"
        if state == "open":
            qs = qs.exclude(status__in=Ticket.DONE).order_by(rank, "created_at")
        elif state == "done":
            qs = qs.filter(status__in=Ticket.DONE)
        q = (request.query_params.get("q") or "").strip()
        if q:
            qs = qs.filter(Q(number__icontains=q) | Q(company__icontains=q) | Q(name__icontains=q) | Q(subject__icontains=q))
        holidays = Holiday.dates()
        return Response([ticket_admin(t, holidays) for t in qs[:300]])

    def partial_update(self, request, pk=None):
        t = get_object_or_404(Ticket, pk=pk)
        s = TicketUpdateSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        holidays = Holiday.dates()
        for src, attr in (("priority", "priority"), ("note", "public_note"), ("internalNote", "internal_note"), ("finalFixDate", "final_fix_date")):
            if src in d:
                setattr(t, attr, d[src])
        if "status" in d:
            t.set_status(d["status"], holidays)
        t.save()
        if d["notify"]:
            emails.notify_client(t, t.clock(holidays), update=True)
        return Response(ticket_admin(t, holidays))

    def destroy(self, request, pk=None):
        get_object_or_404(Ticket, pk=pk).delete()
        return Response(status=204)


class HolidayViewSet(mixins.ListModelMixin, mixins.CreateModelMixin, mixins.DestroyModelMixin, viewsets.GenericViewSet):
    queryset = Holiday.objects.all()
    serializer_class = HolidaySerializer
