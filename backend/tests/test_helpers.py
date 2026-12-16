"""Unit tests for backend/helpers.py (balance, status, 30-day overdue rule, WhatsApp links)."""

from datetime import date, timedelta
from decimal import Decimal
from types import SimpleNamespace

from helpers import (
    build_reminder_message,
    build_whatsapp_link,
    calculate_customer_metrics,
    format_whatsapp_phone,
)


def _entry(entry_type: str, amount: str, days_ago: int):
    return SimpleNamespace(
        type=entry_type,
        amount=Decimal(amount),
        entry_date=date.today() - timedelta(days=days_ago),
    )


def test_clear_customer_balance_and_status():
    entries = [_entry("udhaar", "1200.00", 6), _entry("payment", "1200.00", 0)]
    m = calculate_customer_metrics(entries)
    assert m["balance"] == 0.0
    assert isinstance(m["balance"], float)
    assert m["status"] == "clear"
    assert m["days_overdue"] == 0


def test_overdue_boundary_30_vs_31_days_with_payment():
    # Exactly 30 days since last payment -> active (must be > 30 days)
    m30 = calculate_customer_metrics([_entry("udhaar", "5000", 40), _entry("payment", "1000", 30)])
    assert m30["status"] == "active"
    assert m30["days_overdue"] == 0

    # 31 days since last payment -> overdue with days_overdue = 1
    m31 = calculate_customer_metrics([_entry("udhaar", "5000", 40), _entry("payment", "1000", 31)])
    assert m31["status"] == "overdue"
    assert m31["days_overdue"] == 1


def test_overdue_boundary_never_paid():
    # Never paid, first udhaar 30 days ago -> active
    m30 = calculate_customer_metrics([_entry("udhaar", "2500", 30)])
    assert m30["status"] == "active"

    # Never paid, first udhaar 31 days ago -> overdue
    m31 = calculate_customer_metrics([_entry("udhaar", "2500", 31)])
    assert m31["status"] == "overdue"
    assert m31["days_overdue"] == 1


def test_whatsapp_phone_and_link_formatting():
    assert format_whatsapp_phone("0301-1234567") == "923011234567"
    assert format_whatsapp_phone("0345 1234567") == "923451234567"
    msg = build_reminder_message("Allah Ditta", "Ahmad General Store", 18750.0)
    assert "Allah bhai" in msg
    assert "Ahmad General Store" in msg
    assert "Rs 18750" in msg
    link = build_whatsapp_link("0345-1234567", msg)
    assert link.startswith("https://wa.me/923451234567?text=")
