"""CORS policy tests for app.main (no network: /api/health touches nothing).

The Vercel preview-origin regex relies on Starlette matching with
re.fullmatch. These pin that behaviour across Starlette upgrades: a real
preview origin is allowed, and prefixed/suffixed lookalikes are not.

Run from backend/: .venv/bin/python -m pytest tests/ -q
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app

PREVIEW = "https://sentientmarkets-abc123xyz-sen13616s-projects.vercel.app"

LOOKALIKES = [
    # Suffix attack: the allowed host as a subdomain label of an attacker domain.
    "https://sentientmarkets-x-evil.vercel.app.attacker.com",
    "https://sentientmarkets-abc123-sen13616s-projects.vercel.app.attacker.com",
    # Prefix attack.
    "https://evil.com/https://sentientmarkets-abc123-sen13616s-projects.vercel.app",
    # Same project name under someone else's Vercel scope.
    "https://sentientmarkets-abc123-someone-elses-projects.vercel.app",
    # Unescaped-dot check and scheme downgrade.
    "https://sentientmarkets-abc123-sen13616s-projectsXvercel.app",
    "http://sentientmarkets-abc123-sen13616s-projects.vercel.app",
]


@pytest.fixture(scope="module")
def client():
    # No context manager: lifespan (scheduler, startup refreshes) must not run.
    return TestClient(app)


def test_preview_origin_allowed_on_simple_request(client):
    r = client.get("/api/health", headers={"Origin": PREVIEW})
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == PREVIEW
    # Anonymous API: credentialed CORS must never be granted.
    assert "access-control-allow-credentials" not in r.headers


def test_preview_origin_allowed_on_preflight(client):
    r = client.options(
        "/api/contact",
        headers={
            "Origin": PREVIEW,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert r.status_code == 200
    assert r.headers["access-control-allow-origin"] == PREVIEW


@pytest.mark.parametrize("origin", LOOKALIKES)
def test_lookalike_origin_rejected_on_simple_request(client, origin):
    r = client.get("/api/health", headers={"Origin": origin})
    # The request itself is served; the browser blocks it because no
    # Access-Control-Allow-Origin header is returned.
    assert r.status_code == 200
    assert "access-control-allow-origin" not in r.headers


@pytest.mark.parametrize("origin", LOOKALIKES)
def test_lookalike_origin_rejected_on_preflight(client, origin):
    r = client.options(
        "/api/contact",
        headers={"Origin": origin, "Access-Control-Request-Method": "POST"},
    )
    assert r.status_code == 400
    assert "access-control-allow-origin" not in r.headers
