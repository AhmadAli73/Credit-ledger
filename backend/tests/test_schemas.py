"""Validation tests for Pydantic schemas in backend/schemas.py."""

from datetime import date, timedelta
import pytest
from pydantic import ValidationError

from schemas import CustomerCreate, EntryCreate, UserRegister


def test_entry_rejects_zero_negative_future_and_bad_type():
    today = date.today()
    for bad in [
        {"type": "udhaar", "amount": 0, "entry_date": today},
        {"type": "payment", "amount": -50, "entry_date": today},
        {"type": "udhaar", "amount": 100, "entry_date": today + timedelta(days=1)},
        {"type": "other", "amount": 100, "entry_date": today},
    ]:
        with pytest.raises(ValidationError):
            EntryCreate(**bad)


def test_entry_accepts_valid_payload():
    entry = EntryCreate(type="udhaar", amount=500, description="Sugar", entry_date=date.today())
    assert entry.amount == 500


def test_user_register_validation():
    with pytest.raises(ValidationError):
        UserRegister(name="Ali", email="not-an-email", password="123456", shop_name="Shop")
    with pytest.raises(ValidationError):
        UserRegister(name="Ali", email="ali@shop.com", password="123", shop_name="Shop")


def test_customer_rejects_blank_name_or_phone():
    with pytest.raises(ValidationError):
        CustomerCreate(name="   ", phone="0300-1234567")
    with pytest.raises(ValidationError):
        CustomerCreate(name="Ali", phone="   ")


def test_customer_phone_validation_and_normalization():
    c = CustomerCreate(name="Ali", phone="03011234567")
    assert c.phone == "0301-1234567"
    with pytest.raises(ValidationError):
        CustomerCreate(name="Ali", phone="12345")
    with pytest.raises(ValidationError):
        CustomerCreate(name="Ali", phone="042-12345678")
