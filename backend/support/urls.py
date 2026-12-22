from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter(trailing_slash=True)
router.register("tickets", views.TicketViewSet, basename="ticket")
router.register("holidays", views.HolidayViewSet, basename="holiday")

# Mounted under /api/
urlpatterns = [
    path("public/sla/", views.public_calendar, name="public-sla"),
    path("public/tickets/", views.public_ticket, name="public-ticket"),
    path("public/tickets/track/", views.public_track, name="public-ticket-track"),
    *router.urls,
]
