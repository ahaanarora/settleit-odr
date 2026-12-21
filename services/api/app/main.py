import sys
from pathlib import Path

# Add project root (settleit) and api directory to sys.path
PROJECT_ROOT = Path(__file__).resolve().parents[3]
API_DIR = Path(__file__).resolve().parents[1]
for p in [str(PROJECT_ROOT), str(API_DIR)]:
    if p not in sys.path:
        sys.path.insert(0, p)

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import time

from app.core.config import settings
from app.core.database import Base, engine
from app.routers import (
    auth, cases, narratives, evidence, negotiation, ai_router, mediator, audit, analytics, privacy, respondent, outbox, agreements, obligations, verification, legal, dockets
)

# Initialize database schema
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    description="""
# SettleIt: AI-Assisted Online Dispute Resolution (ODR) Platform API

A university interdisciplinary platform (Computer Science, Law, Business) providing:
- **Tiered Resolution Pathway**: Negotiation → Mediation → Arbitration
- **AI Decision Support**: Offline NER, TF-IDF + Logistic Regression claim classification, and Nash-bargaining settlement generation
- **Human Supervision**: Mediator queue and mandatory justified overrides
- **Cryptographic Audit Ledger**: SHA-256 block hash chain with real-time mathematical tampering detection
- **Legal Compliance**: Consent management, GDPR/DPDPA data portability and erasure

*Disclaimer: AI suggestions provide decision support and negotiation scaffolding, not formal legal advice.*
    """,
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url=f"{settings.API_V1_PREFIX}/docs",
    redoc_url=f"{settings.API_V1_PREFIX}/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "*"
    ],
    allow_origin_regex=r"^https?://.*$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers under API v1 prefix
prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(cases.router, prefix=prefix)
app.include_router(narratives.router, prefix=prefix)
app.include_router(evidence.router, prefix=prefix)
app.include_router(negotiation.router, prefix=prefix)
app.include_router(ai_router.router, prefix=prefix)
app.include_router(mediator.router, prefix=prefix)
app.include_router(audit.router, prefix=prefix)
app.include_router(analytics.router, prefix=prefix)
app.include_router(privacy.router, prefix=prefix)
app.include_router(respondent.router, prefix=prefix)
app.include_router(outbox.router, prefix=prefix)
app.include_router(agreements.router, prefix=prefix)
app.include_router(obligations.router, prefix=prefix)
app.include_router(verification.router, prefix=prefix)
app.include_router(legal.router, prefix=prefix)
app.include_router(dockets.router, prefix=prefix)

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "version": settings.PROJECT_VERSION,
        "mode": "offline-first AI decision support",
        "docs_url": f"{settings.API_V1_PREFIX}/docs",
        "status": "operational",
        "disclaimer": "AI suggestions are decision support, not legal advice."
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "database": "connected", "ai_engine": "online"}
