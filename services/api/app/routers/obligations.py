from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import Case, User, Obligation, SettlementAgreement
from app.schemas.dtos import (
    ObligationOut, ObligationMarkDoneRequest, ObligationConfirmRequest
)
from app.routers.auth import get_current_user
from app.services.audit_service import append_audit_block
from app.services.notification_service import send_notification

router = APIRouter(prefix="/cases/{case_id}/obligations", tags=["Trackable Settlement Obligations"])

@router.get("", response_model=List[ObligationOut])
def get_case_obligations(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    obligations = (
        db.query(Obligation)
        .filter(Obligation.case_id == case_id)
        .order_by(Obligation.due_date.asc())
        .all()
    )
    return obligations

@router.post("/{obl_id}/mark-done", response_model=ObligationOut)
def mark_obligation_done(
    case_id: str,
    obl_id: str,
    req: ObligationMarkDoneRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    obl = db.query(Obligation).filter(Obligation.id == obl_id, Obligation.case_id == case_id).first()
    if not obl:
        raise HTTPException(status_code=404, detail="Obligation not found")

    now = datetime.now(timezone.utc)
    obl.status = "marked_done"
    obl.marked_done_at = now
    obl.proof_reference = req.proof_reference or "Self-attested completion"
    db.commit()
    db.refresh(obl)

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="OBLIGATION_MARKED_DONE",
        payload_data={
            "obligation_id": obl.id,
            "description": obl.description,
            "proof_reference": obl.proof_reference,
            "marked_done_at": now.isoformat()
        }
    )

    # Notify counter-party in Outbox
    counter_email = (
        case.initiator.email if obl.obligated_party_role == "respondent" else case.respondent_email
    )
    send_notification(
        db=db,
        recipient=counter_email or "party@example.com",
        subject=f"Obligation Marked Done: Case #{case.case_number}",
        body=(
            f"The {obl.obligated_party_role} has marked the following obligation as completed:\n"
            f"'{obl.description}'\n"
            f"Proof Reference: {obl.proof_reference}\n\n"
            f"Please verify fulfillment in your Case Room."
        ),
        channel="email",
        case_id=case.id,
        metadata_json={"obligation_id": obl.id, "action": "confirm_obligation"}
    )

    return obl

@router.post("/{obl_id}/confirm", response_model=ObligationOut)
def confirm_obligation(
    case_id: str,
    obl_id: str,
    req: ObligationConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    obl = db.query(Obligation).filter(Obligation.id == obl_id, Obligation.case_id == case_id).first()
    if not obl:
        raise HTTPException(status_code=404, detail="Obligation not found")

    now = datetime.now(timezone.utc)

    if req.confirmed:
        obl.status = "confirmed"
        obl.confirmed_at = now
        db.commit()

        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=current_user.id,
            actor_role=current_user.role,
            action="OBLIGATION_CONFIRMED",
            payload_data={
                "obligation_id": obl.id,
                "confirmed_by": current_user.full_name,
                "confirmed_at": now.isoformat()
            }
        )

        # Check if ALL obligations for this case are confirmed
        all_obls = db.query(Obligation).filter(Obligation.case_id == case_id).all()
        if all(o.status == "confirmed" for o in all_obls):
            case.status = "closed"
            case.resolved_at = now
            db.commit()

            append_audit_block(
                db=db,
                case_id=case.id,
                actor_id="SYSTEM",
                actor_role="system",
                action="CASE_CLOSED_ALL_OBLIGATIONS_FULFILLED",
                payload_data={
                    "case_number": case.case_number,
                    "total_obligations": len(all_obls),
                    "closed_at": now.isoformat()
                }
            )

            send_notification(
                db=db,
                recipient=case.initiator.email if case.initiator else "complainant@example.com",
                subject=f"Case Closed: Settlement Fulfilled in #{case.case_number}",
                body=f"All settlement obligations have been verified and confirmed. Case #{case.case_number} is officially closed and archived in the immutable ledger.",
                channel="email",
                case_id=case.id
            )
    else:
        obl.status = "overdue"
        db.commit()

        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id=current_user.id,
            actor_role=current_user.role,
            action="OBLIGATION_DISPUTED",
            payload_data={
                "obligation_id": obl.id,
                "dispute_reason": req.dispute_reason,
                "timestamp": now.isoformat()
            }
        )

    db.refresh(obl)
    return obl

@router.post("/{obl_id}/escalate")
def escalate_obligation_breach(
    case_id: str,
    obl_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    obl = db.query(Obligation).filter(Obligation.id == obl_id, Obligation.case_id == case_id).first()
    if not obl:
        raise HTTPException(status_code=404, detail="Obligation not found")

    now = datetime.now(timezone.utc)
    obl.status = "overdue"
    case.status = "obligation_overdue"
    db.commit()

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="OBLIGATION_BREACH_NOTICE_ISSUED",
        payload_data={
            "obligation_id": obl.id,
            "due_date": obl.due_date.isoformat(),
            "escalated_at": now.isoformat()
        }
    )

    send_notification(
        db=db,
        recipient=case.respondent_email or "respondent@example.com",
        subject=f"FORMAL NOTICE OF DEFAULT: Overdue Obligation in #{case.case_number}",
        body=(
            f"URGENT: Settlement obligation '{obl.description}' due on {obl.due_date.strftime('%d %b %Y')} has defaulted.\n"
            f"Under Section 28 of the Mediation Act 2023, failure to cure within 3 business days empowers the claimant "
            f"to file for judicial enforcement and execution decree in the competent civil court."
        ),
        channel="email",
        case_id=case.id,
        metadata_json={"breach": True, "action": "cure_default"}
    )

    return {"status": "breach_notice_issued", "case_status": case.status}
