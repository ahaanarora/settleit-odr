from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import OutboxMessage
from app.schemas.dtos import OutboxOut

router = APIRouter(prefix="/outbox", tags=["Developer Notification Outbox"])

@router.get("", response_model=List[OutboxOut])
def get_outbox_messages(
    case_id: Optional[str] = None,
    recipient: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns simulated SMS and email dispatches in reverse-chronological order.
    Enables developer and testing inspection of invite links, mock OTPs, and alerts.
    """
    query = db.query(OutboxMessage)
    if case_id:
        query = query.filter(OutboxMessage.case_id == case_id)
    if recipient:
        query = query.filter(OutboxMessage.recipient.ilike(f"%{recipient}%"))
    
    messages = query.order_by(OutboxMessage.created_at.desc()).all()
    return messages

@router.delete("/clear")
def clear_outbox(db: Session = Depends(get_db)):
    """Clears dev outbox messages."""
    db.query(OutboxMessage).delete()
    db.commit()
    return {"status": "cleared"}
