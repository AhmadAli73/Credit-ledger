"""
Ledger entry CRUD routes (/customers/{customer_id}/entries and /entries/{entry_id}).
All endpoints require JWT authentication and enforce shopkeeper ownership.
"""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from database import get_db
from helpers import calculate_customer_metrics, get_owned_customer, get_owned_entry
from models import LedgerEntry, User
from schemas import (
    EntryCreate,
    EntryCreateResponse,
    EntryResponse,
    EntryUpdate,
    EntryWithRunningBalance,
)
from security import get_current_user

router = APIRouter(tags=["Ledger Entries"])


@router.post(
    "/customers/{customer_id}/entries",
    response_model=EntryCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_entry(
    customer_id: int,
    payload: EntryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Add an udhaar or payment entry for a customer and return the updated balance."""
    customer = get_owned_customer(db, customer_id, current_user.id)

    entry = LedgerEntry(
        customer_id=customer.id,
        type=payload.type,
        amount=payload.amount,
        description=payload.description.strip() if payload.description else None,
        entry_date=payload.entry_date,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    db.refresh(customer)

    metrics = calculate_customer_metrics(customer.entries)

    return EntryCreateResponse(
        id=entry.id,
        customer_id=entry.customer_id,
        type=entry.type,
        amount=float(entry.amount),
        description=entry.description,
        entry_date=entry.entry_date,
        created_at=entry.created_at,
        balance=metrics["balance"],
    )


@router.get(
    "/customers/{customer_id}/entries",
    response_model=List[EntryWithRunningBalance],
)
def list_entries(
    customer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List all ledger entries for a customer sorted by entry_date then id,
    including the running balance after each entry.
    """
    customer = get_owned_customer(db, customer_id, current_user.id)

    entries = (
        db.query(LedgerEntry)
        .filter(LedgerEntry.customer_id == customer.id)
        .order_by(LedgerEntry.entry_date.asc(), LedgerEntry.id.asc())
        .all()
    )

    running = 0.0
    result: List[EntryWithRunningBalance] = []
    for entry in entries:
        amount = float(entry.amount)
        if entry.type == "udhaar":
            running = round(running + amount, 2)
        else:
            running = round(running - amount, 2)

        result.append(
            EntryWithRunningBalance(
                id=entry.id,
                customer_id=entry.customer_id,
                type=entry.type,
                amount=amount,
                description=entry.description,
                entry_date=entry.entry_date,
                created_at=entry.created_at,
                running_balance=running,
            )
        )

    return result


@router.put("/entries/{entry_id}", response_model=EntryResponse)
def update_entry(
    entry_id: int,
    payload: EntryUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update an existing ledger entry belonging to one of the user's customers."""
    entry = get_owned_entry(db, entry_id, current_user.id)

    entry.type = payload.type
    entry.amount = payload.amount
    entry.description = payload.description.strip() if payload.description else None
    entry.entry_date = payload.entry_date

    db.commit()
    db.refresh(entry)

    return EntryResponse(
        id=entry.id,
        customer_id=entry.customer_id,
        type=entry.type,
        amount=float(entry.amount),
        description=entry.description,
        entry_date=entry.entry_date,
        created_at=entry.created_at,
    )


@router.delete("/entries/{entry_id}")
def delete_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a ledger entry belonging to one of the user's customers."""
    entry = get_owned_entry(db, entry_id, current_user.id)
    db.delete(entry)
    db.commit()
    return {"message": "Entry deleted"}
