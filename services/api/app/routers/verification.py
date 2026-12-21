from typing import Optional, Dict, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.models.entities import Case, SettlementAgreement, AuditBlock, User
from app.core.ledger import verify_audit_chain

router = APIRouter(prefix="/verify", tags=["Public Verification Portal"])

class VerificationResultOut(BaseModel):
    status: str  # genuine, pending, unverified, not_found
    valid: bool
    verification_code: Optional[str] = None
    case_number: str
    case_title: Optional[str] = None
    dispute_type: Optional[str] = None
    complainant_initials: Optional[str] = None
    respondent_initials: Optional[str] = None
    settled_at: Optional[str] = None
    fully_signed: bool = False
    audit_leaf_hash: Optional[str] = None
    chain_valid: bool = False
    total_blocks: int = 0
    governing_law: str = "Mediation Act, 2023 (Section 27)"
    detail_message: str

def mask_to_initials(name: Optional[str]) -> str:
    if not name:
        return "N/A"
    parts = [p.strip() for p in name.split() if p.strip()]
    if not parts:
        return "N/A"
    return ". ".join([p[0].upper() for p in parts]) + "."

@router.get("/{query_id}", response_model=VerificationResultOut)
def verify_settlement_authenticity(
    query_id: str,
    db: Session = Depends(get_db)
):
    """
    Public statutory certificate verification endpoint.
    Accepts verification code, case number, or case ID.
    Validates cryptographic ledger continuity and returns masked parties' initials.
    Zero authentication required (open to courts, banks, arbitrators, and public).
    """
    clean_query = query_id.strip()

    # 1. Search by verification code
    agreement = db.query(SettlementAgreement).filter(
        SettlementAgreement.verification_code == clean_query
    ).first()

    case = None
    if agreement:
        case = db.query(Case).filter(Case.id == agreement.case_id).first()
    else:
        # Search by case_number or case_id
        case = db.query(Case).filter(
            (Case.case_number == clean_query) | (Case.id == clean_query)
        ).first()
        if case:
            agreement = db.query(SettlementAgreement).filter(
                SettlementAgreement.case_id == case.id
            ).first()

    if not case:
        raise HTTPException(
            status_code=404,
            detail=f"No dispute record found for identifier '{clean_query}'. Please verify the certificate code or docket number."
        )

    # 2. Check audit chain integrity
    blocks = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case.id)
        .order_by(AuditBlock.block_index.asc())
        .all()
    )
    chain_result = verify_audit_chain(blocks)
    chain_is_valid = chain_result.get("valid", False)

    # 3. Privacy-safe initials
    complainant_name = case.initiator.full_name if case.initiator else (case.initiator_name or "Complainant")
    c_initials = mask_to_initials(complainant_name)
    r_initials = mask_to_initials(case.respondent_name or "Respondent")

    # 4. If no agreement exists yet
    if not agreement:
        return VerificationResultOut(
            status="pending",
            valid=False,
            case_number=case.case_number,
            case_title=case.title,
            dispute_type=case.dispute_type or case.legal_category,
            complainant_initials=c_initials,
            respondent_initials=r_initials,
            total_blocks=len(blocks),
            chain_valid=chain_is_valid,
            detail_message="Dispute docket is currently under active conciliation. No final mediated settlement agreement has been executed yet."
        )

    is_fully_signed = agreement.status == "fully_signed" and bool(agreement.complainant_signed_at and agreement.respondent_signed_at)
    is_genuine = is_fully_signed and chain_is_valid

    status_str = "genuine" if is_genuine else ("tampered" if not chain_is_valid else "pending_signatures")
    message = (
        "Statutory mediated settlement agreement is verified authentic and cryptographically sealed under Section 27 of the Mediation Act, 2023."
        if is_genuine
        else "Agreement exists but has either pending digital signatures or compromised ledger integrity."
    )

    return VerificationResultOut(
        status=status_str,
        valid=is_genuine,
        verification_code=agreement.verification_code,
        case_number=case.case_number,
        case_title=case.title,
        dispute_type=case.dispute_type or case.legal_category,
        complainant_initials=c_initials,
        respondent_initials=r_initials,
        settled_at=agreement.created_at.isoformat() if agreement.created_at else None,
        fully_signed=is_fully_signed,
        audit_leaf_hash=agreement.audit_leaf_hash or (blocks[-1].block_hash if blocks else None),
        chain_valid=chain_is_valid,
        total_blocks=len(blocks),
        detail_message=message
    )
