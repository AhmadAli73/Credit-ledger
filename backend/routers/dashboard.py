"""
Dashboard analytics route (GET /dashboard/stats).
Returns summary stats and the 5 most recent ledger entries for the logged-in shopkeeper.
"""

from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload

from database import get_db
from helpers import calculate_customer_metrics
from models import Customer, LedgerEntry, User
from schemas import DashboardStatsResponse, RecentEntryItem
from security import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return total_outstanding, today_udhaar, today_payment, overdue_count,
    customer_count, and the last 5 entries across all of the user's customers.
    """
    customers = (
        db.query(Customer)
        .options(selectinload(Customer.entries))
        .filter(Customer.user_id == current_user.id)
        .all()
    )

    today = date.today()
    total_outstanding = 0.0
    today_udhaar = 0.0
    today_payment = 0.0
    overdue_count = 0

    for customer in customers:
        metrics = calculate_customer_metrics(customer.entries)
        if metrics["balance"] > 0:
            total_outstanding += metrics["balance"]
        if metrics["status"] == "overdue":
            overdue_count += 1

        for entry in customer.entries:
            if entry.entry_date == today:
                amount = float(entry.amount)
                if entry.type == "udhaar":
                    today_udhaar += amount
                elif entry.type == "payment":
                    today_payment += amount

    recent_rows = (
        db.query(LedgerEntry, Customer.name)
        .join(Customer, LedgerEntry.customer_id == Customer.id)
        .filter(Customer.user_id == current_user.id)
        .order_by(LedgerEntry.entry_date.desc(), LedgerEntry.id.desc())
        .limit(5)
        .all()
    )

    recent_entries = [
        RecentEntryItem(
            id=entry.id,
            customer_id=entry.customer_id,
            customer_name=customer_name,
            type=entry.type,
            amount=float(entry.amount),
            description=entry.description,
            entry_date=entry.entry_date,
            created_at=entry.created_at,
        )
        for entry, customer_name in recent_rows
    ]

    return DashboardStatsResponse(
        total_outstanding=round(total_outstanding, 2),
        today_udhaar=round(today_udhaar, 2),
        today_payment=round(today_payment, 2),
        overdue_count=overdue_count,
        customer_count=len(customers),
        recent_entries=recent_entries,
    )
