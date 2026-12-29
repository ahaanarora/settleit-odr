from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any

from app.core.database import get_db
from app.models.entities import SettlementProposal, Case
from app.schemas.dtos import LiveAnalysisRequest, LiveAnalysisResponse, ExtractedEntities

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from services.ai.nlp.ner_extractor import extract_entities
from services.ai.nlp.claim_classifier import classifier
from services.ai.negotiation.engine import compute_nash_proposal_options
from services.legal.retriever import retriever

router = APIRouter(prefix="/ai", tags=["AI Decision Support"])

CATEGORY_TO_PLAYBOOK = {
    "refund": ("refund_refusal", "Withholding a refund past 30 days or failing to reverse cancelled order charges violates statutory e-commerce & consumer duties."),
    "defective_product": ("defective_goods", "Supplying defective, damaged, or wrong/obsolete goods entitles the buyer to replacement, repair, or full refund under product liability rules."),
    "non_delivery": ("non_delivery", "Failure to deliver prepaid goods constitutes deficiency in service and unfair trade practice."),
    "service_quality": ("poor_service", "Shortcomings in agreed service standards create actionable deficiency in service claims."),
    "b2b_invoice": ("unpaid_invoices", "Delaying verified commercial/MSME milestone payments breaches statutory payment timelines and digital contract law."),
}

@router.post("/analyze", response_model=LiveAnalysisResponse)
def analyze_dispute_narrative(req: LiveAnalysisRequest):
    """
    Live AI understanding endpoint called dynamically as user types narrative.
    Extracts entities (amounts, dates, order IDs, parties), classifies category,
    and retrieves grounded Indian statutory reasoning.
    """
    entities_dict = extract_entities(req.narrative_text)
    clf = classifier.predict(req.narrative_text)

    playbook_key, default_why = CATEGORY_TO_PLAYBOOK.get(
        clf["category"], ("refund_refusal", "Consumer protection and statutory fairness principles apply.")
    )
    provisions = retriever.search(query=req.narrative_text, dispute_type=playbook_key, top_k=3)

    applicable_statutes = [
        {
            "act": p.get("act"),
            "section_number": p.get("section_number"),
            "heading": p.get("heading"),
            "score": p.get("score", 0.0),
        }
        for p in provisions
    ]

    if provisions:
        cited_list = "; ".join(f"{p.get('act')} Sec {p.get('section_number')} ({p.get('heading')})" for p in provisions[:2])
        legal_reasoning = (
            f"Identified as {clf['category_label']} ({round(clf['confidence'] * 100, 1)}% confidence). "
            f"Applied law: {cited_list}. {default_why}"
        )
    else:
        legal_reasoning = f"Identified as {clf['category_label']} ({round(clf['confidence'] * 100, 1)}% confidence). No applicable provision found in current index."

    entities = ExtractedEntities(
        parties=entities_dict["parties"],
        amounts=entities_dict["amounts"],
        dates=entities_dict["dates"],
        order_ids=entities_dict["order_ids"],
        key_terms=entities_dict["key_terms"]
    )

    return LiveAnalysisResponse(
        predicted_category=clf["category"],
        category_label=clf["category_label"],
        confidence=clf["confidence"],
        confidence_score=clf["confidence"],
        all_scores=clf["all_scores"],
        entities=entities,
        suggested_focus=clf["suggested_focus"],
        legal_reasoning=legal_reasoning,
        applicable_statutes=applicable_statutes,
        disclaimer="AI suggestions are decision support, not legal advice."
    )

@router.post("/propose")
def generate_proposals(
    claim_amount: float,
    currency: str = "INR",
    legal_category: str = "refund",
    evidence_score: float = 0.50
):
    """Generates 3 Nash-bargaining settlement options with plain-language reasoning."""
    proposals = compute_nash_proposal_options(
        claim_amount=claim_amount,
        currency=currency,
        legal_category=legal_category,
        evidence_score=evidence_score
    )
    return {
        "disclaimer": "AI suggestions are decision support, not legal advice.",
        "evidence_strength_calibrated": evidence_score,
        "proposals": proposals
    }

@router.get("/explain/{proposal_id}")
def explain_proposal(proposal_id: str, db: Session = Depends(get_db)):
    """Provides plain-language, explainable AI reasoning steps and utility foundations."""
    proposal = db.query(SettlementProposal).filter(SettlementProposal.id == proposal_id).first()
    if not proposal:
        raise HTTPException(status_code=404, detail="Settlement proposal not found")

    return {
        "proposal_id": proposal.id,
        "title": proposal.title,
        "amount": proposal.amount,
        "currency": proposal.currency,
        "fairness_score": proposal.fairness_score,
        "legal_basis": proposal.legal_basis,
        "utilities": {
            "initiator_utility": proposal.initiator_utility,
            "respondent_utility": proposal.respondent_utility,
            "nash_product": round(proposal.initiator_utility * proposal.respondent_utility, 3)
        },
        "reasoning_steps": proposal.reasoning_steps,
        "is_human_override": proposal.is_human_override,
        "override_justification": proposal.override_justification,
        "disclaimer": "AI suggestions are decision support, not legal advice."
    }
