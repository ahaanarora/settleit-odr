import asyncio
import httpx
import sys
from pathlib import Path

API_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = API_DIR.parent.parent
sys.path.insert(0, str(API_DIR))
sys.path.insert(0, str(ROOT_DIR))

from app.main import app

async def run_all_checks():
    print("--- Starting SettleIt API Integration & Endpoint Suite ---")
    transport = httpx.ASGITransport(app=app, lifespan="off")
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        # 1. Root and Health
        res = await client.get("/")
        assert res.status_code == 200, f"Root failed: {res.status_code}"
        print("✓ Root endpoint operational:", res.json()["platform"])

        h_res = await client.get("/health")
        assert h_res.status_code == 200
        print("✓ Health check operational:", h_res.json()["status"])

        # 2. Auth Login and Me
        login_res = await client.post(
            "/api/v1/auth/login",
            json={"email": "priya.sharma@example.com", "password": "Password123!"}
        )
        assert login_res.status_code == 200, f"Login failed: {login_res.text}"
        tokens = login_res.json()
        token = tokens["access_token"]
        print(f"✓ Authentication login successful for {tokens['user']['email']} (Role: {tokens['user']['role']})")

        me_res = await client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert me_res.status_code == 200
        print("✓ User profile retrieved (/auth/me):", me_res.json()["full_name"])

        # 3. Live AI Analysis
        ai_res = await client.post(
            "/api/v1/ai/analyze",
            json={"narrative_text": "I was double charged ₹18,450 on order #IND-98421 for flight cancellation on 15 Oct 2026."}
        )
        assert ai_res.status_code == 200
        ai_data = ai_res.json()
        print(f"✓ Live AI Analysis: category='{ai_data['predicted_category']}', confidence={ai_data['confidence']}, entities={len(ai_data['entities']['amounts'])} amounts found")

        # 4. Cases list
        cases_res = await client.get(
            "/api/v1/cases",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert cases_res.status_code == 200
        cases = cases_res.json()
        print(f"✓ Cases retrieved for user: {len(cases)} cases")

        # 5. Case detail
        c_detail = await client.get(
            "/api/v1/cases/case-01",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert c_detail.status_code == 200
        detail_data = c_detail.json()
        print(f"✓ Case detail retrieved: '{detail_data['case']['title']}', proposals={len(detail_data['proposals'])}")

        # 6. Cryptographic Audit Verification
        audit_res = await client.post("/api/v1/cases/case-01/audit/verify")
        assert audit_res.status_code == 200
        audit_data = audit_res.json()
        assert audit_data["valid"] is True
        print(f"✓ Cryptographic Audit Chain Verified: {audit_data['block_count']} blocks verified, broken_index={audit_data['broken_index']}")

        # 7. Analytics Summary
        ana_res = await client.get("/api/v1/analytics/summary")
        assert ana_res.status_code == 200
        ana_data = ana_res.json()
        print(f"✓ Analytics summary: total={ana_data['total_disputes']}, acceptance_rate={ana_data['settlement_acceptance_rate']}%, avg_fairness={ana_data['avg_fairness_score']}")

        # 8. Privacy Data Export
        priv_res = await client.get(
            "/api/v1/privacy/export",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert priv_res.status_code == 200
        priv_data = priv_res.json()
        print(f"✓ GDPR/DPDPA Data Export verified: {len(priv_data['cases_initiated'])} cases, format='{priv_data['format']}'")

    print("\n🎉 ALL API & ENDPOINT INTEGRATION CHECKS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_all_checks())
