"""Tests for AI risk prediction feature extraction, labels, and 503 fallback."""

from datetime import date, timedelta
from decimal import Decimal
from types import SimpleNamespace
from fastapi import HTTPException
import pytest

from routers import predict


def _entry(entry_type: str, amount: str, days_ago: int):
    return SimpleNamespace(
        type=entry_type,
        amount=Decimal(amount),
        entry_date=date.today() - timedelta(days=days_ago),
    )


def test_predict_labels_for_seed_profiles():
    model = predict.get_risk_model()

    # Allah Ditta: Rs 18,750 balance, 62 days since last payment -> high risk
    feats_allah, _ = predict._extract_customer_features([
        _entry("udhaar", "20000.00", 76),
        _entry("payment", "1250.00", 62),
    ])
    score_allah = float(model.predict_proba([feats_allah])[0][1])
    assert score_allah >= 0.70

    # Imran Ahmed: Rs 0 balance -> low risk
    _, extra_imran = predict._extract_customer_features([
        _entry("udhaar", "1200.00", 6),
        _entry("payment", "1200.00", 0),
    ])
    assert extra_imran["balance"] == 0.0


def test_predict_returns_503_when_model_fails(monkeypatch):
    monkeypatch.setattr(predict, "_RISK_MODEL", None)

    def broken_train():
        raise RuntimeError("sklearn unavailable")

    monkeypatch.setattr(predict, "train_risk_model", broken_train)
    with pytest.raises(HTTPException) as exc_info:
        predict.get_risk_model()
    assert exc_info.value.status_code == 503
