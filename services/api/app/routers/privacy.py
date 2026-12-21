from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import User, Case, Narrative, Evidence
from app.schemas.dtos import UserOut, ConsentUpdate, DataExportOut
from app.routers.auth import get_current_user

router = APIRouter(prefix="/privacy", tags=["Privacy & Data Protection"])

@router.get("/export", response_model=DataExportOut)
def export_user_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Exports complete personal data archive for current user in portable JSON format
    under GDPR Article 20 / Digital Personal Data Protection Act (DPDPA).
    """
    cases = db.query(Case).filter(Case.initiator_id == current_user.id).all()
    narratives = db.query(Narrative).filter(Narrative.submitted_by == current_user.id).all()
    evidence = db.query(Evidence).filter(Evidence.uploaded_by == current_user.id).all()

    cases_data = [
        {
            "id": c.id,
            "case_number": c.case_number,
            "title": c.title,
            "category": c.legal_category,
            "tier": c.tier,
            "status": c.status,
            "claim_amount": c.claim_amount,
            "currency": c.currency,
            "created_at": c.created_at.isoformat()
        }
        for c in cases
    ]

    narratives_data = [
        {
            "id": n.id,
            "case_id": n.case_id,
            "party_role": n.party_role,
            "narrative_text": n.narrative_text,
            "stated_goal": n.stated_goal,
            "extracted_entities": n.extracted_entities,
            "created_at": n.created_at.isoformat()
        }
        for n in narratives
    ]

    evidence_data = [
        {
            "id": e.id,
            "case_id": e.case_id,
            "file_name": e.file_name,
            "file_size": e.file_size,
            "sha256_hash": e.sha256_hash,
            "category": e.category,
            "created_at": e.created_at.isoformat()
        }
        for e in evidence
    ]

    return DataExportOut(
        user=UserOut.model_validate(current_user),
        cases_initiated=cases_data,
        narratives=narratives_data,
        evidence=evidence_data,
        exported_at=datetime.now(timezone.utc).isoformat(),
        format="GDPR-compliant Portable JSON"
    )

@router.patch("/consent", response_model=UserOut)
def update_consent(
    consent_in: ConsentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    current_user.consent_data_processing = consent_in.consent_data_processing
    current_user.consent_ai_assistance = consent_in.consent_ai_assistance
    db.commit()
    db.refresh(current_user)
    return current_user

@router.delete("/me", status_code=status.HTTP_200_OK)
def delete_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Executes Right to Erasure: Anonymizes user personal data while preserving
    mathematical continuity of cryptographic audit hash chain for legal integrity.
    """
    user_id = current_user.id
    current_user.full_name = f"Anonymized User {user_id[:8]}"
    current_user.email = f"erased_{user_id[:8]}@anonymized.settleit.local"
    current_user.phone = None
    current_user.organization = None
    current_user.hashed_password = "erased_account_revoked"
    current_user.consent_data_processing = False
    current_user.consent_ai_assistance = False
    db.commit()

    return {
        "status": "success",
        "message": "User account personally identifiable data permanently erased and anonymized."
    }
