"""
Shared business logic helpers for Shop Ledger System (Udhaar Khata).
Calculates customer balance, status (clear/active/overdue), totals,
and enforces customer/entry ownership checks.
"""

from datetime import date
from typing import Iterable
from urllib.parse import quote

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models import Customer, LedgerEntry


def calculate_customer_metrics(entries: Iterable[LedgerEntry]) -> dict:
    """
    Calculate a customer's financial metrics from their ledger entries.
    Balance is never stored in the DB; it is always derived here.
    All money values are converted from Decimal to float for JSON serialization.
    """
    total_udhaar = 0.0
    total_payment = 0.0
    last_payment_date = None
    first_udhaar_date = None

    for entry in entries:
        amount = float(entry.amount)
        if entry.type == "udhaar":
            total_udhaar += amount
            if first_udhaar_date is None or entry.entry_date < first_udhaar_date:
                first_udhaar_date = entry.entry_date
        elif entry.type == "payment":
            total_payment += amount
            if last_payment_date is None or entry.entry_date > last_payment_date:
                last_payment_date = entry.entry_date

    total_udhaar = round(total_udhaar, 2)
    total_payment = round(total_payment, 2)
    balance = round(total_udhaar - total_payment, 2)

    # Overdue rule (Section 5):
    # balance > 0 AND (last payment > 30 days ago OR never paid and first udhaar > 30 days old)
    today = date.today()
    days_since_activity = 0
    is_overdue = False

    if balance > 0:
        reference_date = last_payment_date if last_payment_date is not None else first_udhaar_date
        if reference_date is not None:
            days_since_activity = (today - reference_date).days
            is_overdue = days_since_activity > 30

    days_overdue = max(0, days_since_activity - 30) if is_overdue else 0

    # Status rule (Section 5): balance = 0 -> "clear"; overdue -> "overdue"; else -> "active"
    if balance <= 0:
        customer_status = "clear"
    elif is_overdue:
        customer_status = "overdue"
    else:
        customer_status = "active"

    return {
        "balance": balance,
        "status": customer_status,
        "total_udhaar": total_udhaar,
        "total_payment": total_payment,
        "last_payment_date": last_payment_date,
        "days_overdue": days_overdue,
    }


def get_owned_customer(db: Session, customer_id: int, user_id: int) -> Customer:
    """
    Fetch a customer owned by user_id.
    Returns 404 (not 403) if the customer does not exist or belongs to another user.
    """
    customer = (
        db.query(Customer)
        .filter(Customer.id == customer_id, Customer.user_id == user_id)
        .first()
    )
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found",
        )
    return customer


def get_owned_entry(db: Session, entry_id: int, user_id: int) -> LedgerEntry:
    """
    Fetch a ledger entry whose parent customer is owned by user_id.
    Returns 404 if not found or owned by another user.
    """
    entry = (
        db.query(LedgerEntry)
        .join(Customer, LedgerEntry.customer_id == Customer.id)
        .filter(LedgerEntry.id == entry_id, Customer.user_id == user_id)
        .first()
    )
    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Entry not found",
        )
    return entry


def format_whatsapp_phone(phone: str) -> str:
    """
    Convert a local Pakistani phone number (e.g. 0301-1234567) to international
    format for wa.me links (e.g. 923011234567).
    """
    cleaned = phone.replace("-", "").replace(" ", "").strip()
    if cleaned.startswith("+"):
        cleaned = cleaned[1:]
    if cleaned.startswith("0"):
        cleaned = "92" + cleaned[1:]
    return cleaned


def build_reminder_message(customer_name: str, shop_name: str, balance: float) -> str:
    """Build the Roman Urdu WhatsApp reminder message for an overdue customer."""
    first_name = customer_name.strip().split()[0]
    display_balance = int(balance) if float(balance).is_integer() else round(float(balance), 2)
    return (
        f"Assalam-o-Alaikum {first_name} bhai, {shop_name} se yaad dehani hai ke "
        f"aap ke khate me Rs {display_balance} baaki hain. "
        f"Meharbani karke jald ada kar dein. Shukriya."
    )


def build_whatsapp_link(phone: str, message: str) -> str:
    """Build a https://wa.me/<intl_phone>?text=<url_encoded_message> link."""
    wa_phone = format_whatsapp_phone(phone)
    return f"https://wa.me/{wa_phone}?text={quote(message)}"

