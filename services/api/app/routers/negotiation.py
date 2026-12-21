import json
import uuid
import hashlib
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session

from app.core.database import get_db, SessionLocal
from app.models.entities import Case, Message, SettlementProposal, User, Offer, SettlementAgreement, Obligation, Evidence
from app.schemas.dtos import (
    MessageCreate, MessageOut, OfferActionRequest, ProposalOut, StructuredOfferCreate, OfferOut, CounterOfferCreate
)
from app.routers.auth import get_current_user
from app.services.audit_service import append_audit_block
from app.services.notification_service import send_notification
from app.services.connection_manager import ws_manager

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

router = APIRouter(tags=["Negotiation & Structured Offers"])

@router.get("/cases/{case_id}/messages", response_model=List[MessageOut])
def get_messages(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    messages = db.query(Message).filter(Message.case_id == case_id).order_by(Message.created_at.asc()).all()
    return messages

@router.post("/cases/{case_id}/messages", response_model=MessageOut, status_code=status.HTTP_201_CREATED)
async def post_message(
    case_id: str,
    msg_in: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    new_msg = Message(
        case_id=case_id,
        sender_id=current_user.id,
        sender_name=current_user.full_name,
        sender_role=current_user.role,
        content=msg_in.content,
        proposal_ref_id=msg_in.proposal_ref_id
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)

    # Broadcast via WebSocket
    await ws_manager.broadcast_to_case(case_id, {
        "type": "NEW_MESSAGE",
        "message": {
            "id": new_msg.id,
            "case_id": new_msg.case_id,
            "sender_id": new_msg.sender_id,
            "sender_name": new_msg.sender_name,
            "sender_role": new_msg.sender_role,
            "content": new_msg.content,
            "created_at": new_msg.created_at.isoformat()
        }
    })

    return new_msg

# --- STRUCTURED OFFERS LADDER ---
@router.get("/cases/{case_id}/offers", response_model=List[OfferOut])
def get_case_offers(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    offers = db.query(Offer).filter(Offer.case_id == case_id).order_by(Offer.created_at.asc()).all()
    return offers

@router.post("/cases/{case_id}/offers", response_model=OfferOut, status_code=status.HTTP_201_CREATED)
async def create_structured_offer(
    case_id: str,
    offer_in: StructuredOfferCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    now = datetime.now(timezone.utc)
    expiry = now + timedelta(days=offer_in.expiry_days)

    # Determine party role
    is_public_or_eval = (case.case_number and case.case_number.startswith("PUB-")) or getattr(case, "is_pilot", False) is True
    if current_user.id == case.initiator_id or (is_public_or_eval and current_user.role == "consumer"):
        role = "complainant"
    elif current_user.id == case.respondent_id or current_user.email == case.respondent_email or (is_public_or_eval and current_user.role == "business"):
        role = "respondent"
    elif current_user.role in ["mediator", "admin"]:
        role = "mediator"
    else:
        role = "party"

    # If this is a counter to another offer, update parent offer status
    if offer_in.counter_to_offer_id:
        parent = db.query(Offer).filter(Offer.id == offer_in.counter_to_offer_id, Offer.case_id == case_id).first()
        if parent and parent.status == "pending":
            parent.status = "countered"

    new_offer = Offer(
        case_id=case.id,
        offered_by_id=current_user.id,
        offered_by_role=role,
        offer_type=offer_in.offer_type,
        amount=offer_in.amount,
        currency=offer_in.currency,
        instalments=offer_in.instalments,
        terms=offer_in.terms,
        expiry_at=expiry,
        status="pending",
        counter_to_offer_id=offer_in.counter_to_offer_id,
        created_at=now
    )
    db.add(new_offer)
    case.status = "negotiating"
    case.updated_at = now
    db.commit()
    db.refresh(new_offer)

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=role,
        action="OFFER_PROPOSED" if not offer_in.counter_to_offer_id else "COUNTER_OFFER_PROPOSED",
        payload_data={
            "offer_id": new_offer.id,
            "offer_type": new_offer.offer_type,
            "amount": new_offer.amount,
            "currency": new_offer.currency,
            "terms": new_offer.terms,
            "offered_by": current_user.full_name,
            "expiry_at": expiry.isoformat()
        }
    )

    # Notify counter-party in Outbox
    counter_email = (
        case.respondent_email if role == "complainant" else (case.initiator.email if case.initiator else None)
    )
    if counter_email:
        send_notification(
            db=db,
            recipient=counter_email,
            subject=f"New Settlement Offer: Case #{case.case_number}",
            body=(
                f"{current_user.full_name} has proposed an offer in Case #{case.case_number}:\n\n"
                f"Remedy: {new_offer.offer_type.replace('_', ' ').title()}\n"
                f"Amount: {new_offer.currency} {new_offer.amount:,.2f}\n"
                f"Terms: {new_offer.terms}\n\n"
                f"Response due by {expiry.strftime('%d %b %Y')}. Review in Case Room."
            ),
            channel="email",
            case_id=case.id,
            metadata_json={"offer_id": new_offer.id, "action": "respond_offer"}
        )

    return new_offer

@router.post("/cases/{case_id}/offers/{offer_id}/accept")
async def accept_offer(
    case_id: str,
    offer_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    offer = db.query(Offer).filter(Offer.id == offer_id, Offer.case_id == case_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    now = datetime.now(timezone.utc)
    offer.status = "accepted"
    case.status = "settled"
    case.accepted_offer_id = offer.id
    case.resolution_amount = offer.amount or case.claim_amount
    case.updated_at = now

    # Mark other pending offers superseded
    db.query(Offer).filter(Offer.case_id == case_id, Offer.id != offer.id, Offer.status == "pending").update({"status": "superseded"})
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="OFFER_ACCEPTED",
        payload_data={
            "offer_id": offer.id,
            "offer_type": offer.offer_type,
            "amount": offer.amount,
            "accepted_by": current_user.full_name
        }
    )

    # Automatically initialize or update draft Settlement Agreement
    agreement = db.query(SettlementAgreement).filter(SettlementAgreement.case_id == case_id).first()
    ver_code = f"SET-VERIFY-{uuid.uuid4().hex[:10].upper()}"
    audit_hash = case.audit_blocks[-1].block_hash if case.audit_blocks else hashlib.sha256(case.id.encode()).hexdigest()

    clauses = [
        f"1. PARTIES: Complainant ({case.initiator.full_name if case.initiator else 'Claimant'}) and Respondent ({case.respondent_name}).",
        f"2. ACCEPTED REMEDY: The parties accept {offer.offer_type.replace('_', ' ')} with consideration of {case.currency} {(offer.amount or 0):,.2f}.",
        f"3. PERFORMANCE TERMS: {offer.terms}",
        "4. FINALITY & WAIVER: Bilateral full and final release of all claims arising out of this matter upon completion of obligations.",
        "5. ENFORCEABILITY: Executed pursuant to Section 27 of the Mediation Act 2023, carrying the legal effect of a decree of court."
    ]

    if not agreement:
        agreement = SettlementAgreement(
            case_id=case.id,
            agreement_number=f"AGR-{case.case_number}",
            accepted_offer_id=offer.id,
            terms_summary=offer.terms,
            clauses=clauses,
            verification_code=ver_code,
            audit_leaf_hash=audit_hash,
            status="pending_signatures",
            created_at=now
        )
        db.add(agreement)
    else:
        agreement.accepted_offer_id = offer.id
        agreement.terms_summary = offer.terms
        agreement.clauses = clauses
        agreement.status = "pending_signatures"

    case.settlement_agreement_id = agreement.id
    case.verification_code = agreement.verification_code
    db.commit()

    # Outbox notices to both parties
    send_notification(
        db=db,
        recipient=case.initiator.email if case.initiator else "complainant@example.com",
        subject=f"Terms Accepted: Settlement Agreement Ready in #{case.case_number}",
        body=(
            f"Offer #{offer.id[:8]} accepted! The formal Settlement Agreement #{agreement.agreement_number} has been generated.\n\n"
            f"Both parties must now perform the two-party OTP digital e-signature step in the Case Room.\n"
            f"Mock OTP: 123456"
        ),
        channel="email",
        case_id=case.id,
        metadata_json={"agreement_number": agreement.agreement_number, "mock_otp": "123456"}
    )

    send_notification(
        db=db,
        recipient=case.respondent_email or "respondent@example.com",
        subject=f"Terms Accepted: Settlement Agreement Ready in #{case.case_number}",
        body=(
            f"Settlement terms have been accepted for #{case.case_number}.\n\n"
            f"Please review and e-sign Settlement Agreement #{agreement.agreement_number} via OTP: 123456."
        ),
        channel="email",
        case_id=case.id,
        metadata_json={"agreement_number": agreement.agreement_number, "mock_otp": "123456"}
    )

    return {"status": "accepted", "offer_id": offer.id, "case_status": case.status, "agreement_number": agreement.agreement_number}

@router.post("/cases/{case_id}/offers/{offer_id}/withdraw")
def withdraw_offer(
    case_id: str,
    offer_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    offer = db.query(Offer).filter(Offer.id == offer_id, Offer.case_id == case_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")

    offer.status = "withdrawn"
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="OFFER_WITHDRAWN",
        payload_data={
            "offer_id": offer.id,
            "withdrawn_by": current_user.full_name
        }
    )

    return {"status": "withdrawn", "offer_id": offer.id}

@router.get("/cases/{case_id}/reference-range")
def get_case_reference_range(
    case_id: str,
    db: Session = Depends(get_db)
):
    """
    Computes an explainable, transparent settlement reference range grounded in
    services/ai/negotiation/rules.json, dispute type, claim amount, and evidence weight.
    """
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    rules_path = Path(__file__).resolve().parents[3] / "services" / "ai" / "negotiation" / "rules.json"
    rules_data = {}
    if rules_path.exists():
        with open(rules_path, "r", encoding="utf-8") as f:
            rules_data = json.load(f).get("rules", {})

    cat_key = "refund"
    dtype = (case.dispute_type or case.legal_category or "refund_refusal").lower()
    if "defect" in dtype:
        cat_key = "defective_product"
    elif "delivery" in dtype:
        cat_key = "non_delivery"
    elif "service" in dtype:
        cat_key = "service_quality"
    elif "invoice" in dtype or "b2b" in dtype:
        cat_key = "b2b_invoice"

    rule = rules_data.get(cat_key, {})
    claim = case.claim_amount or 15000.0

    # Evidence score check
    evidence_count = db.query(Evidence).filter(Evidence.case_id == case.id).count()
    evidence_factor = min(1.0, 0.6 + (evidence_count * 0.1))

    dist = rule.get("default_settlement_distribution", {"option_a_ratio": 1.0, "option_b_ratio": 0.75, "option_c_ratio": 0.85})
    min_ratio = min(dist.values())
    max_ratio = max(dist.values())

    min_range = round(claim * min_ratio * evidence_factor, 2)
    max_range = round(claim * max_ratio, 2)
    mid_range = round((min_range + max_range) / 2, 2)

    return {
        "case_id": case.id,
        "dispute_type": case.dispute_type,
        "claim_amount": claim,
        "currency": case.currency,
        "min_amount": min_range,
        "recommended_amount": mid_range,
        "max_amount": max_range,
        "rationale": rule.get("core_tenet", "Parties are entitled to proportionate restitution based on substantiated performance shortfall."),
        "statutory_basis": rule.get("principle_name", "Consumer Protection Act 2019 · Statutory Restitution"),
        "evidence_weight": evidence_factor,
        "reference_range": {
            "min_amount": min_range,
            "recommended_amount": mid_range,
            "max_amount": max_range,
            "typical_remedy": "Monetary Restitution / Full Replacement" if min_ratio >= 0.8 else "Partial Compromise / Repair Concession"
        },
        "principle_name": rule.get("principle_name", "Statutory Restitution & Commercial Equity"),
        "core_tenet": rule.get("core_tenet", "Parties are entitled to proportionate restitution based on substantiated performance shortfall."),
        "guideline": rule.get("standard_guideline", "Settlement ranges calibrated under the Consumer Protection Act 2019 and Mediation Act 2023."),
        "evidence_factor_applied": evidence_factor,
        "disclaimer": "Decision support, not legal advice. Parties and mediators maintain complete discretion to negotiate outside this reference range."
    }

@router.websocket("/ws/{case_id}")
async def case_room_websocket(websocket: WebSocket, case_id: str):
    await ws_manager.connect(websocket, case_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo or process incoming chat ping
            await ws_manager.broadcast_to_case(case_id, {
                "type": "USER_TYPING",
                "case_id": case_id,
                "data": data
            })
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, case_id)
