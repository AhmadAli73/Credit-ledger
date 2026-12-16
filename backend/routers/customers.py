"""
Customer CRUD routes (/customers/*).
All endpoints require JWT authentication and enforce shopkeeper ownership.
"""

from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, selectinload

from database import get_db
from helpers import calculate_customer_metrics, get_owned_customer
from models import Customer, User
from schemas import (
    CustomerCreate,
    CustomerDetail,
    CustomerListItem,
    CustomerUpdate,
)
from security import get_current_user

router = APIRouter(prefix="/customers", tags=["Customers"])


@router.post("", response_model=CustomerListItem, status_code=status.HTTP_201_CREATED)
def create_customer(
    payload: CustomerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new customer for the logged-in shopkeeper (initial balance 0, status clear)."""
    customer = Customer(
        user_id=current_user.id,
        name=payload.name,
        phone=payload.phone,
        address=payload.address.strip() if payload.address else None,
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)

    return CustomerListItem(
        id=customer.id,
        name=customer.name,
        phone=customer.phone,
        address=customer.address,
        created_at=customer.created_at,
        balance=0.0,
        status="clear",
    )


@router.get("", response_model=List[CustomerListItem])
def list_customers(
    search: str = Query(default=""),
    status_filter: Literal["all", "active", "overdue", "clear"] = Query(
        default="all",
        alias="status",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List all customers owned by the current shopkeeper with calculated balance and status.
    Supports optional search (matches name or phone) and status filter.
    """
    query = (
        db.query(Customer)
        .options(selectinload(Customer.entries))
        .filter(Customer.user_id == current_user.id)
    )

    search_term = search.strip()
    if search_term:
        pattern = f"%{search_term}%"
        query = query.filter(
            or_(Customer.name.ilike(pattern), Customer.phone.ilike(pattern))
        )

    customers = query.order_by(Customer.id.asc()).all()

    results: List[CustomerListItem] = []
    for customer in customers:
        metrics = calculate_customer_metrics(customer.entries)
        if status_filter != "all" and metrics["status"] != status_filter:
            continue
        results.append(
            CustomerListItem(
                id=customer.id,
                name=customer.name,
                phone=customer.phone,
                address=customer.address,
                created_at=customer.created_at,
                balance=metrics["balance"],
                status=metrics["status"],
            )
        )

    return results


@router.get("/{customer_id}", response_model=CustomerDetail)
def get_customer(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a single customer with balance, status, last_payment_date, total_udhaar, total_payment."""
    customer = get_owned_customer(db, customer_id, current_user.id)
    metrics = calculate_customer_metrics(customer.entries)

    return CustomerDetail(
        id=customer.id,
        name=customer.name,
        phone=customer.phone,
        address=customer.address,
        created_at=customer.created_at,
        balance=metrics["balance"],
        status=metrics["status"],
        last_payment_date=metrics["last_payment_date"],
        total_udhaar=metrics["total_udhaar"],
        total_payment=metrics["total_payment"],
    )


@router.put("/{customer_id}", response_model=CustomerListItem)
def update_customer(
    customer_id: int,
    payload: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a customer's name, phone, and address."""
    customer = get_owned_customer(db, customer_id, current_user.id)
    customer.name = payload.name
    customer.phone = payload.phone
    customer.address = payload.address.strip() if payload.address else None

    db.commit()
    db.refresh(customer)

    metrics = calculate_customer_metrics(customer.entries)
    return CustomerListItem(
        id=customer.id,
        name=customer.name,
        phone=customer.phone,
        address=customer.address,
        created_at=customer.created_at,
        balance=metrics["balance"],
        status=metrics["status"],
    )


@router.delete("/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a customer (ledger entries and reminders cascade automatically)."""
    customer = get_owned_customer(db, customer_id, current_user.id)
    db.delete(customer)
    db.commit()
    return {"message": "Customer deleted"}
