"""FastAPI TestClient smoke tests for core routes and auth protection."""

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_check():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_protected_endpoints_require_token():
    assert client.get("/auth/me").status_code == 401
    assert client.get("/customers").status_code == 401
    assert client.get("/dashboard/stats").status_code == 401


def test_swagger_docs_available():
    res = client.get("/docs")
    assert res.status_code == 200
