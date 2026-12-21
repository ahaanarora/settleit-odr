from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.models.entities import Case, SettlementProposal, Message, User, Offer
from app.schemas.dtos import MediatorOverrideRequest, ProposalOut, CaseOut, OfferOut
from app.routers.auth import get_current_user, require_role
from app.services.audit_service import append_audit_block
from app.services.notification_service import send_notification
from app.services.connection_manager import ws_manager

router = APIRouter(prefix="/mediator", tags=["Human Mediator Console"])

class SessionScheduleRequest(BaseModel):
    session_at: datetime
    session_link: Optional[str] = None
    meeting_link: Optional[str] = None
    instructions: Optional[str] = "Please join 5 minutes before scheduled start with relevant exhibits available."

    def get_link(self) -> str:
        return self.session_link or self.meeting_link or "https://meet.google.com/settleit-session"

class PrivateNotesRequest(BaseModel):
    notes: Optional[str] = None
    private_notes: Optional[str] = None

    def get_notes(self) -> str:
        if self.private_notes is not None:
            return self.private_notes
        return self.notes or ""

class MediatorProposalCreate(BaseModel):
    offer_type: str = Field(default="partial_refund")
    amount: float = Field(gt=0)
    terms: str = Field(min_length=5)
    reasoning: str = Field(min_length=5)

class AssignMediatorRequest(BaseModel):
    mediator_id: str

@router.get("/queue", response_model=List[CaseOut])
def get_mediator_queue(
    current_user: User = Depends(require_role(["mediator", "admin"])),
    db: Session = Depends(get_db)
):
    """Retrieves all cases flagged for human mediator intervention, mediation tier, or unassigned."""
    cases = db.query(Case).filter(
        (Case.requires_mediator_review == True) | 
        (Case.tier.in_(["mediation", "arbitration"])) |
        (Case.status.in_(["under_review", "in_mediation", "awaiting_response"]))
    ).order_by(Case.created_at.desc()).all()
    return cases

@router.post("/cases/{case_id}/assign")
def assign_mediator(
    case_id: str,
    req: AssignMediatorRequest,
    current_user: User = Depends(require_role(["admin", "mediator"])),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    mediator = db.query(User).filter(User.id == req.mediator_id, User.role.in_(["mediator", "admin"])).first()
    if not mediator:
        raise HTTPException(status_code=404, detail="Mediator not found or lacks mediator credentials")

    case.assigned_mediator_id = mediator.id
    case.tier = "mediation"
    case.status = "in_mediation"
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="MEDIATOR_ASSIGNED",
        payload_data={
            "assigned_mediator_id": mediator.id,
            "mediator_name": mediator.full_name,
            "assigned_by": current_user.full_name
        }
    )

    send_notification(
        db=db,
        recipient=case.initiator.email if case.initiator else "complainant@example.com",
        subject=f"Mediator Assigned: Case #{case.case_number}",
        body=f"Certified Mediator {mediator.full_name} ({mediator.organization or 'ODR Panel'}) has been assigned to supervise Case #{case.case_number}.",
        channel="email",
        case_id=case.id
    )

    return {"status": "success", "assigned_mediator": mediator.full_name, "tier": case.tier}

@router.post("/cases/{case_id}/session")
def schedule_mediation_session(
    case_id: str,
    req: SessionScheduleRequest,
    current_user: User = Depends(require_role(["mediator", "admin"])),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    actual_link = req.get_link()
    case.mediator_session_at = req.session_at
    case.mediator_session_link = actual_link
    case.tier = "mediation"
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    session_str = req.session_at.strftime('%d %b %Y, %I:%M %p UTC')

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role="mediator",
        action="MEDIATION_SESSION_SCHEDULED",
        payload_data={
            "session_at": req.session_at.isoformat(),
            "session_link": actual_link,
            "mediator_name": current_user.full_name
        }
    )

    # Post message in Case Room
    msg = Message(
        case_id=case.id,
        sender_id=current_user.id,
        sender_name=f"Mediator {current_user.full_name}",
        sender_role="mediator",
        content=(
            f"A joint virtual conciliation session has been scheduled for **{session_str}**.\n\n"
            f"**Meeting Link**: [{actual_link}]({actual_link})\n"
            f"**Instructions**: {req.instructions}"
        )
    )
    db.add(msg)
    db.commit()

    # Outbox notifications
    for email in [case.initiator.email if case.initiator else None, case.respondent_email]:
        if email:
            send_notification(
                db=db,
                recipient=email,
                subject=f"Mediation Session Notice: Case #{case.case_number}",
                body=(
                    f"A mediation session for Case #{case.case_number} is scheduled for {session_str}.\n"
                    f"Link: {actual_link}\n\n{req.instructions}"
                ),
                channel="email",
                case_id=case.id
            )

    return {"status": "scheduled", "session_at": req.session_at.isoformat(), "link": actual_link}

@router.get("/cases/{case_id}/private-notes")
def get_private_notes(
    case_id: str,
    current_user: User = Depends(require_role(["mediator", "admin"])),
    db: Session = Depends(get_db)
):
    """
    STRICTLY CONFIDENTIAL / MEDIATOR-ONLY.
    Complainants and Respondents are strictly forbidden by RBAC.
    """
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return {"case_id": case.id, "private_notes": case.mediator_private_notes or ""}

@router.patch("/cases/{case_id}/private-notes")
def update_private_notes(
    case_id: str,
    req: PrivateNotesRequest,
    current_user: User = Depends(require_role(["mediator", "admin"])),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    actual_notes = req.get_notes()
    case.mediator_private_notes = actual_notes
    case.updated_at = datetime.now(timezone.utc)
    db.commit()

    return {"status": "saved", "notes_length": len(actual_notes)}

@router.post("/cases/{case_id}/proposal")
def create_mediator_proposal(
    case_id: str,
    req: MediatorProposalCreate,
    current_user: User = Depends(require_role(["mediator", "admin"])),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    now = datetime.now(timezone.utc)
    
    # Create structured Offer
    offer = Offer(
        case_id=case.id,
        offered_by_id=current_user.id,
        offered_by_role="mediator",
        offer_type=req.offer_type,
        amount=req.amount,
        currency=case.currency,
        terms=req.terms,
        expiry_at=now + timedelta(days=5),
        status="pending"
    )
    db.add(offer)
    db.commit()
    db.refresh(offer)

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role="mediator",
        action="MEDIATOR_PROPOSAL_ISSUED",
        payload_data={
            "offer_id": offer.id,
            "offer_type": offer.offer_type,
            "amount": offer.amount,
            "terms": offer.terms,
            "mediator_name": current_user.full_name
        }
    )

    # Post message in thread
    msg = Message(
        case_id=case.id,
        sender_id=current_user.id,
        sender_name=f"Mediator {current_user.full_name}",
        sender_role="mediator",
        content=(
            f"**Official Mediator Proposal**: I propose a settlement of **{case.currency} {req.amount:,.2f}** "
            f"({req.offer_type.replace('_', ' ').title()}).\n\n"
            f"**Terms**: {req.terms}\n\n"
            f"**Mediator's Evaluation**: \"{req.reasoning}\"\n\n"
            f"*Both parties may accept or counter this proposal directly.*"
        )
    )
    db.add(msg)
    db.commit()

    return offer

@router.post("/override", response_model=ProposalOut, status_code=status.HTTP_201_CREATED)
async def submit_mediator_override(
    override_in: MediatorOverrideRequest,
    current_user: User = Depends(require_role(["mediator", "admin"])),
    db: Session = Depends(get_db)
):
    """
    Submits a human mediator override proposal with mandatory written justification.
    Human supervision is recorded into the cryptographic audit ledger.
    """
    case = db.query(Case).filter(Case.id == override_in.case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    if not override_in.justification or len(override_in.justification.strip()) < 10:
        raise HTTPException(
            status_code=400,
            detail="A substantive written justification (minimum 10 characters) is legally required for mediator overrides."
        )

    case.mediator_override_justification = override_in.justification
    case.requires_mediator_review = False
    case.status = "negotiating"

    new_proposal = SettlementProposal(
        case_id=case.id,
        proposal_type="custom_settlement",
        title=override_in.title or f"Mediator Supervised Accord: {current_user.full_name}",
        amount=override_in.amount,
        currency="INR",
        terms=override_in.terms,
        initiator_utility=0.85,
        respondent_utility=0.85,
        fairness_score=90.0,
        reasoning_steps=[
            f"Supervised resolution formulated by Certified Human Mediator {current_user.full_name}.",
            f"Mandatory Justification: {override_in.justification}",
            "Calibrated pursuant to the Mediation Act 2023 principles of equitable compromise."
        ],
        legal_basis="Mediator Supervised Compromise",
        is_human_override=True,
        override_mediator_id=current_user.id,
        override_justification=override_in.justification,
        status="proposed"
    )
    db.add(new_proposal)
    db.commit()
    db.refresh(new_proposal)

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="MEDIATOR_AI_OVERRIDE",
        payload_data={
            "proposal_id": new_proposal.id,
            "mediator_name": current_user.full_name,
            "amount": new_proposal.amount,
            "justification": override_in.justification
        }
    )

    msg = Message(
        case_id=case.id,
        sender_id=current_user.id,
        sender_name=f"Mediator {current_user.full_name}",
        sender_role="mediator",
        content=(
            f"**Supervised Mediator Determination**: Certified Mediator {current_user.full_name} has reviewed this dispute "
            f"and formulated an official proposal: **{new_proposal.title}** ({new_proposal.currency} {new_proposal.amount:,.2f}).\n\n"
            f"**Mandatory Written Justification**: \"{override_in.justification}\""
        )
    )
    db.add(msg)
    db.commit()

    return new_proposal
