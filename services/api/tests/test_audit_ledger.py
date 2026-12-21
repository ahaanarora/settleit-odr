import pytest
from app.core.database import SessionLocal
from app.models.entities import AuditBlock, Case
from app.core.ledger import verify_audit_chain, hash_payload, compute_block_hash
from app.services.audit_service import append_audit_block

def test_legitimate_audit_chain_verification():
    """Proves that an untouched dispute case audit chain verifies with 100% cryptographic integrity."""
    db = SessionLocal()
    case = db.query(Case).first()
    assert case is not None

    blocks = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case.id)
        .order_by(AuditBlock.block_index.asc())
        .all()
    )
    assert len(blocks) >= 2

    result = verify_audit_chain(blocks)
    assert result["valid"] is True
    assert result["broken_index"] is None
    assert "verified successfully" in result["reason"].lower()
    db.close()

def test_tamper_detection_on_payload_alteration():
    """
    TAMPER TEST: Modifies the payload data inside an audit block (e.g. fraudulent amount change)
    and verifies that the cryptographic verification engine immediately flags the tampered block!
    """
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == "case-01").first()
    assert case is not None

    blocks = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case.id)
        .order_by(AuditBlock.block_index.asc())
        .all()
    )
    assert len(blocks) >= 2

    # Verify clean first
    clean_result = verify_audit_chain(blocks)
    assert clean_result["valid"] is True

    # Tamper with Block 0 payload: change claim_amount from 18450 to 999999
    original_payload = dict(blocks[0].payload_data)
    blocks[0].payload_data = {"fraudulent_override": True, "claim_amount": 999999.0}

    # Verify tampered chain
    tampered_result = verify_audit_chain(blocks)
    assert tampered_result["valid"] is False
    assert tampered_result["broken_index"] == 0
    assert "Payload hash mismatch" in tampered_result["reason"]

    # Restore in memory
    blocks[0].payload_data = original_payload
    db.close()

def test_tamper_detection_on_intermediate_hash_link():
    """
    TAMPER TEST: Modifies previous_hash pointer in an intermediate block
    and proves that the cryptographic chain break is caught.
    """
    db = SessionLocal()
    case = db.query(Case).filter(Case.id == "case-02").first()
    assert case is not None

    blocks = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case.id)
        .order_by(AuditBlock.block_index.asc())
        .all()
    )
    assert len(blocks) >= 3

    # Tamper with previous_hash pointer of Block 2
    original_prev_hash = blocks[2].previous_hash
    blocks[2].previous_hash = "f" * 64

    tampered_result = verify_audit_chain(blocks)
    assert tampered_result["valid"] is False
    assert tampered_result["broken_index"] == 2
    assert "Previous hash pointer broken" in tampered_result["reason"]

    # Restore in memory
    blocks[2].previous_hash = original_prev_hash
    db.close()
