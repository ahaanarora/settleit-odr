import hashlib
import time
import random
import secrets
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.models.entities import Case, User, Narrative, SettlementProposal, Message, Evidence, Offer
from app.schemas.dtos import (
    CaseCreate, CaseOut, CaseTierUpdate, CaseStatusUpdate, ProposalOut, GuidedFilingCreate, CaseFactsUpdate
)
from app.routers.auth import get_current_user
from app.services.audit_service import append_audit_block
from app.services.notification_service import send_notification
from app.services.connection_manager import ws_manager
from app.services.case_file_service import (
    CATEGORY_MAP,
    ensure_case_dossier_pdf,
    extract_case_dossier_text,
    list_case_stored_files,
)
from app.services.docket_parser import analyze_raw_case_file
from app.routers.dockets import (
    DISPUTE_TO_CATEGORY,
    build_docket_legal_reasoning,
    calculate_reference_range,
    compute_ai_case_scores,
)
from services.legal.retriever import retriever
from services.ai.nlp.hindi_normalizer import build_bilingual_nlp_text

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from services.ai.nlp.ner_extractor import extract_entities
from services.ai.nlp.claim_classifier import classifier
from services.ai.negotiation.engine import compute_nash_proposal_options
from services.ai.negotiation.evidence_scorer import calculate_evidence_score
from services.ai.templates.mediator_phrases import (
    generate_mediator_opening, generate_escalation_announcement, generate_proposal_introduction
)

router = APIRouter(prefix="/cases", tags=["Dispute Cases"])

def generate_case_number() -> str:
    rnd = random.randint(1000, 9999)
    return f"SET-2026-{rnd}"

@router.post("/guided", response_model=CaseOut, status_code=status.HTTP_201_CREATED)
def create_guided_case(
    case_in: GuidedFilingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case_num = generate_case_number()
    invite_token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    deadline = now + timedelta(days=7)

    # Resolve respondent if known
    respondent_user = None
    if case_in.respondent_email:
        respondent_user = db.query(User).filter(User.email == case_in.respondent_email).first()

    # Pre-populate initial factual synthesis
    agreed_init = [
        f"Claimant filed under category: {case_in.dispute_type.replace('_', ' ').title()}",
        f"Order/transaction amount recorded as {case_in.currency} {case_in.amount_paid:,.2f}" + (f" on {case_in.order_date}" if case_in.order_date else "")
    ]
    disputed_init = [
        f"Promised: {case_in.what_was_promised[:180]}",
        f"Actual event reported by claimant: {case_in.what_happened[:180]}",
        f"Relief sought: {case_in.desired_outcome[:180]}"
    ]

    new_case = Case(
        case_number=case_num,
        title=case_in.title,
        description=case_in.what_happened[:300] + ("..." if len(case_in.what_happened) > 300 else ""),
        dispute_type=case_in.dispute_type,
        legal_category=case_in.dispute_type,
        tier="negotiation",
        status="awaiting_response",
        initiator_id=current_user.id,
        respondent_id=respondent_user.id if respondent_user else None,
        respondent_name=case_in.respondent_name or (respondent_user.full_name if respondent_user else "Respondent Party"),
        respondent_email=case_in.respondent_email,
        respondent_phone=case_in.respondent_phone,
        order_date=case_in.order_date,
        amount_paid=case_in.amount_paid,
        claim_amount=case_in.claim_amount,
        currency=case_in.currency,
        what_was_promised=case_in.what_was_promised,
        what_happened=case_in.what_happened,
        what_was_tried=case_in.what_was_tried,
        desired_outcome=case_in.desired_outcome,
        minimum_acceptable_outcome=case_in.minimum_acceptable_outcome,
        respondent_status="pending_invite",
        invite_token=invite_token,
        invite_expires_at=deadline,
        response_deadline=deadline,
        agreed_facts=agreed_init,
        disputed_facts=disputed_init,
        is_pilot=case_in.is_pilot,
        created_at=now,
        updated_at=now
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    # 1. Cryptographic Genesis Audit Block
    append_audit_block(
        db=db,
        case_id=new_case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="CASE_FILED_GUIDED",
        payload_data={
            "case_number": new_case.case_number,
            "dispute_type": new_case.dispute_type,
            "claim_amount": new_case.claim_amount,
            "currency": new_case.currency,
            "order_date": new_case.order_date,
            "invite_token": new_case.invite_token,
            "response_deadline": deadline.isoformat(),
            "initiator_id": current_user.id
        }
    )

    # 2. Record Complainant Narrative
    nar_text = f"PROMISED: {case_in.what_was_promised}\nWHAT HAPPENED: {case_in.what_happened}"
    if case_in.what_was_tried:
        nar_text += f"\nTRIED: {case_in.what_was_tried}"
    if case_in.free_text_story:
        nar_text += f"\nFULL STORY: {case_in.free_text_story}"

    entities = extract_entities(nar_text)
    clf = classifier.predict(nar_text)

    narrative = Narrative(
        case_id=new_case.id,
        party_role="initiator",
        submitted_by=current_user.id,
        narrative_text=nar_text,
        stated_goal=case_in.desired_outcome,
        minimum_acceptable=case_in.claim_amount if not case_in.minimum_acceptable_outcome else None,
        extracted_entities=entities,
        predicted_category=clf["category"],
        confidence_score=clf["confidence"],
        created_at=now
    )
    db.add(narrative)
    db.commit()

    # 3. Dispatch Outbox Email & SMS Notifications
    invite_url = f"http://localhost:3000/respond/{invite_token}"
    mock_otp = "123456"

    # Email
    send_notification(
        db=db,
        recipient=case_in.respondent_email,
        channel="email",
        subject=f"Notice of Online Dispute #{new_case.case_number} — SettleIt Dispute Resolution",
        body=(
            f"Dear {new_case.respondent_name},\n\n"
            f"{current_user.full_name} has initiated an online dispute concerning '{new_case.title}' "
            f"for a claim value of {new_case.currency} {new_case.claim_amount:,.2f}.\n\n"
            f"SettleIt is an impartial Online Dispute Resolution platform operating under the Mediation Act 2023. "
            f"You have a 7-day response window (until {deadline.strftime('%d %b %Y, %I:%M %p UTC')}) to review "
            f"the claim, inspect evidence, and propose or accept a resolution.\n\n"
            f"Access your secure response portal directly here:\n{invite_url}\n\n"
            f"Your one-time access verification code is: {mock_otp}\n\n"
            f"Sincerely,\nSettleIt Automated Notice Registry"
        ),
        case_id=new_case.id,
        metadata_json={
            "invite_token": invite_token,
            "invite_url": invite_url,
            "mock_otp": mock_otp,
            "deadline": deadline.isoformat(),
            "claim_amount": new_case.claim_amount
        }
    )

    # SMS if phone provided
    if case_in.respondent_phone:
        send_notification(
            db=db,
            recipient=case_in.respondent_phone,
            channel="sms",
            subject=f"Dispute Notice #{new_case.case_number}",
            body=(
                f"SettleIt ODR: Dispute #{new_case.case_number} filed by {current_user.full_name} (₹{new_case.claim_amount:,.0f}). "
                f"Respond by {deadline.strftime('%d %b')}: {invite_url} (OTP: {mock_otp})"
            ),
            case_id=new_case.id,
            metadata_json={"invite_token": invite_token, "mock_otp": mock_otp}
        )

    # 4. Generate AI Reference Range & Proposals using real narrative entity score
    initial_ev_result = calculate_evidence_score([], narrative_text=nar_text, extracted_entities=entities)
    proposals_data = compute_nash_proposal_options(
        claim_amount=new_case.claim_amount,
        currency=new_case.currency,
        legal_category=new_case.legal_category,
        evidence_score=initial_ev_result["score"],
        initiator_goal=case_in.desired_outcome
    )
    for p in proposals_data:
        prop = SettlementProposal(
            case_id=new_case.id,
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
    db.commit()

    # 5. Opening message in case room
    opening_msg = (
        f"Case #{new_case.case_number} filed successfully under '{case_in.dispute_type.replace('_', ' ').title()}'. "
        f"A secure notification with a 7-day response deadline ({deadline.strftime('%d %b %Y')}) has been dispatched "
        f"to the respondent ({new_case.respondent_email}). Direct invitation link: {invite_url}"
    )
    msg = Message(
        case_id=new_case.id,
        sender_id=None,
        sender_name="SettleIt Case Registry",
        sender_role="system",
        content=opening_msg
    )
    db.add(msg)
    db.commit()

    return new_case

@router.post("", response_model=CaseOut, status_code=status.HTTP_201_CREATED)
def create_case(
    case_in: CaseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case_num = generate_case_number()
    
    # Resolve or create respondent reference if email provided
    respondent_user = None
    if case_in.respondent_email:
        respondent_user = db.query(User).filter(User.email == case_in.respondent_email).first()

    new_case = Case(
        case_number=case_num,
        title=case_in.title,
        description=case_in.description,
        legal_category=case_in.legal_category,
        tier="negotiation",
        status="open",
        initiator_id=current_user.id,
        respondent_id=respondent_user.id if respondent_user else None,
        respondent_name=case_in.respondent_name or (respondent_user.full_name if respondent_user else "Respondent Party"),
        respondent_email=case_in.respondent_email,
        claim_amount=case_in.claim_amount,
        currency=case_in.currency
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    # 1. Genesis Audit Block
    append_audit_block(
        db=db,
        case_id=new_case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="CASE_CREATED",
        payload_data={
            "case_number": new_case.case_number,
            "title": new_case.title,
            "category": new_case.legal_category,
            "claim_amount": new_case.claim_amount,
            "currency": new_case.currency,
            "initiator_id": current_user.id
        }
    )

    # 2. Process Initial Narrative if provided
    if case_in.initial_narrative:
        # Run AI entity extraction & claim category classification
        entities = extract_entities(case_in.initial_narrative)
        clf_result = classifier.predict(case_in.initial_narrative)

        # Update case category if AI predicts with high confidence
        if clf_result["confidence"] >= 0.70:
            new_case.legal_category = clf_result["category"]
            db.commit()

        narrative = Narrative(
            case_id=new_case.id,
            party_role="initiator",
            submitted_by=current_user.id,
            narrative_text=case_in.initial_narrative,
            stated_goal=case_in.stated_goal,
            extracted_entities=entities,
            predicted_category=clf_result["category"],
            confidence_score=clf_result["confidence"]
        )
        db.add(narrative)
        db.commit()

        append_audit_block(
            db=db,
            case_id=new_case.id,
            actor_id=current_user.id,
            actor_role=current_user.role,
            action="NARRATIVE_SUBMITTED",
            payload_data={
                "party_role": "initiator",
                "extracted_entities": entities,
                "predicted_category": clf_result["category"],
                "confidence": clf_result["confidence"]
            }
        )

        # 3. Generate initial 3 Nash proposals from narrative entity corroboration
        initial_ev_result = calculate_evidence_score(
            [], narrative_text=case_in.initial_narrative, extracted_entities=entities
        )
        proposals_data = compute_nash_proposal_options(
            claim_amount=new_case.claim_amount,
            currency=new_case.currency,
            legal_category=new_case.legal_category,
            evidence_score=initial_ev_result["score"],
            initiator_goal=case_in.stated_goal
        )

        created_proposals = []
        for p in proposals_data:
            prop = SettlementProposal(
                case_id=new_case.id,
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
            created_proposals.append(prop)
        db.commit()

        append_audit_block(
            db=db,
            case_id=new_case.id,
            actor_id="AI_ENGINE",
            actor_role="ai_mediator",
            action="AI_PROPOSALS_GENERATED",
            payload_data={
                "proposal_count": len(created_proposals),
                "proposals": [
                    {"type": p.proposal_type, "title": p.title, "amount": p.amount, "fairness": p.fairness_score}
                    for p in created_proposals
                ]
            }
        )

        # 4. Post AI Mediator Greeting in Case Room
        opening_msg = generate_mediator_opening(
            case_title=new_case.title,
            initiator_name=current_user.full_name,
            respondent_name=new_case.respondent_name,
            category=new_case.legal_category
        )
        msg = Message(
            case_id=new_case.id,
            sender_id=None,
            sender_name="SettleIt AI Mediator",
            sender_role="ai_mediator",
            content=opening_msg
        )
        db.add(msg)
        db.commit()

    return new_case

@router.get("", response_model=List[CaseOut])
def list_cases(
    status: Optional[str] = None,
    category: Optional[str] = None,
    tier: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Case)

    # Role-based scoping: Mediators and Admins see all cases;
    # Consumers/Businesses see cases they participate in, plus public dockets and pilot cases
    if current_user.role not in ["mediator", "admin"]:
        query = query.filter(
            (Case.initiator_id == current_user.id) | 
            (Case.respondent_id == current_user.id) | 
            (Case.respondent_email == current_user.email) |
            (Case.case_number.like("PUB-%")) |
            (Case.is_pilot == True)
        )

    if status:
        query = query.filter(Case.status == status)
    if category:
        query = query.filter(Case.legal_category == category)
    if tier:
        query = query.filter(Case.tier == tier)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (Case.title.ilike(search_pattern)) | 
            (Case.case_number.ilike(search_pattern)) |
            (Case.respondent_name.ilike(search_pattern))
        )

    cases = query.order_by(Case.created_at.desc()).all()
    return cases

@router.get("/{id}")
def get_case_detail(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")
    
    # Permissions check: Mediators/Admins, participants, or public dockets & pilot evaluation cases
    is_public_or_eval = (
        (case.case_number and case.case_number.startswith("PUB-")) or 
        getattr(case, "is_pilot", False) is True or
        (case.id and case.id.startswith("case-"))
    )
    if current_user.role not in ["mediator", "admin"]:
        if not is_public_or_eval:
            if case.initiator_id != current_user.id and case.respondent_id != current_user.id and case.respondent_email != current_user.email:
                raise HTTPException(status_code=403, detail="Unauthorized to view this case")

    # Determine user active relationship for interactive controls
    is_initiator = (current_user.id == case.initiator_id) or (is_public_or_eval and current_user.role == "consumer")
    is_respondent = (current_user.id == case.respondent_id or current_user.email == case.respondent_email) or (is_public_or_eval and current_user.role == "business")
    is_mediator = current_user.role in ["mediator", "admin"]

    # Canonicalize dispute_type if a richer legal_category was saved
    if case.legal_category in CATEGORY_MAP:
        mapped_dt = CATEGORY_MAP[case.legal_category]
        if not case.dispute_type or (case.dispute_type == "refund_refusal" and case.legal_category not in ("refund", "refund_refusal")):
            case.dispute_type = mapped_dt

    # Serialize case with related objects
    proposals = db.query(SettlementProposal).filter(SettlementProposal.case_id == id).all()
    narratives = db.query(Narrative).filter(Narrative.case_id == id).all()
    evidence_items = db.query(Evidence).filter(Evidence.case_id == id).all()
    evidence_count = len(evidence_items)

    combined_narrative_text = " ".join(
        [case.title or "", case.description or ""] + [n.narrative_text or "" for n in narratives]
    ).strip()
    extracted = extract_entities(combined_narrative_text)

    evidence_score_data = calculate_evidence_score(
        evidence_list=[{"category": e.category, "sha256_hash": e.sha256_hash} for e in evidence_items],
        narrative_text=combined_narrative_text,
        extracted_entities=extracted,
    )

    initiator_info = (
        {"id": case.initiator.id, "name": case.initiator.full_name, "email": case.initiator.email}
        if case.initiator
        else {"id": case.initiator_id, "name": "Claimant", "email": "claimant@publicdocket.in"}
    )

    return {
        "case": CaseOut.model_validate(case),
        "initiator": initiator_info,
        "respondent": {"id": case.respondent_id, "name": case.respondent_name, "email": case.respondent_email},
        "proposals": [ProposalOut.model_validate(p) for p in proposals],
        "evidence_score": evidence_score_data,
        "narratives": [
            {
                "id": n.id,
                "party_role": n.party_role,
                "submitted_by": n.submitted_by,
                "narrative_text": n.narrative_text,
                "stated_goal": n.stated_goal,
                "extracted_entities": n.extracted_entities,
                "predicted_category": n.predicted_category,
                "confidence_score": n.confidence_score,
                "created_at": n.created_at
            }
            for n in narratives
        ],
        "evidence_count": evidence_count,
        "is_initiator": is_initiator,
        "is_respondent": is_respondent,
        "is_mediator": is_mediator
    }

@router.patch("/{id}/tier")
async def update_case_tier(
    id: str,
    tier_in: CaseTierUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    old_tier = case.tier
    case.tier = tier_in.target_tier
    if tier_in.target_tier in ["mediation", "arbitration"]:
        case.requires_mediator_review = True
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    # Append audit block
    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="TIER_ESCALATED",
        payload_data={
            "previous_tier": old_tier,
            "new_tier": tier_in.target_tier,
            "reason": tier_in.reason,
            "escalated_by": current_user.full_name
        }
    )

    # Post announcement message
    announcement = generate_escalation_announcement(old_tier, tier_in.target_tier, tier_in.reason)
    msg = Message(
        case_id=case.id,
        sender_id=None,
        sender_name="System Escalation Sentinel",
        sender_role="system",
        content=announcement
    )
    db.add(msg)
    db.commit()

    # Broadcast via WebSocket
    await ws_manager.broadcast_to_case(case.id, {
        "type": "TIER_UPDATED",
        "case_id": case.id,
        "new_tier": tier_in.target_tier,
        "announcement": announcement
    })

    return {"status": "success", "tier": case.tier, "previous_tier": old_tier}

@router.patch("/{id}/status")
def update_case_status(
    id: str,
    status_in: CaseStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    old_status = case.status
    case.status = status_in.status
    if status_in.resolution_amount is not None:
        case.resolution_amount = status_in.resolution_amount
    if status_in.accepted_proposal_id:
        case.accepted_proposal_id = status_in.accepted_proposal_id
    if status_in.status in ["resolved", "closed"]:
        case.resolved_at = datetime.now(timezone.utc)
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="STATUS_UPDATED",
        payload_data={
            "previous_status": old_status,
            "new_status": case.status,
            "resolution_amount": case.resolution_amount,
            "accepted_proposal_id": case.accepted_proposal_id
        }
    )

    return {"status": "success", "case_status": case.status}

@router.patch("/{id}/facts")
def update_case_facts(
    id: str,
    facts_in: CaseFactsUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    case.agreed_facts = facts_in.agreed_facts
    case.disputed_facts = facts_in.disputed_facts
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="FACTS_TABLE_UPDATED",
        payload_data={
            "agreed_count": len(facts_in.agreed_facts),
            "disputed_count": len(facts_in.disputed_facts),
            "updated_by": current_user.full_name
        }
    )

    return {
        "status": "success",
        "agreed_facts": case.agreed_facts,
        "disputed_facts": case.disputed_facts
    }

@router.get("/{id}/timeline")
def get_case_timeline(
    id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    events = []
    
    # 1. Transaction / Order
    if case.order_date:
        events.append({
            "id": "t-order",
            "timestamp": case.order_date,
            "stage": "ORIGIN",
            "title": "Commercial Transaction / Order",
            "description": f"Transaction of {case.currency} {case.amount_paid:,.2f} recorded.",
            "actor": "Initiator",
            "actor_role": "consumer"
        })

    # 2. Case filing
    events.append({
        "id": "t-filed",
        "timestamp": case.created_at.isoformat() if case.created_at else datetime.now(timezone.utc).isoformat(),
        "stage": "FILING",
        "title": f"Complaint Filed: #{case.case_number}",
        "description": f"Dispute intake submitted by {case.initiator.full_name if case.initiator else 'Claimant'}.",
        "actor": case.initiator.full_name if case.initiator else "Claimant",
        "actor_role": "complainant"
    })

    # 3. Invitation dispatched
    if case.invite_token:
        events.append({
            "id": "t-invite",
            "timestamp": case.created_at.isoformat() if case.created_at else datetime.now(timezone.utc).isoformat(),
            "stage": "INVITATION",
            "title": f"Notice Dispatched to {case.respondent_name}",
            "description": "Expiring 7-day invitation link sent via email/SMS.",
            "actor": "SettleIt Registry",
            "actor_role": "system"
        })

    # 4. Evidence exhibits
    evidence_items = db.query(Evidence).filter(Evidence.case_id == case.id).order_by(Evidence.created_at.asc()).all()
    for ev in evidence_items:
        events.append({
            "id": f"t-ev-{ev.id}",
            "timestamp": ev.created_at.isoformat() if ev.created_at else case.created_at.isoformat(),
            "stage": "EXHIBIT",
            "title": f"Exhibit {ev.exhibit_number or 'E'}: {ev.file_name}",
            "description": f"Category: {ev.category} ({ev.file_size // 1024} KB). SHA-256 fingerprint verified.",
            "actor": ev.uploader.full_name if ev.uploader else "Party",
            "actor_role": "party"
        })

    # 5. Respondent action
    if case.respondent_status in ["viewed", "responded", "declined"]:
        events.append({
            "id": "t-resp-view",
            "timestamp": case.updated_at.isoformat() if case.updated_at else datetime.now(timezone.utc).isoformat(),
            "stage": "RESPONSE",
            "title": f"Respondent Action: {case.respondent_status.title()}",
            "description": f"Respondent {case.respondent_name} accessed the case portal.",
            "actor": case.respondent_name or "Respondent",
            "actor_role": "respondent"
        })

    # 6. Offers
    offers = db.query(Offer).filter(Offer.case_id == case.id).order_by(Offer.created_at.asc()).all()
    for off in offers:
        events.append({
            "id": f"t-off-{off.id}",
            "timestamp": off.created_at.isoformat() if off.created_at else case.created_at.isoformat(),
            "stage": "OFFER",
            "title": f"Structured Offer: {off.offer_type.replace('_', ' ').title()}",
            "description": f"Amount: {off.currency} {off.amount:,.2f} — Status: {off.status.upper()}",
            "actor": off.offered_by_role.title(),
            "actor_role": off.offered_by_role
        })

    return sorted(events, key=lambda x: str(x["timestamp"]))

class CasePilotToggle(BaseModel):
    is_pilot: bool

@router.patch("/{id}/pilot")
def toggle_case_pilot_mode(
    id: str,
    pilot_in: CasePilotToggle,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    case.is_pilot = pilot_in.is_pilot
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="PILOT_TAG_UPDATED",
        payload_data={
            "is_pilot": case.is_pilot,
            "updated_by": current_user.full_name
        }
    )

    return {"status": "success", "is_pilot": case.is_pilot}


@router.get("/{id}/dossier/files")
def get_case_stored_files(
    id: str,
    db: Session = Depends(get_db)
):
    """Returns all physical case files (official dossier PDF + stored exhibits) for a case."""
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")
    return list_case_stored_files(db, case)


@router.get("/{id}/dossier/pdf")
def open_case_dossier_pdf(
    id: str,
    inline: bool = True,
    db: Session = Depends(get_db)
):
    """Opens or downloads the case's official stored PDF dossier."""
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")
    pdf_path = ensure_case_dossier_pdf(db, case)
    return FileResponse(
        str(pdf_path),
        filename=pdf_path.name,
        media_type="application/pdf",
        content_disposition_type="inline" if inline else "attachment",
    )


@router.post("/{id}/dossier/analyze")
def analyze_stored_case_dossier(
    id: str,
    db: Session = Depends(get_db)
):
    """Extracts text from the case's stored PDF dossier and runs full SettleIt AI & India Code RAG verification."""
    t0 = time.perf_counter()
    case = db.query(Case).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    dossier_pdf = ensure_case_dossier_pdf(db, case)
    dossier_bytes = dossier_pdf.read_bytes()
    dossier_sha = hashlib.sha256(dossier_bytes).hexdigest()
    raw_text = extract_case_dossier_text(db, case, dossier_pdf)

    docket = analyze_raw_case_file(raw_text)
    # Reconcile authoritative DB case metadata & verified DB exhibits so analysis never drifts on seeded cases
    canonical_dt = CATEGORY_MAP.get(case.legal_category or "", CATEGORY_MAP.get(case.dispute_type or "", docket["dispute_type"]))
    if case.legal_category and case.legal_category in CATEGORY_MAP:
        docket["dispute_type"] = canonical_dt
    docket["title"] = case.title
    docket["citation"] = case.case_number
    docket["claim_amount"] = float(case.claim_amount or docket["claim_amount"])
    docket["exceeds_small_claims_cap"] = docket["claim_amount"] > 500000.0

    db_exhibits = db.query(Evidence).filter(Evidence.case_id == case.id).all()
    if db_exhibits:
        docket["exhibits"] = [
            {
                "exhibit_number": ev.exhibit_number or f"C-{idx + 1}",
                "file_name": ev.file_name,
                "file_type": ev.file_type,
                "file_size": ev.file_size,
                "category": ev.category or "receipt",
                "sha256_hash": ev.sha256_hash,
            }
            for idx, ev in enumerate(db_exhibits)
        ]

    rag_query = build_bilingual_nlp_text(f"{docket['title']} {docket['dispute_type']} {raw_text[:1400]}")
    grounded_provisions = retriever.search(
        query=rag_query,
        dispute_type=docket["dispute_type"],
        top_k=5,
    )
    ref_range = calculate_reference_range(docket["dispute_type"], docket["claim_amount"])
    ai_scores = compute_ai_case_scores(docket, grounded_provisions, uploaded_file_sha256=dossier_sha)
    legal_reasoning = build_docket_legal_reasoning(docket, grounded_provisions, ai_scores, ref_range)
    clf_cat = DISPUTE_TO_CATEGORY.get(
        docket["dispute_type"],
        docket.get("ai_classification", {}).get("predicted_category", "refund"),
    )
    nash_proposals = compute_nash_proposal_options(
        claim_amount=docket["claim_amount"],
        currency=case.currency or "INR",
        legal_category=clf_cat,
        evidence_score=round(ai_scores["overall_evidence_score"] / 100.0, 3),
    )

    return {
        "case_id": case.id,
        "case_number": case.case_number,
        "dossier_file": dossier_pdf.name,
        "docket": docket,
        "grounded_provisions": grounded_provisions,
        "reference_range": ref_range,
        "ai_scores": ai_scores,
        "legal_reasoning": legal_reasoning,
        "nash_proposals": nash_proposals,
        "analysis_ms": round((time.perf_counter() - t0) * 1000.0, 2),
    }


