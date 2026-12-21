from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.entities import AuditBlock
from app.core.ledger import hash_payload, compute_block_hash

def append_audit_block(
    db: Session,
    case_id: str,
    actor_id: str,
    actor_role: str,
    action: str,
    payload_data: dict
) -> AuditBlock:
    """
    Appends a new immutable block to the dispute case's cryptographic audit chain.
    """
    # Find latest block for this case
    latest_block = (
        db.query(AuditBlock)
        .filter(AuditBlock.case_id == case_id)
        .order_by(AuditBlock.block_index.desc())
        .first()
    )

    if latest_block is None:
        block_index = 0
        previous_hash = "0" * 64
    else:
        block_index = latest_block.block_index + 1
        previous_hash = latest_block.block_hash

    timestamp = datetime.now(timezone.utc).isoformat()
    payload_hash = hash_payload(payload_data)
    
    block_hash = compute_block_hash(
        block_index=block_index,
        timestamp=timestamp,
        actor_id=str(actor_id),
        actor_role=actor_role,
        action=action,
        payload_hash=payload_hash,
        previous_hash=previous_hash
    )

    block = AuditBlock(
        case_id=case_id,
        block_index=block_index,
        timestamp=timestamp,
        actor_id=str(actor_id),
        actor_role=actor_role,
        action=action,
        payload_data=payload_data,
        payload_hash=payload_hash,
        previous_hash=previous_hash,
        block_hash=block_hash
    )

    db.add(block)
    db.commit()
    db.refresh(block)
    return block
