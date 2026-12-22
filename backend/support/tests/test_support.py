from datetime import date, datetime
from unittest import mock

from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings
from rest_framework.test import APIClient

from core.models import EmailOutbox
from support import sla
from support.models import Holiday, Ticket


def at(y, m, d, h=0, mi=0):
    return datetime(y, m, d, h, mi, tzinfo=sla.TZ)


H = 3600
# December 2026: the 20th is a Sunday, the 24th a Thursday, the 25th-26th the weekend.


class ClockTests(SimpleTestCase):
    def test_inside_one_day(self):
        self.assertEqual(sla.add(at(2026, 12, 20, 10), 2 * H), at(2026, 12, 20, 12))

    def test_rolls_over_the_night(self):
        self.assertEqual(sla.add(at(2026, 12, 20, 16), 2 * H), at(2026, 12, 21, 10))

    def test_weekend_is_skipped(self):
        self.assertEqual(sla.add(at(2026, 12, 24, 16), 2 * H), at(2026, 12, 27, 10))
        self.assertEqual(sla.add(at(2026, 12, 25, 13), 2 * H), at(2026, 12, 27, 11))

    def test_registered_before_opening_or_after_closing(self):
        self.assertEqual(sla.add(at(2026, 12, 21, 3), 2 * H), at(2026, 12, 21, 11))
        self.assertEqual(sla.add(at(2026, 12, 21, 17), 2 * H), at(2026, 12, 22, 11))

    def test_a_full_day_ends_at_closing_time(self):
        self.assertEqual(sla.add(at(2026, 12, 21, 9), 8 * H), at(2026, 12, 21, 17))

    def test_holiday_is_skipped(self):
        self.assertEqual(sla.add(at(2026, 12, 21, 16), 2 * H, {date(2026, 12, 22)}), at(2026, 12, 23, 10))

    def test_across_the_clock_change(self):
        # Cairo leaves summer time at the end of October; opening time stays 09:00 local.
        self.assertEqual(sla.add(at(2026, 10, 29, 16), 2 * H), at(2026, 11, 1, 10))

    def test_between(self):
        self.assertEqual(sla.between(at(2026, 12, 24, 16), at(2026, 12, 27, 10)), 2 * H)
        self.assertEqual(sla.between(at(2026, 12, 25, 1), at(2026, 12, 26, 23)), 0)

    def test_contract_targets(self):
        start = at(2026, 12, 20, 9)
        want = {"urgent": (at(2026, 12, 20, 11), at(2026, 12, 20, 17)), "medium": (at(2026, 12, 20, 17), at(2026, 12, 22, 17)),
                "low": (at(2026, 12, 20, 17), at(2026, 12, 28, 17))}
        for p, (response, resolve) in want.items():
            t = sla.TARGETS[p]
            self.assertEqual((sla.add(start, t["response"]), sla.add(start, t["resolve"])), (response, resolve), p)


FORM = {"name": "Mona", "email": "mona@example.com", "phone": "01012345678", "company": "Acme", "systemName": "ERP",
        "priority": "urgent", "subject": "No one can log in", "description": "Since 10:00", "lang": "en"}


@override_settings(EMAIL_SEND_INLINE=False, PUBLIC_BASE_URL="https://codixa.test")
class TicketTests(TestCase):
    def setUp(self):
        cache.clear()
        self.public = APIClient()
        self.api = APIClient()
        self.api.force_authenticate(User.objects.create_user("owner", password="x", is_staff=True))

    def register(self, **over):
        return self.public.post("/api/public/tickets/", {**FORM, **over}, format="json")

    def test_register_numbers_and_emails(self):
        year = datetime.now(sla.TZ).year
        r = self.register()
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.json()["number"], f"SLA-{year}-0001")
        self.assertEqual(self.register(priority="low").json()["number"], f"SLA-{year}-0002")
        self.assertNotIn("email", r.json())
        receipt = EmailOutbox.objects.filter(to="mona@example.com").last()
        self.assertIn(f"SLA-{year}-0001", receipt.subject)
        self.assertNotIn("No one can log in", receipt.text)  # nothing the visitor typed
        self.assertIn("/en/sla?ticket=", receipt.text)
        self.assertEqual(EmailOutbox.objects.count(), 4)

    def test_number_after_a_deleted_ticket_is_not_reused_while_later_ones_exist(self):
        a = self.register().json()["number"]
        b = self.register().json()["number"]
        Ticket.objects.get(number=a).delete()
        self.assertNotEqual(self.register().json()["number"], b)

    def test_validation_and_honeypot(self):
        self.assertEqual(self.register(priority="critical").status_code, 400)
        self.assertEqual(self.register(email="nope").status_code, 400)
        self.assertEqual(self.register(website="x").status_code, 400)
        self.assertEqual(Ticket.objects.count(), 0)

    def test_tracking_needs_the_contact(self):
        n = self.register().json()["number"]
        track = lambda c: self.public.post("/api/public/tickets/track/", {"number": n.lower(), "contact": c}, format="json")
        self.assertEqual(track("MONA@example.com").status_code, 200)
        self.assertEqual(track("+20 101 234 5678").status_code, 200)
        for wrong in ("other@example.com", "", "5678", "01099999999"):
            self.assertEqual(track(wrong).status_code, 404, wrong)

    def test_tracking_a_ticket_without_phone_by_phone_fails(self):
        n = self.register(phone="").json()["number"]
        r = self.public.post("/api/public/tickets/track/", {"number": n, "contact": "01012345678"}, format="json")
        self.assertEqual(r.status_code, 404)

    def test_dashboard_is_staff_only(self):
        self.assertEqual(self.public.get("/api/tickets/").status_code, 401)
        self.assertEqual(self.public.get("/api/holidays/").status_code, 401)

    def test_update_records_first_response_and_notifies_on_request(self):
        self.register()
        t = Ticket.objects.get()
        before = EmailOutbox.objects.count()
        r = self.api.patch(f"/api/tickets/{t.pk}/", {"status": "in_progress", "priority": "medium"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual((r.json()["priority"], r.json()["requestedPriority"]), ("medium", "urgent"))
        self.assertIsNotNone(r.json()["clock"]["respondedAt"])
        self.assertEqual(EmailOutbox.objects.count(), before)
        self.api.patch(f"/api/tickets/{t.pk}/", {"note": "Fixed the server", "internalNote": "secret", "notify": True}, format="json")
        mail = EmailOutbox.objects.filter(to="mona@example.com").order_by("pk").last()
        self.assertIn("Fixed the server", mail.text)
        self.assertNotIn("secret", mail.text)
        self.assertEqual(self.api.get("/api/tickets/?state=done").json(), [])
        self.assertEqual(self.api.get("/api/stats/overview/").json()["openTickets"], 1)

    def make(self, created, priority="urgent"):
        t = Ticket.register(name="a", email="a@b.co", company="c", subject="s", description="d", priority=priority)
        t.created_at = created
        return t

    def test_waiting_for_the_client_pauses_resolution(self):
        t = self.make(at(2026, 12, 20, 9))
        t.set_status("waiting", now=at(2026, 12, 20, 10))
        self.assertEqual(t.clock(now=at(2026, 12, 21, 10))["resolveState"], "paused")
        t.set_status("in_progress", now=at(2026, 12, 21, 10))  # 8 working hours later
        c = t.clock(now=at(2026, 12, 21, 11))
        self.assertEqual(c["resolveDue"], at(2026, 12, 21, 17))
        self.assertEqual(c["responseDue"], at(2026, 12, 20, 11))
        self.assertEqual(c["responseState"], "met")

    def test_workaround_meets_the_deadline_and_reopening_resumes(self):
        t = self.make(at(2026, 12, 20, 9))
        t.set_status("workaround", now=at(2026, 12, 20, 15))
        self.assertEqual(t.clock(now=at(2026, 12, 23, 9))["resolveState"], "met")
        t.set_status("in_progress", now=at(2026, 12, 23, 9))
        self.assertEqual(t.clock(now=at(2026, 12, 23, 10))["resolveDue"], at(2026, 12, 23, 11))

    def test_overdue_and_escalation(self):
        t = self.make(at(2026, 12, 20, 9), "medium")
        c = t.clock(now=at(2026, 12, 23, 10))
        self.assertEqual((c["responseState"], c["resolveState"], c["escalated"]), ("overdue", "overdue", False))
        self.assertTrue(t.clock(now=at(2026, 12, 24, 9))["escalated"])
        self.assertTrue(self.make(at(2026, 12, 20, 9)).clock(now=at(2026, 12, 20, 9))["escalated"])

    def test_holidays_api(self):
        r = self.api.post("/api/holidays/", {"date": "2027-01-07", "name": "Christmas"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(self.public.get("/api/public/sla/").json(), {"holidays": ["2027-01-07"]})
        self.assertEqual(self.api.delete(f"/api/holidays/{r.json()['id']}/").status_code, 204)
        self.assertEqual(Holiday.objects.count(), 0)

    def test_number_collision_is_retried(self):
        self.register()
        real = Ticket.objects.create
        calls = []

        def flaky(**kw):
            calls.append(kw["number"])
            if len(calls) == 1:
                from django.db import IntegrityError
                raise IntegrityError
            return real(**kw)

        with mock.patch.object(Ticket.objects, "create", side_effect=flaky):
            self.assertEqual(self.register().status_code, 201)
        self.assertEqual(len(calls), 2)
