"""
WhatsApp reminder routes (/reminders/overdue, /reminders/{customer_id}/send, /reminders).
All endpoints require JWT authentication and enforce shopkeeper ownership.
"""

from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, selectinload

from database import get_db
from helpers import (
    build_reminder_message,
    build_whatsapp_link,
    calculate_customer_metrics,
    get_owned_customer,
)
from models import Customer, Reminder, User
from schemas import OverdueReminderItem, ReminderResponse
from security import get_current_user

router = APIRouter(prefix="/reminders", tags=["Reminders"])


@router.get("/overdue", response_model=List[OverdueReminderItem])
def list_overdue_reminders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List all overdue customers (30-day rule) with balance, days_overdue,
    last_payment_date, ready Roman Urdu message, and https://wa.me/92... link.
    """
    customers = (
        db.query(Customer)
        .options(selectinload(Customer.entries))
        .filter(Customer.user_id == current_user.id)
        .all()
    )

    overdue_items: List[OverdueReminderItem] = []
    for customer in customers:
        metrics = calculate_customer_metrics(customer.entries)
        if metrics["status"] != "overdue":
            continue

        message = build_reminder_message(
            customer_name=customer.name,
            shop_name=current_user.shop_name,
            balance=metrics["balance"],
        )
        whatsapp_link = build_whatsapp_link(customer.phone, message)

        overdue_items.append(
            OverdueReminderItem(
                customer_id=customer.id,
                name=customer.name,
                phone=customer.phone,
                balance=metrics["balance"],
                days_overdue=metrics["days_overdue"],
                last_payment_date=metrics["last_payment_date"],
                message=message,
                whatsapp_link=whatsapp_link,
            )
        )

    overdue_items.sort(key=lambda item: item.days_overdue, reverse=True)
    return overdue_items


@router.post(
    "/{customer_id}/send",
    response_model=ReminderResponse,
    status_code=status.HTTP_201_CREATED,
)
def send_reminder(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Mark a WhatsApp reminder as sent for an owned customer and save it in reminders.
    Returns 404 if the customer does not belong to the logged-in user.
    """
    customer = get_owned_customer(db, customer_id, current_user.id)
    metrics = calculate_customer_metrics(customer.entries)

    if metrics["balance"] <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send reminder when customer balance is zero or negative",
        )

    message = build_reminder_message(
        customer_name=customer.name,
        shop_name=current_user.shop_name,
        balance=metrics["balance"],
    )
    whatsapp_link = build_whatsapp_link(customer.phone, message)

    reminder = Reminder(
        customer_id=customer.id,
        message=message,
        status="sent",
        sent_at=datetime.now(),
    )
    db.add(reminder)
    db.commit()
    db.refresh(reminder)

    return ReminderResponse(
        id=reminder.id,
        customer_id=reminder.customer_id,
        customer_name=customer.name,
        message=reminder.message,
        status=reminder.status,
        created_at=reminder.created_at,
        sent_at=reminder.sent_at,
        whatsapp_link=whatsapp_link,
    )


@router.get("", response_model=List[ReminderResponse])
def list_reminder_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return reminder history for the logged-in user, newest first."""
    rows = (
        db.query(Reminder, Customer)
        .join(Customer, Reminder.customer_id == Customer.id)
        .filter(Customer.user_id == current_user.id)
        .order_by(Reminder.created_at.desc(), Reminder.id.desc())
        .all()
    )

    return [
        ReminderResponse(
            id=reminder.id,
            customer_id=reminder.customer_id,
            customer_name=customer.name,
            message=reminder.message,
            status=reminder.status,
            created_at=reminder.created_at,
            sent_at=reminder.sent_at,
            whatsapp_link=build_whatsapp_link(customer.phone, reminder.message),
        )
        for reminder, customer in rows
    ]
