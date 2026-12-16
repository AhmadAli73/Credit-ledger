"""
SQLAlchemy ORM models matching the 4 tables in database/schema.sql:
User (users), Customer (customers), LedgerEntry (ledger_entries), Reminder (reminders).
"""

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    DECIMAL,
    Enum,
    ForeignKey,
    Integer,
    String,
    func,
)
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    """Shopkeeper account."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)
    shop_name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    # One shopkeeper has many customers
    customers = relationship(
        "Customer",
        back_populates="owner",
        cascade="all, delete-orphan",
    )


class Customer(Base):
    """Customer belonging to a specific shopkeeper."""

    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=False)
    address = Column(String(255), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    owner = relationship("User", back_populates="customers")
    entries = relationship(
        "LedgerEntry",
        back_populates="customer",
        cascade="all, delete-orphan",
    )
    reminders = relationship(
        "Reminder",
        back_populates="customer",
        cascade="all, delete-orphan",
    )


class LedgerEntry(Base):
    """Single udhaar (credit) or payment entry in a customer's khata."""

    __tablename__ = "ledger_entries"
    __table_args__ = (
        CheckConstraint("amount > 0", name="check_amount_positive"),
    )

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type = Column(Enum("udhaar", "payment", name="entry_type"), nullable=False)
    amount = Column(DECIMAL(10, 2), nullable=False)
    description = Column(String(255), nullable=True)
    entry_date = Column(Date, nullable=False, index=True)
    created_at = Column(DateTime, server_default=func.now())

    customer = relationship("Customer", back_populates="entries")


class Reminder(Base):
    """WhatsApp reminder log for an overdue customer."""

    __tablename__ = "reminders"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    message = Column(String(500), nullable=False)
    status = Column(
        Enum("pending", "sent", name="reminder_status"),
        server_default="pending",
    )
    created_at = Column(DateTime, server_default=func.now())
    sent_at = Column(DateTime, nullable=True)

    customer = relationship("Customer", back_populates="reminders")
