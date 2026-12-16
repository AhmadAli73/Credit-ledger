"""
Optional AI Risk Prediction router (POST /predict/risk).
Lazy-loads scikit-learn and trains a lightweight LogisticRegression model on
first request so the rest of the API still starts if scikit-learn is unavailable.
"""

from datetime import date
import random
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from helpers import calculate_customer_metrics, get_owned_customer
from models import User
from schemas import RiskPredictRequest, RiskPredictResponse
from security import get_current_user

router = APIRouter(prefix="/predict", tags=["AI Risk Prediction"])

_RISK_MODEL = None


def train_risk_model():
    """
    Generate 240 synthetic customer records and train a LogisticRegression model.
    Features (in order):
      1. current_balance (Rs)
      2. days_since_payment (days since last payment or first udhaar)
      3. num_entries (total ledger entries)
      4. avg_payment_gap (average days between payments)
      5. payment_ratio (total_payment / total_udhaar, 0.0 to 1.0)
    High balance + many days without payment + low payment ratio -> high risk (1).
    """
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import StandardScaler

    rng = random.Random(42)
    X: List[List[float]] = []
    y: List[int] = []

    for _ in range(240):
        profile = rng.choice(["low", "medium", "high"])

        if profile == "low":
            balance = rng.uniform(0, 4500)
            days_since = rng.uniform(0, 20)
            num_entries = rng.randint(2, 12)
            avg_gap = rng.uniform(2, 18)
            pay_ratio = rng.uniform(0.55, 1.0)
            label = 0
        elif profile == "medium":
            balance = rng.uniform(3500, 11000)
            days_since = rng.uniform(18, 42)
            num_entries = rng.randint(2, 10)
            avg_gap = rng.uniform(15, 38)
            pay_ratio = rng.uniform(0.20, 0.60)
            label = 1 if (days_since > 32 and balance > 7500) else 0
        else:
            balance = rng.uniform(8000, 25000)
            days_since = rng.uniform(35, 90)
            num_entries = rng.randint(1, 8)
            avg_gap = rng.uniform(30, 80)
            pay_ratio = rng.uniform(0.0, 0.28)
            label = 1

        X.append([balance, days_since, float(num_entries), avg_gap, pay_ratio])
        y.append(label)

    # StandardScaler normalizes features (e.g. balance in Rs vs ratio 0..1)
    model = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(random_state=42)),
    ])
    model.fit(X, y)
    return model


def get_risk_model():
    """Lazy-load and cache the trained model, returning 503 if scikit-learn fails."""
    global _RISK_MODEL
    if _RISK_MODEL is None:
        try:
            _RISK_MODEL = train_risk_model()
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"AI risk prediction model unavailable: {exc}",
            ) from exc
    return _RISK_MODEL


def _extract_customer_features(entries) -> tuple[List[float], dict]:
    """Compute the 5 model features from a customer's real ledger entries."""
    metrics = calculate_customer_metrics(entries)
    today = date.today()

    udhaar_dates = sorted(e.entry_date for e in entries if e.type == "udhaar")
    payment_dates = sorted(e.entry_date for e in entries if e.type == "payment")

    if payment_dates:
        days_since_payment = (today - payment_dates[-1]).days
    elif udhaar_dates:
        days_since_payment = (today - udhaar_dates[0]).days
    else:
        days_since_payment = 0

    if len(payment_dates) >= 2:
        gaps = [
            (payment_dates[i] - payment_dates[i - 1]).days
            for i in range(1, len(payment_dates))
        ]
        avg_payment_gap = sum(gaps) / len(gaps)
    else:
        avg_payment_gap = float(days_since_payment)

    total_udhaar = metrics["total_udhaar"]
    total_payment = metrics["total_payment"]
    payment_ratio = min(1.0, total_payment / total_udhaar) if total_udhaar > 0 else 1.0

    features = [
        metrics["balance"],
        float(days_since_payment),
        float(len(entries)),
        float(avg_payment_gap),
        float(payment_ratio),
    ]
    extra = {
        "balance": metrics["balance"],
        "days_since_payment": days_since_payment,
        "payment_ratio": payment_ratio,
    }
    return features, extra


@router.post("/risk", response_model=RiskPredictResponse)
def predict_customer_risk(
    payload: RiskPredictRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Predict default/overdue risk (low, medium, high) for an owned customer.
    Returns 404 if the customer belongs to another user.
    """
    customer = get_owned_customer(db, payload.customer_id, current_user.id)
    features, extra = _extract_customer_features(customer.entries)

    # Zero-balance customers always have low risk
    if extra["balance"] <= 0:
        return RiskPredictResponse(
            customer_id=customer.id,
            risk_score=0.05,
            risk_label="low",
            reason="Customer balance is clear (Rs 0) with no outstanding udhaar.",
        )

    model = get_risk_model()
    risk_score = round(float(model.predict_proba([features])[0][1]), 2)

    if risk_score >= 0.70:
        risk_label = "high"
    elif risk_score >= 0.40:
        risk_label = "medium"
    else:
        risk_label = "low"

    pct_paid = round(extra["payment_ratio"] * 100)
    reason = (
        f"Balance Rs {int(extra['balance']):,}, "
        f"{extra['days_since_payment']} days since last payment, "
        f"and {pct_paid}% of total udhaar paid."
    )

    return RiskPredictResponse(
        customer_id=customer.id,
        risk_score=risk_score,
        risk_label=risk_label,
        reason=reason,
    )
