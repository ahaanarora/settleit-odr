"""
Legal Knowledge Base & Statutory Grounding API
Grounded RAG retrieval, playbook serving, provision verification, and citation reporting.
"""

import sys
import os
import json
import re
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

# Ensure settleit root is on sys.path
PROJECT_ROOT = Path(__file__).resolve().parents[4]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.core.database import get_db
from app.models.entities import Case
from services.legal.retriever import retriever, PROVISIONS_FILE, PLAYBOOKS_DIR
from services.legal.grounding import validate_legal_grounding, extract_citations

router = APIRouter(prefix="/legal", tags=["Legal Knowledge Base (RAG)"])

# Schemas
class LegalSearchRequest(BaseModel):
    query: str = Field(..., description="Legal or factual search query")
    dispute_type: Optional[str] = Field(None, description="Dispute category e.g. refund_refusal, defective_goods")
    case_id: Optional[str] = Field(None, description="Optional Case ID to infer dispute type")
    top_k: int = Field(5, ge=1, le=10, description="Number of provisions to retrieve")

class ProvisionOut(BaseModel):
    id: str
    act: str
    year: int
    section_number: str
    heading: str
    text: str
    source_url: str
    verified_by: Optional[str] = None
    verified_on: Optional[str] = None
    verification_status: str = "unverified"
    score: Optional[float] = 0.0
    playbook_match: Optional[bool] = False
    is_placeholder: Optional[bool] = False
    version: Optional[int] = 1

class ProvisionCreateIn(BaseModel):
    act: str
    year: int
    section_number: str
    heading: str
    text: str
    source_url: str
    dispute_types: Optional[List[str]] = []

class ProvisionVerifyIn(BaseModel):
    verified_by: str = Field(..., description="Name or advocate registration number of legal reviewer")
    notes: Optional[str] = Field(None, description="Optional verification notes")

class CitationReportIn(BaseModel):
    case_id: Optional[str] = None
    provision_id: str
    reason: str
    reported_by: Optional[str] = "party"

REPORTED_CITATIONS_FILE = PROVISIONS_FILE.parent / "reported_citations.json"

def load_provisions_data() -> List[Dict[str, Any]]:
    if PROVISIONS_FILE.exists():
        with open(PROVISIONS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return []

def save_provisions_data(data: List[Dict[str, Any]]):
    with open(PROVISIONS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    retriever.reload()

# Endpoints

@router.post("/search", response_model=List[ProvisionOut])
def search_legal_provisions(
    req: LegalSearchRequest,
    db: Session = Depends(get_db)
):
    """
    Retrieves top relevant statutory provisions using grounded retriever.
    Combines lexical search, section boosting, and dispute-specific playbook relevance.
    """
    dispute_type = req.dispute_type
    if not dispute_type and req.case_id:
        case = db.query(Case).filter(Case.id == req.case_id).first()
        if case:
            dispute_type = case.dispute_type or case.legal_category

    results = retriever.search(
        query=req.query,
        dispute_type=dispute_type,
        case_id=req.case_id,
        top_k=req.top_k
    )
    return results

@router.get("/provisions", response_model=List[ProvisionOut])
def list_provisions(
    act: Optional[str] = Query(None, description="Filter by statute name"),
    verification_status: Optional[str] = Query(None, description="Filter by verification status"),
    q: Optional[str] = Query(None, description="Search query")
):
    """
    Lists all statutory provisions in the legal knowledge base with optional filters.
    """
    all_provs = load_provisions_data()
    filtered = all_provs

    if act:
        filtered = [p for p in filtered if act.lower() in p.get("act", "").lower()]
    if verification_status:
        filtered = [p for p in filtered if p.get("verification_status", "").lower() == verification_status.lower()]
    if q:
        q_lower = q.lower()
        filtered = [
            p for p in filtered
            if q_lower in p.get("heading", "").lower()
            or q_lower in p.get("text", "").lower()
            or q_lower in p.get("section_number", "").lower()
            or q_lower in p.get("act", "").lower()
        ]

    return filtered

@router.post("/provisions", response_model=ProvisionOut)
def create_provision(prov_in: ProvisionCreateIn):
    """
    Adds a new provision to the structured legal corpus.
    """
    provs = load_provisions_data()
    clean_act = re.sub(r"[^\w]", "", prov_in.act.lower())
    clean_sec = re.sub(r"[^\w]", "", prov_in.section_number.lower())
    prov_id = f"{clean_act}_{prov_in.year}_{clean_sec}"

    # Check duplicate
    if any(p["id"] == prov_id for p in provs):
        raise HTTPException(status_code=400, detail=f"Provision with ID {prov_id} already exists.")

    new_prov = {
        "id": prov_id,
        "act": prov_in.act,
        "year": prov_in.year,
        "section_number": prov_in.section_number,
        "heading": prov_in.heading,
        "text": prov_in.text,
        "source_url": prov_in.source_url,
        "verified_by": None,
        "verified_on": None,
        "verification_status": "unverified",
        "is_placeholder": False,
        "version": 1,
        "history": [
            {
                "version": 1,
                "action": "created_manually",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "user": "admin"
            }
        ]
    }
    provs.append(new_prov)
    save_provisions_data(provs)
    return new_prov

@router.patch("/provisions/{provision_id}/verify", response_model=ProvisionOut)
def verify_provision(
    provision_id: str,
    verify_in: ProvisionVerifyIn
):
    """
    Marks a provision as officially verified against India Code statute text by a legal reviewer.
    Records reviewer name, timestamp, and version audit entry.
    """
    provs = load_provisions_data()
    target = None
    for p in provs:
        if p["id"] == provision_id:
            target = p
            break

    if not target:
        raise HTTPException(status_code=404, detail="Statutory provision not found.")

    new_ver = target.get("version", 1) + 1
    target["version"] = new_ver
    target["verified_by"] = verify_in.verified_by
    target["verified_on"] = datetime.now(timezone.utc).isoformat()
    target["verification_status"] = "verified"
    target["is_placeholder"] = False

    history = target.get("history", [])
    history.append({
        "version": new_ver,
        "action": "verified_against_official_statute",
        "verified_by": verify_in.verified_by,
        "notes": verify_in.notes or "Official text verified",
        "timestamp": datetime.now(timezone.utc).isoformat()
    })
    target["history"] = history

    save_provisions_data(provs)
    return target

@router.get("/provisions/{provision_id}/history")
def get_provision_history(provision_id: str):
    """
    Returns full version history and verification log for a provision.
    """
    provs = load_provisions_data()
    for p in provs:
        if p["id"] == provision_id:
            return {
                "provision_id": provision_id,
                "act": p.get("act"),
                "section_number": p.get("section_number"),
                "current_version": p.get("version", 1),
                "verification_status": p.get("verification_status"),
                "verified_by": p.get("verified_by"),
                "verified_on": p.get("verified_on"),
                "history": p.get("history", [])
            }
    raise HTTPException(status_code=404, detail="Statutory provision not found.")

@router.post("/report-citation")
def report_incorrect_citation(rep: CitationReportIn):
    """
    Allows a party or mediator to report an inaccurate or ungrounded citation.
    """
    reports = []
    if REPORTED_CITATIONS_FILE.exists():
        try:
            with open(REPORTED_CITATIONS_FILE, "r", encoding="utf-8") as f:
                reports = json.load(f)
        except Exception:
            reports = []

    new_report = {
        "report_id": f"rep_{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}_{len(reports)+1}",
        "case_id": rep.case_id,
        "provision_id": rep.provision_id,
        "reason": rep.reason,
        "reported_by": rep.reported_by,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "pending_review"
    }
    reports.append(new_report)

    with open(REPORTED_CITATIONS_FILE, "w", encoding="utf-8") as f:
        json.dump(reports, f, indent=2, ensure_ascii=False)

    return {
        "status": "recorded",
        "message": "Citation report submitted to legal governance team for immediate review.",
        "report_id": new_report["report_id"]
    }

@router.get("/playbooks/{dispute_type}")
def get_dispute_playbook(dispute_type: str):
    """
    Returns human-editable playbook detailing remedies, evidence, limitation periods, and citations.
    """
    pb = retriever.get_playbook(dispute_type)
    if not pb:
        raise HTTPException(status_code=404, detail=f"No playbook found for dispute type: {dispute_type}")
    return pb
