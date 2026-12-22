from django.contrib import admin

from .models import Holiday, Ticket


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = ("number", "priority", "status", "company", "subject", "created_at")
    list_filter = ("status", "priority")
    search_fields = ("number", "company", "name", "email", "subject")
    readonly_fields = ("number", "requested_priority", "created_at", "responded_at", "fixed_at", "paused_at", "paused_seconds")


admin.site.register(Holiday)
