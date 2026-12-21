import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.entities import OutboxMessage

def send_notification(
    db: Session,
    recipient: str,
    subject: str,
    body: str,
    channel: str = "email",
    case_id: str = None,
    metadata_json: dict = None,
) -> OutboxMessage:
    msg = OutboxMessage(
        id=str(uuid.uuid4()),
        case_id=case_id,
        recipient=recipient,
        channel=channel,
        subject=subject,
        body=body,
        metadata_json=metadata_json or {},
        created_at=datetime.now(timezone.utc),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg
