import hashlib
import json
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Tuple

def canonical_json(data: Any) -> str:
    """Produces deterministic canonical JSON string for cryptographic hashing."""
    return json.dumps(data, sort_keys=True, separators=(',', ':'), ensure_ascii=False)

def hash_payload(payload_data: Any) -> str:
    """Computes SHA-256 hash of payload."""
    serialized = canonical_json(payload_data)
    return hashlib.sha256(serialized.encode('utf-8')).hexdigest()

def compute_block_hash(
    block_index: int,
    timestamp: str,
    actor_id: str,
    actor_role: str,
    action: str,
    payload_hash: str,
    previous_hash: str
) -> str:
    """Computes cryptographic block hash using index, timestamp, actor, action, and hashes."""
    header = f"{block_index}|{timestamp}|{actor_id}|{actor_role}|{action}|{payload_hash}|{previous_hash}"
    return hashlib.sha256(header.encode('utf-8')).hexdigest()

def verify_audit_chain(blocks: List[Any]) -> Dict[str, Any]:
    """
    Recomputes the entire audit hash chain and detects if any block was altered,
    re-ordered, or tampered with.
    """
    if not blocks:
        return {
            "valid": True,
            "block_count": 0,
            "broken_index": None,
            "reason": "Chain is empty (valid)",
            "verified_at": datetime.now(timezone.utc).isoformat()
        }

    prev_hash = "0" * 64

    for i, block in enumerate(blocks):
        # 1. Check index sequence
        if block.block_index != i:
            return {
                "valid": False,
                "block_count": len(blocks),
                "broken_index": i,
                "reason": f"Block index mismatch: expected {i}, got {block.block_index}",
                "verified_at": datetime.now(timezone.utc).isoformat()
            }

        # 2. Check previous hash linkage
        if block.previous_hash != prev_hash:
            return {
                "valid": False,
                "block_count": len(blocks),
                "broken_index": i,
                "reason": f"Previous hash pointer broken at block {i}: expected '{prev_hash[:16]}...', got '{block.previous_hash[:16]}...'",
                "verified_at": datetime.now(timezone.utc).isoformat()
            }

        # 3. Check payload hash
        recomputed_payload_hash = hash_payload(block.payload_data)
        if recomputed_payload_hash != block.payload_hash:
            return {
                "valid": False,
                "block_count": len(blocks),
                "broken_index": i,
                "reason": f"Payload hash mismatch at block {i}: block data was altered after recording",
                "verified_at": datetime.now(timezone.utc).isoformat()
            }

        # 4. Check block hash
        recomputed_block_hash = compute_block_hash(
            block_index=block.block_index,
            timestamp=block.timestamp,
            actor_id=block.actor_id,
            actor_role=block.actor_role,
            action=block.action,
            payload_hash=block.payload_hash,
            previous_hash=block.previous_hash
        )
        if recomputed_block_hash != block.block_hash:
            return {
                "valid": False,
                "block_count": len(blocks),
                "broken_index": i,
                "reason": f"Block hash header mismatch at block {i}: hash seal was tampered with",
                "verified_at": datetime.now(timezone.utc).isoformat()
            }

        prev_hash = block.block_hash

    return {
        "valid": True,
        "block_count": len(blocks),
        "broken_index": None,
        "reason": "All cryptographic block hashes and payload signatures verified successfully",
        "verified_at": datetime.now(timezone.utc).isoformat(),
        "latest_block_hash": prev_hash
    }
