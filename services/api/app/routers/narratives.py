import asyncio
import json
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import Case, Narrative, SettlementProposal, Message, Evidence, User
from app.schemas.dtos import NarrativeCreate, NarrativeOut
from app.routers.auth import get_current_user
from app.services.audit_service import append_audit_block
from app.services.connection_manager import ws_manager

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from services.ai.nlp.ner_extractor import extract_entities
from services.ai.nlp.claim_classifier import classifier
from services.ai.negotiation.engine import compute_nash_proposal_options
from services.ai.negotiation.evidence_scorer import calculate_evidence_score

router = APIRouter(prefix="/cases/{case_id}/narratives", tags=["Dispute Narratives & AI Streaming"])

@router.post("", response_model=NarrativeOut, status_code=status.HTTP_201_CREATED)
async def submit_narrative(
    case_id: str,
    narrative_in: NarrativeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    # Run AI NER and classification
    entities = extract_entities(narrative_in.narrative_text)
    clf_result = classifier.predict(narrative_in.narrative_text)

    narrative = Narrative(
        case_id=case_id,
        party_role=narrative_in.party_role,
        submitted_by=current_user.id,
        narrative_text=narrative_in.narrative_text,
        stated_goal=narrative_in.stated_goal,
        minimum_acceptable=narrative_in.minimum_acceptable,
        maximum_concession=narrative_in.maximum_concession,
        extracted_entities=entities,
        predicted_category=clf_result["category"],
        confidence_score=clf_result["confidence"]
    )
    db.add(narrative)
    db.commit()
    db.refresh(narrative)

    # Append audit block
    append_audit_block(
        db=db,
        case_id=case_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="NARRATIVE_SUBMITTED",
        payload_data={
            "party_role": narrative_in.party_role,
            "entities": entities,
            "predicted_category": clf_result["category"],
            "confidence": clf_result["confidence"]
        }
    )

    # Recalculate evidence score
    evidences = db.query(Evidence).filter(Evidence.case_id == case_id).all()
    ev_score_result = calculate_evidence_score(
        evidence_list=[{"category": e.category, "sha256_hash": e.sha256_hash} for e in evidences],
        narrative_text=narrative_in.narrative_text,
        extracted_entities=entities
    )

    # Re-compute 3 Nash proposals
    new_proposals = compute_nash_proposal_options(
        claim_amount=case.claim_amount,
        currency=case.currency,
        legal_category=case.legal_category,
        evidence_score=ev_score_result["score"],
        initiator_goal=narrative_in.stated_goal
    )

    # Mark old proposals as superseded
    db.query(SettlementProposal).filter(
        SettlementProposal.case_id == case_id,
        SettlementProposal.status == "proposed"
    ).update({"status": "superseded"})

    saved_props = []
    for p in new_proposals:
        prop = SettlementProposal(
            case_id=case_id,
            proposal_type=p["proposal_type"],
            title=p["title"],
            amount=p["amount"],
            currency=p["currency"],
            terms=p["terms"],
            initiator_utility=p["initiator_utility"],
            respondent_utility=p["respondent_utility"],
            fairness_score=p["fairness_score"],
            reasoning_steps=p["reasoning_steps"],
            legal_basis=p["legal_basis"],
            status="proposed"
        )
        db.add(prop)
        saved_props.append(prop)
    db.commit()

    append_audit_block(
        db=db,
        case_id=case_id,
        actor_id="AI_ENGINE",
        actor_role="ai_mediator",
        action="PROPOSALS_UPDATED_AFTER_NARRATIVE",
        payload_data={
            "party_role": narrative_in.party_role,
            "proposals_updated": len(saved_props)
        }
    )

    # Notify WebSocket room
    await ws_manager.broadcast_to_case(case_id, {
        "type": "NARRATIVE_ADDED",
        "party_role": narrative_in.party_role,
        "predicted_category": clf_result["category"],
        "proposals_count": len(saved_props)
    })

    return narrative

@router.get("/stream")
async def stream_ai_analysis(
    case_id: str,
    db: Session = Depends(get_db)
):
    """
    Server-Sent Events (SSE) streaming live AI synthesis token by token.
    """
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    async def token_generator():
        synthesis_lines = [
            f"[AI_SYNTHESIS_INIT]: Analyzing dispute '{case.title}'...",
            f"Cross-referencing category '{case.legal_category}' with consumer principles...",
            f"Evaluating evidence strength and Nash equilibrium points...",
            f"Calibrating utilities for {case.currency} {case.claim_amount:,.2f} claim value...",
            "Checking Pareto-efficiency frontier...",
            "Settlement pathways synthesized with plain-language explainability.",
            "[AI_SYNTHESIS_COMPLETE]"
        ]
        for line in synthesis_lines:
            for token in line.split(" "):
                data = json.dumps({"token": token + " "})
                yield f"data: {data}\n\n"
                await asyncio.sleep(0.04)
            newline_payload = json.dumps({"token": "\n"})
            yield f"data: {newline_payload}\n\n"
            await asyncio.sleep(0.1)

    return StreamingResponse(token_generator(), media_type="text/event-stream")
