from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import Case, AuditBlock
from app.schemas.dtos import AuditBlockOut, AuditVerifyResponse
from app.core.ledger import verify_audit_chain

router = APIRouter(prefix="/cases/{case_id}/audit", tags=["Cryptographic Audit Ledger"])

@router.get("", response_model=List[AuditBlockOut])
def get_case_audit_trail(case_id: str, db: Session = Depends(get_db)):
    """Retrieves full immutable hash-linked audit block history for the specified dispute."""
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")
    
    blocks = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case_id)
        .order_by(AuditBlock.block_index.asc())
        .all()
    )
    return blocks

@router.post("/verify", response_model=AuditVerifyResponse)
def verify_case_audit_integrity(case_id: str, db: Session = Depends(get_db)):
    """
    Cryptographic verification endpoint.
    Recalculates SHA-256 payload hashes and block header hashes from Genesis to Leaf.
    Detects any database tampering, broken previous_hash links, or data alterations.
    """
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    blocks = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case_id)
        .order_by(AuditBlock.block_index.asc())
        .all()
    )

    verification_result = verify_audit_chain(blocks)
    verification_result["total_blocks"] = verification_result.get("block_count", len(blocks))
    verification_result["verification_timestamp"] = verification_result.get("verified_at", "")
    return AuditVerifyResponse(**verification_result)
