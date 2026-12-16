"""
Pydantic v2 request and response schemas for Auth, Customers, and Ledger Entries.
"""

from datetime import date, datetime
from decimal import Decimal
import re
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# --- Auth Schemas ---

class UserRegister(BaseModel):
    """Request body for POST /auth/register."""

    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=100)
    password: str = Field(..., min_length=6)
    shop_name: str = Field(..., min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Invalid email format")
        return cleaned


class UserLogin(BaseModel):
    """Request body for POST /auth/login."""

    email: str
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not EMAIL_REGEX.match(cleaned):
            raise ValueError("Invalid email format")
        return cleaned


class UserResponse(BaseModel):
    """Public user object returned by auth endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    shop_name: str


class TokenResponse(BaseModel):
    """Response body for POST /auth/login."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Customer Schemas ---

class CustomerBase(BaseModel):
    """Shared fields for creating and updating a customer."""

    name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=1, max_length=20)
    address: Optional[str] = Field(default=None, max_length=255)

    @field_validator("name")
    @classmethod
    def must_not_be_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_and_normalize_phone(cls, value: str) -> str:
        digits = value.replace("-", "").replace(" ", "").strip()
        if not re.match(r"^03\d{9}$", digits):
            raise ValueError("Enter a valid Pakistani mobile number (e.g. 0301-1234567)")
        return f"{digits[:4]}-{digits[4:]}"


class CustomerCreate(CustomerBase):
    """Request body for POST /customers."""


class CustomerUpdate(CustomerBase):
    """Request body for PUT /customers/{id}."""


class CustomerListItem(BaseModel):
    """Customer summary with calculated balance and status."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    phone: str
    address: Optional[str] = None
    created_at: Optional[datetime] = None
    balance: float
    status: str


class CustomerDetail(CustomerListItem):
    """Single customer response including payment/udhaar totals."""

    last_payment_date: Optional[date] = None
    total_udhaar: float
    total_payment: float


# --- Ledger Entry Schemas ---

class EntryBase(BaseModel):
    """Shared fields for creating and updating a ledger entry."""

    type: Literal["udhaar", "payment"]
    amount: Decimal = Field(..., gt=0, max_digits=10, decimal_places=2)
    description: Optional[str] = Field(default=None, max_length=255)
    entry_date: date

    @field_validator("entry_date")
    @classmethod
    def date_not_in_future(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("entry_date cannot be in the future")
        return value


class EntryCreate(EntryBase):
    """Request body for POST /customers/{customer_id}/entries."""


class EntryUpdate(EntryBase):
    """Request body for PUT /entries/{entry_id}."""


class EntryResponse(BaseModel):
    """Standard ledger entry response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: int
    type: str
    amount: float
    description: Optional[str] = None
    entry_date: date
    created_at: Optional[datetime] = None


class EntryCreateResponse(EntryResponse):
    """Response for POST /customers/{customer_id}/entries including updated balance."""

    balance: float


class EntryWithRunningBalance(EntryResponse):
    """Ledger entry row in a customer's khata including running_balance."""

    running_balance: float


# --- Dashboard, Reports, and Reminders Schemas ---

class RecentEntryItem(BaseModel):
    """Recent ledger entry shown on the dashboard with its customer's name."""

    id: int
    customer_id: int
    customer_name: str
    type: str
    amount: float
    description: Optional[str] = None
    entry_date: date
    created_at: Optional[datetime] = None


class DashboardStatsResponse(BaseModel):
    """Response body for GET /dashboard/stats."""

    total_outstanding: float
    today_udhaar: float
    today_payment: float
    overdue_count: int
    customer_count: int
    recent_entries: list[RecentEntryItem]


class MonthlyReportItem(BaseModel):
    """Single month bucket for GET /reports/monthly."""

    month: str
    label: str
    total_udhaar: float
    total_payment: float


class TopDefaulterItem(BaseModel):
    """Customer row for GET /reports/top-defaulters."""

    id: int
    name: str
    phone: str
    address: Optional[str] = None
    balance: float
    status: str


class ReportSummaryResponse(BaseModel):
    """Response body for GET /reports/summary."""

    total_customers: int
    total_outstanding: float
    total_udhaar_all_time: float
    total_payment_all_time: float
    overdue_count: int
    clear_count: int


class DailyClosingResponse(BaseModel):
    """Response body for GET /reports/daily (Aaj ka Hisaab)."""

    date: date
    today_udhaar: float
    today_payment: float
    net: float
    entries_count: int
    top_payment_amount: float
    top_payment_customer: Optional[str] = None


class OverdueReminderItem(BaseModel):
    """Overdue customer item for GET /reminders/overdue."""

    customer_id: int
    name: str
    phone: str
    balance: float
    days_overdue: int
    last_payment_date: Optional[date] = None
    message: str
    whatsapp_link: str


class ReminderResponse(BaseModel):
    """Reminder record returned by POST /reminders/{customer_id}/send and GET /reminders."""

    id: int
    customer_id: int
    customer_name: str
    message: str
    status: str
    created_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    whatsapp_link: str


# --- Optional AI Risk Prediction Schemas (Phase 10) ---

class RiskPredictRequest(BaseModel):
    """Request body for POST /predict/risk."""

    customer_id: int


class RiskPredictResponse(BaseModel):
    """Response body for POST /predict/risk."""

    customer_id: int
    risk_score: float
    risk_label: Literal["low", "medium", "high"]
    reason: str


