import os
import hashlib
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.models.entities import Case, Evidence, User, SettlementProposal
from app.schemas.dtos import EvidenceOut
from app.routers.auth import get_current_user
from app.services.audit_service import append_audit_block
from app.services.connection_manager import ws_manager
from app.services.case_file_service import ensure_exhibit_file_on_disk

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[4]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from services.ai.negotiation.evidence_scorer import calculate_evidence_score
from services.ai.negotiation.engine import compute_nash_proposal_options

router = APIRouter(prefix="/cases/{case_id}/evidence", tags=["Evidence Management"])

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".txt", ".docx", ".csv"}
MAX_FILE_SIZE = 15 * 1024 * 1024  # 15 MB

@router.post("/upload", response_model=EvidenceOut, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    case_id: str,
    file: UploadFile = File(...),
    category: str = Form(default="receipt"),  # invoice, receipt, chat_log, photo, tracking_doc
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    file_bytes = await file.read()
    file_size = len(file_bytes)
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds maximum 15MB limit")

    # Compute cryptographic SHA-256 hash of the evidence
    sha256 = hashlib.sha256(file_bytes).hexdigest()

    # Save to disk
    storage_base = Path(settings.STORAGE_DIR) / case_id
    storage_base.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{sha256[:12]}_{Path(file.filename).name}"
    save_path = storage_base / safe_filename
    with open(save_path, "wb") as f:
        f.write(file_bytes)

    # Determine initial weight
    weights = {"invoice": 0.30, "receipt": 0.25, "tracking_doc": 0.35, "diagnostic_report": 0.40, "photo": 0.20}
    weight = weights.get(category, 0.20)

    # Assign exhibit number: C-1, C-2 for complainant; R-1, R-2 for respondent
    is_public_or_eval = (case.case_number and case.case_number.startswith("PUB-")) or getattr(case, "is_pilot", False) is True
    is_complainant = (current_user.id == case.initiator_id) or (is_public_or_eval and current_user.role == "consumer")
    prefix = "C" if is_complainant else "R"
    existing_count = db.query(Evidence).filter(
        Evidence.case_id == case_id,
        Evidence.exhibit_number.like(f"{prefix}-%")
    ).count()
    exhibit_number = f"{prefix}-{existing_count + 1}"

    evidence_item = Evidence(
        case_id=case_id,
        uploaded_by=current_user.id,
        exhibit_number=exhibit_number,
        file_name=file.filename,
        file_type=file.content_type or "application/octet-stream",
        file_size=file_size,
        sha256_hash=sha256,
        storage_path=str(save_path),
        category=category,
        evidence_weight=weight
    )
    db.add(evidence_item)
    db.commit()
    db.refresh(evidence_item)

    # Cryptographic Audit Block
    append_audit_block(
        db=db,
        case_id=case_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="EVIDENCE_UPLOADED",
        payload_data={
            "evidence_id": evidence_item.id,
            "exhibit_number": exhibit_number,
            "file_name": file.filename,
            "category": category,
            "file_size_bytes": file_size,
            "sha256_hash": sha256
        }
    )

    # Re-evaluate evidence score and proposals
    all_ev = db.query(Evidence).filter(Evidence.case_id == case_id).all()
    ev_score_result = calculate_evidence_score(
        evidence_list=[{"category": e.category, "sha256_hash": e.sha256_hash} for e in all_ev]
    )

    new_proposals = compute_nash_proposal_options(
        claim_amount=case.claim_amount,
        currency=case.currency,
        legal_category=case.legal_category,
        evidence_score=ev_score_result["score"]
    )

    # Update proposals
    db.query(SettlementProposal).filter(
        SettlementProposal.case_id == case_id,
        SettlementProposal.status == "proposed"
    ).update({"status": "superseded"})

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
    db.commit()

    await ws_manager.broadcast_to_case(case_id, {
        "type": "EVIDENCE_ADDED",
        "file_name": file.filename,
        "sha256_hash": sha256,
        "new_evidence_score": ev_score_result["score_percentage"]
    })

    return EvidenceOut(
        id=evidence_item.id,
        case_id=evidence_item.case_id,
        uploaded_by=evidence_item.uploaded_by,
        uploader_name=current_user.full_name,
        file_name=evidence_item.file_name,
        file_type=evidence_item.file_type,
        file_size=evidence_item.file_size,
        sha256_hash=evidence_item.sha256_hash,
        category=evidence_item.category,
        evidence_weight=evidence_item.evidence_weight,
        created_at=evidence_item.created_at
    )

@router.get("", response_model=List[EvidenceOut])
def list_evidence(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    items = db.query(Evidence).filter(Evidence.case_id == case_id).order_by(Evidence.created_at.desc()).all()
    results = []
    for item in items:
        uploader = db.query(User).filter(User.id == item.uploaded_by).first()
        results.append(
            EvidenceOut(
                id=item.id,
                case_id=item.case_id,
                uploaded_by=item.uploaded_by,
                uploader_name=uploader.full_name if uploader else "Unknown",
                exhibit_number=item.exhibit_number,
                file_name=item.file_name,
                file_type=item.file_type,
                file_size=item.file_size,
                sha256_hash=item.sha256_hash,
                storage_path=item.storage_path or f"/evidence/{item.case_id}/{item.file_name}",
                category=item.category,
                evidence_weight=item.evidence_weight,
                created_at=item.created_at
            )
        )
    return results

@router.get("/download/{evidence_id}")
def download_evidence(
    case_id: str,
    evidence_id: str,
    inline: bool = False,
    db: Session = Depends(get_db)
):
    ev = db.query(Evidence).filter(Evidence.id == evidence_id, Evidence.case_id == case_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence record not found")
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")
    disk_path = ensure_exhibit_file_on_disk(db, case, ev)
    media_type = "application/pdf" if disk_path.suffix.lower() == ".pdf" else (ev.file_type or "application/octet-stream")
    disposition = "inline" if inline else "attachment"
    return FileResponse(
        str(disk_path),
        filename=disk_path.name,
        media_type=media_type,
        content_disposition_type=disposition,
    )
