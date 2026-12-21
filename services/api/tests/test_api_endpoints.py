import pytest
import httpx
from app.main import app

@pytest.fixture
def anyio_backend():
    return 'asyncio'

@pytest.mark.anyio
async def test_api_root_and_health():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as client:
        res = await client.get("/")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "operational"
        assert "disclaimer" in data

        h_res = await client.get("/health")
        assert h_res.status_code == 200
        assert h_res.json()["status"] == "healthy"

@pytest.mark.anyio
async def test_auth_login_and_me():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as client:
        res = await client.post(
            "/api/v1/auth/login",
            json={"email": "priya.sharma@example.com", "password": "Password123!"}
        )
        assert res.status_code == 200
        token_data = res.json()
        token = token_data["access_token"]
        assert token is not None

        me_res = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert me_res.status_code == 200
        me_data = me_res.json()
        assert me_data["email"] == "priya.sharma@example.com"
        assert me_data["role"] == "consumer"

@pytest.mark.anyio
async def test_ai_live_analysis_endpoint():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as client:
        res = await client.post(
            "/api/v1/ai/analyze",
            json={"narrative_text": "I was double charged ₹12,500 on order #ORD-99124 on 14th October 2026."}
        )
        assert res.status_code == 200
        data = res.json()
        assert data["predicted_category"] == "refund"
        assert data["confidence"] > 0.5
        assert len(data["entities"]["order_ids"]) >= 1
        assert "disclaimer" in data

@pytest.mark.anyio
async def test_audit_verify_api_endpoint():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as client:
        res = await client.post("/api/v1/cases/case-01/audit/verify")
        assert res.status_code == 200
        data = res.json()
        assert data["valid"] is True
        assert data["block_count"] >= 3
        assert data["broken_index"] is None

@pytest.mark.anyio
async def test_analytics_summary_endpoint():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://testserver") as client:
        res = await client.get("/api/v1/analytics/summary")
        assert res.status_code == 200
        data = res.json()
        assert data["total_disputes"] >= 10
        assert data["settlement_acceptance_rate"] > 0
        assert "traditional_comparison" in data
