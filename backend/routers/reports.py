"""
Reports routes (/reports/monthly, /reports/top-defaulters, /reports/summary).
All endpoints are scoped to the logged-in shopkeeper.
"""

from datetime import date
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, selectinload

from database import get_db
from helpers import calculate_customer_metrics
from models import Customer, LedgerEntry, User
from schemas import (
    DailyClosingResponse,
    MonthlyReportItem,
    ReportSummaryResponse,
    TopDefaulterItem,
)
from security import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])


def _last_six_months(today: date) -> List[tuple[str, str, date]]:
    """
    Build the last 6 calendar months in chronological order:
    [(YYYY-MM, short_label, first_day_of_month), ...].
    """
    months = []
    for offset in range(5, -1, -1):
        total_months = (today.year * 12 + (today.month - 1)) - offset
        year = total_months // 12
        month = (total_months % 12) + 1
        first_day = date(year, month, 1)
        months.append((f"{year:04d}-{month:02d}", first_day.strftime("%b"), first_day))
    return months


@router.get("/monthly", response_model=List[MonthlyReportItem])
def get_monthly_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Return udhaar and payment totals for each of the last 6 months.
    Months with no entries return 0.
    """
    today = date.today()
    month_buckets = _last_six_months(today)
    start_date = month_buckets[0][2]

    totals = {
        key: {"label": label, "total_udhaar": 0.0, "total_payment": 0.0}
        for key, label, _ in month_buckets
    }

    entries = (
        db.query(LedgerEntry)
        .join(Customer, LedgerEntry.customer_id == Customer.id)
        .filter(
            Customer.user_id == current_user.id,
            LedgerEntry.entry_date >= start_date,
            LedgerEntry.entry_date <= today,
        )
        .all()
    )

    for entry in entries:
        key = entry.entry_date.strftime("%Y-%m")
        if key in totals:
            amount = float(entry.amount)
            if entry.type == "udhaar":
                totals[key]["total_udhaar"] += amount
            elif entry.type == "payment":
                totals[key]["total_payment"] += amount

    return [
        MonthlyReportItem(
            month=key,
            label=totals[key]["label"],
            total_udhaar=round(totals[key]["total_udhaar"], 2),
            total_payment=round(totals[key]["total_payment"], 2),
        )
        for key, _, _ in month_buckets
    ]


@router.get("/top-defaulters", response_model=List[TopDefaulterItem])
def get_top_defaulters(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return top 5 customers with balance > 0, sorted by balance descending."""
    customers = (
        db.query(Customer)
        .options(selectinload(Customer.entries))
        .filter(Customer.user_id == current_user.id)
        .all()
    )

    defaulters: List[TopDefaulterItem] = []
    for customer in customers:
        metrics = calculate_customer_metrics(customer.entries)
        if metrics["balance"] > 0:
            defaulters.append(
                TopDefaulterItem(
                    id=customer.id,
                    name=customer.name,
                    phone=customer.phone,
                    address=customer.address,
                    balance=metrics["balance"],
                    status=metrics["status"],
                )
            )

    defaulters.sort(key=lambda item: item.balance, reverse=True)
    return defaulters[:5]


@router.get("/summary", response_model=ReportSummaryResponse)
def get_report_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all-time totals and customer status counts for the shopkeeper."""
    customers = (
        db.query(Customer)
        .options(selectinload(Customer.entries))
        .filter(Customer.user_id == current_user.id)
        .all()
    )

    total_outstanding = 0.0
    total_udhaar_all_time = 0.0
    total_payment_all_time = 0.0
    overdue_count = 0
    clear_count = 0

    for customer in customers:
        metrics = calculate_customer_metrics(customer.entries)
        if metrics["balance"] > 0:
            total_outstanding += metrics["balance"]
        total_udhaar_all_time += metrics["total_udhaar"]
        total_payment_all_time += metrics["total_payment"]
        if metrics["status"] == "overdue":
            overdue_count += 1
        elif metrics["status"] == "clear":
            clear_count += 1

    return ReportSummaryResponse(
        total_customers=len(customers),
        total_outstanding=round(total_outstanding, 2),
        total_udhaar_all_time=round(total_udhaar_all_time, 2),
        total_payment_all_time=round(total_payment_all_time, 2),
        overdue_count=overdue_count,
        clear_count=clear_count,
    )


@router.get("/daily", response_model=DailyClosingResponse)
def get_daily_closing(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return today's closing summary (Aaj ka Hisaab) for the logged-in shopkeeper."""
    today = date.today()
    rows = (
        db.query(LedgerEntry, Customer.name)
        .join(Customer, LedgerEntry.customer_id == Customer.id)
        .filter(
            Customer.user_id == current_user.id,
            LedgerEntry.entry_date == today,
        )
        .all()
    )

    today_udhaar = 0.0
    today_payment = 0.0
    top_payment_amount = 0.0
    top_payment_customer = None

    for entry, customer_name in rows:
        amount = float(entry.amount)
        if entry.type == "udhaar":
            today_udhaar += amount
        elif entry.type == "payment":
            today_payment += amount
            if amount > top_payment_amount:
                top_payment_amount = amount
                top_payment_customer = customer_name

    return DailyClosingResponse(
        date=today,
        today_udhaar=round(today_udhaar, 2),
        today_payment=round(today_payment, 2),
        net=round(today_payment - today_udhaar, 2),
        entries_count=len(rows),
        top_payment_amount=round(top_payment_amount, 2),
        top_payment_customer=top_payment_customer,
    )
