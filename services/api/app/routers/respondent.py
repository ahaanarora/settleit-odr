import secrets
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.models.entities import Case, User, Evidence, Offer, Narrative
from app.core.security import create_access_token, create_refresh_token, hash_password
from app.services.audit_service import append_audit_block
from app.services.notification_service import send_notification
from app.schemas.dtos import RespondentResponseSubmit

router = APIRouter(prefix="/respondent", tags=["Respondent Invitation & Portal"])

class VerifyOtpRequest(BaseModel):
    otp: str = Field(min_length=4, max_length=10)

@router.get("/invite/{token}")
def get_invite_details(token: str, db: Session = Depends(get_db)):
    """
    Public lookup for respondent invitation token.
    Returns complaint summary, exhibits, and deadline without requiring auth.
    """
    case = db.query(Case).filter(Case.invite_token == token).first()
    if not case:
        raise HTTPException(status_code=404, detail="Invitation link is invalid or does not exist")

    now = datetime.now(timezone.utc)
    # Check expiry
    is_expired = False
    if case.invite_expires_at:
        expires_at = case.invite_expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if now > expires_at:
            is_expired = True

    # Retrieve initiator's uploaded evidence exhibits (C-1, C-2, etc.)
    exhibits = (
        db.query(Evidence)
        .filter(Evidence.case_id == case.id)
        .order_by(Evidence.created_at.asc())
        .all()
    )

    return {
        "case_id": case.id,
        "case_number": case.case_number,
        "title": case.title,
        "dispute_type": case.dispute_type,
        "legal_category": case.legal_category,
        "initiator_name": case.initiator.full_name if case.initiator else "Complainant",
        "respondent_name": case.respondent_name,
        "respondent_email": case.respondent_email,
        "claim_amount": case.claim_amount,
        "amount_paid": case.amount_paid,
        "currency": case.currency,
        "order_date": case.order_date,
        "what_was_promised": case.what_was_promised,
        "what_happened": case.what_happened,
        "desired_outcome": case.desired_outcome,
        "response_deadline": case.response_deadline.isoformat() if case.response_deadline else None,
        "is_expired": is_expired,
        "respondent_status": case.respondent_status,
        "status": case.status,
        "exhibits": [
            {
                "id": e.id,
                "exhibit_number": e.exhibit_number or f"C-{idx+1}",
                "file_name": e.file_name,
                "file_size": e.file_size,
                "category": e.category,
                "sha256_hash": e.sha256_hash,
            }
            for idx, e in enumerate(exhibits)
        ]
    }

@router.post("/invite/{token}/verify")
def verify_invite_otp(token: str, req: VerifyOtpRequest, db: Session = Depends(get_db)):
    """
    Verifies respondent via mock OTP (allows any 6-digit OTP e.g. 123456 or OTP from Outbox).
    Onboards or signs in the respondent and returns an access token.
    """
    case = db.query(Case).filter(Case.invite_token == token).first()
    if not case:
        raise HTTPException(status_code=404, detail="Invitation link is invalid")

    # In dev/mock mode, any valid 4-6 digit OTP or '123456' is accepted
    if not req.otp or len(req.otp) < 4:
        raise HTTPException(status_code=400, detail="Invalid verification code")

    # Find or create respondent user
    respondent_email = case.respondent_email or f"respondent_{case.case_number.lower()}@example.com"
    user = db.query(User).filter(User.email == respondent_email).first()
    if not user:
        user = User(
            email=respondent_email,
            hashed_password=hash_password("Password123!"),
            full_name=case.respondent_name or "Respondent Representative",
            role="business",
            organization=case.respondent_name,
            phone=case.respondent_phone,
            consent_data_processing=True,
            consent_ai_assistance=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    if not case.respondent_id:
        case.respondent_id = user.id

    if case.respondent_status == "pending_invite":
        case.respondent_status = "viewed"
        case.updated_at = datetime.now(timezone.utc)
        db.commit()

        # Audit Block
        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=user.id,
            actor_role="respondent",
            action="INVITATION_VIEWED",
            payload_data={
                "respondent_id": user.id,
                "respondent_email": user.email,
                "viewed_at": datetime.now(timezone.utc).isoformat()
            }
        )

    access_token = create_access_token(data={"sub": user.email, "role": user.role, "id": user.id})
    refresh_token = create_refresh_token(data={"sub": user.email})

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "organization": user.organization
        },
        "case_id": case.id
    }

@router.post("/invite/{token}/respond")
def submit_respondent_action(token: str, action_in: RespondentResponseSubmit, db: Session = Depends(get_db)):
    """
    Submits respondent action:
    1. accept_in_full: accepts the complainant claim directly.
    2. make_offer: makes a counter-settlement proposal.
    3. dispute: submits respondent's version of facts and evidence.
    4. decline: declines to participate with formal recorded notice.
    """
    case = db.query(Case).filter(Case.invite_token == token).first()
    if not case:
        raise HTTPException(status_code=404, detail="Invitation link is invalid")

    now = datetime.now(timezone.utc)
    actor_id = case.respondent_id or "RESPONDENT_EXTERNAL"

    if action_in.action == "accept_in_full":
        case.status = "negotiating"
        case.respondent_status = "responded"
        case.resolution_amount = case.claim_amount
        
        # Create accepted offer
        offer = Offer(
            case_id=case.id,
            offered_by_id=actor_id,
            offered_by_role="respondent",
            offer_type="full_refund",
            amount=case.claim_amount,
            currency=case.currency,
            terms=f"Full claim of {case.currency} {case.claim_amount:,.2f} accepted in full satisfaction.",
            expiry_at=now + timedelta(days=7),
            status="accepted"
        )
        db.add(offer)
        db.commit()
        db.refresh(offer)

        case.accepted_offer_id = offer.id
        case.status = "settled"
        db.commit()

        # Audit
        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=actor_id,
            actor_role="respondent",
            action="OFFER_ACCEPTED_IN_FULL",
            payload_data={
                "offer_id": offer.id,
                "amount": case.claim_amount,
                "currency": case.currency,
                "accepted_at": now.isoformat()
            }
        )

        # Notify complainant in outbox
        send_notification(
            db=db,
            recipient=case.initiator.email if case.initiator else "complainant@example.com",
            subject=f"Claim Accepted in Full: Case #{case.case_number}",
            body=f"The respondent {case.respondent_name} has accepted your dispute claim of {case.currency} {case.claim_amount:,.2f} in full. A binding settlement agreement is ready for e-signature.",
            channel="email",
            case_id=case.id,
            metadata_json={"action": "sign_agreement", "offer_id": offer.id}
        )

    elif action_in.action == "make_offer":
        case.status = "negotiating"
        case.respondent_status = "responded"
        
        offer = Offer(
            case_id=case.id,
            offered_by_id=actor_id,
            offered_by_role="respondent",
            offer_type=action_in.offer_type or "partial_refund",
            amount=action_in.offer_amount or (case.claim_amount * 0.75),
            currency=case.currency,
            terms=action_in.offer_terms or "Proposed settlement terms subject to mutual release.",
            expiry_at=now + timedelta(days=5),
            status="pending"
        )
        db.add(offer)
        db.commit()
        db.refresh(offer)

        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=actor_id,
            actor_role="respondent",
            action="OFFER_PROPOSED",
            payload_data={
                "offer_id": offer.id,
                "offer_type": offer.offer_type,
                "amount": offer.amount,
                "currency": offer.currency,
                "terms": offer.terms
            }
        )

        send_notification(
            db=db,
            recipient=case.initiator.email if case.initiator else "complainant@example.com",
            subject=f"Counter-Offer Received: Case #{case.case_number}",
            body=f"Respondent {case.respondent_name} made a settlement offer of {case.currency} {offer.amount:,.2f} ({offer.offer_type.replace('_', ' ')}). Review and respond in your case room.",
            channel="email",
            case_id=case.id,
            metadata_json={"offer_id": offer.id}
        )

    elif action_in.action == "dispute":
        case.status = "negotiating"
        case.respondent_status = "responded"
        case.what_happened_respondent = action_in.what_happened_respondent

        # Add narrative
        nar = Narrative(
            case_id=case.id,
            party_role="respondent",
            submitted_by=actor_id,
            narrative_text=action_in.what_happened_respondent or "Respondent submitted counter-statement.",
            stated_goal="Clarify factual discrepancies and seek reasonable resolution."
        )
        db.add(nar)
        db.commit()

        # Build initial disputed facts
        case.disputed_facts = [
            f"Complainant claims: {case.what_happened[:140]}...",
            f"Respondent states: {action_in.what_happened_respondent[:140]}..."
        ]
        db.commit()

        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=actor_id,
            actor_role="respondent",
            action="RESPONDENT_STATEMENT_SUBMITTED",
            payload_data={
                "statement_length": len(action_in.what_happened_respondent or ""),
                "timestamp": now.isoformat()
            }
        )

        send_notification(
            db=db,
            recipient=case.initiator.email if case.initiator else "complainant@example.com",
            subject=f"Defense Statement Submitted: Case #{case.case_number}",
            body=f"Respondent {case.respondent_name} submitted their factual account. An updated Case File has been assembled.",
            channel="email",
            case_id=case.id
        )

    elif action_in.action == "decline":
        case.status = "no_response"  # or declined
        case.respondent_status = "declined"
        case.updated_at = now
        db.commit()

        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=actor_id,
            actor_role="respondent",
            action="INVITATION_DECLINED",
            payload_data={
                "reason": action_in.decline_reason or "Declined to participate",
                "timestamp": now.isoformat()
            }
        )

        send_notification(
            db=db,
            recipient=case.initiator.email if case.initiator else "complainant@example.com",
            subject=f"Notice: Respondent Declined Participation in #{case.case_number}",
            body=f"Respondent {case.respondent_name} declined online mediation: '{action_in.decline_reason or 'No reason specified'}'. You may escalate to arbitration referral or consumer forum filing.",
            channel="email",
            case_id=case.id,
            metadata_json={"next_step": "arbitration_referral"}
        )

    return {"status": "success", "action": action_in.action, "case_status": case.status}

@router.post("/check-deadline/{case_id}")
def check_case_deadline(case_id: str, db: Session = Depends(get_db)):
    """
    Checks if 7-day respondent response deadline has lapsed.
    If lapsed with no response, updates state to 'no_response' and notifies complainant.
    """
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    now = datetime.now(timezone.utc)
    if case.respondent_status in ["pending_invite", "viewed"] and case.response_deadline:
        deadline = case.response_deadline
        if deadline.tzinfo is None:
            deadline = deadline.replace(tzinfo=timezone.utc)
        
        if now > deadline:
            case.status = "no_response"
            case.respondent_status = "no_response"
            case.updated_at = now
            db.commit()

            append_audit_block(
                db=db,
                case_id=case.id,
                actor_id="SYSTEM",
                actor_role="system",
                action="RESPONSE_DEADLINE_EXPIRED",
                payload_data={
                    "deadline": deadline.isoformat(),
                    "expired_at": now.isoformat()
                }
            )

            send_notification(
                db=db,
                recipient=case.initiator.email if case.initiator else "complainant@example.com",
                subject=f"Deadline Notice: No Response from #{case.respondent_name}",
                body=f"The 7-day response window for Case #{case.case_number} has elapsed without response. SettleIt has prepared an escalation bundle for consumer forum / arbitration referral.",
                channel="email",
                case_id=case.id,
                metadata_json={"next_step": "arbitration_referral"}
            )

            return {"expired": True, "status": "no_response"}

    return {"expired": False, "status": case.status}
