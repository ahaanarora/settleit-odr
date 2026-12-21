import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Text, Float, Integer, Boolean, DateTime, JSON, ForeignKey
)
from sqlalchemy.orm import relationship
from app.core.database import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

def utc_now() -> datetime:
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="consumer")  # consumer, business, mediator, admin
    organization = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    consent_data_processing = Column(Boolean, default=True)
    consent_ai_assistance = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)

class Case(Base):
    __tablename__ = "cases"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_number = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    
    # 5 standard categories
    dispute_type = Column(String(100), default="refund_refusal")  # refund_refusal, non_delivery, defective_goods, poor_service, unpaid_b2b_invoice
    legal_category = Column(String(100), default="refund_refusal")
    
    # Lifecycle tiers: negotiation, mediation, arbitration
    tier = Column(String(50), default="negotiation")
    
    # Granular status machine:
    # draft, awaiting_response, no_response, negotiating, in_mediation, settled, obligation_overdue, closed, escalated
    status = Column(String(50), default="awaiting_response")
    
    # Parties
    initiator_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    respondent_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    respondent_name = Column(String(255), nullable=True)
    respondent_email = Column(String(255), nullable=True)
    respondent_phone = Column(String(50), nullable=True)
    
    # Guided Filing Fields
    order_date = Column(String(50), nullable=True)
    amount_paid = Column(Float, nullable=False, default=0.0)
    claim_amount = Column(Float, nullable=False, default=0.0)
    currency = Column(String(10), default="INR")
    what_was_promised = Column(Text, nullable=True)
    what_happened = Column(Text, nullable=True)
    what_was_tried = Column(Text, nullable=True)
    desired_outcome = Column(Text, nullable=True)
    minimum_acceptable_outcome = Column(Text, nullable=True)
    
    # Respondent Submission
    what_happened_respondent = Column(Text, nullable=True)
    respondent_status = Column(String(50), default="pending_invite")  # pending_invite, viewed, responded, no_response, declined
    
    # Invite & Deadlines
    invite_token = Column(String(100), unique=True, index=True, nullable=True)
    invite_expires_at = Column(DateTime, nullable=True)
    response_deadline = Column(DateTime, nullable=True)
    
    # Case File (Agreed vs Disputed Facts)
    agreed_facts = Column(JSON, default=list)  # list of strings
    disputed_facts = Column(JSON, default=list)  # list of strings
    
    # Mediation specifics
    assigned_mediator_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    mediator_session_at = Column(DateTime, nullable=True)
    mediator_session_link = Column(String(500), nullable=True)
    mediator_private_notes = Column(Text, nullable=True)  # STRICTLY MEDIATOR-ONLY
    mediator_override_justification = Column(Text, nullable=True)
    
    # Settlement & Verification
    resolution_amount = Column(Float, nullable=True)
    accepted_offer_id = Column(String(36), nullable=True)
    accepted_proposal_id = Column(String(36), nullable=True)
    requires_mediator_review = Column(Boolean, default=False)
    settlement_agreement_id = Column(String(36), nullable=True)
    verification_code = Column(String(64), unique=True, index=True, nullable=True)
    
    # Pilot Flag
    is_pilot = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
    resolved_at = Column(DateTime, nullable=True)

    initiator = relationship("User", foreign_keys=[initiator_id])
    respondent = relationship("User", foreign_keys=[respondent_id])
    assigned_mediator = relationship("User", foreign_keys=[assigned_mediator_id])
    narratives = relationship("Narrative", back_populates="case", cascade="all, delete-orphan")
    evidence = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    proposals = relationship("SettlementProposal", back_populates="case", cascade="all, delete-orphan")
    offers = relationship("Offer", back_populates="case", cascade="all, delete-orphan")
    messages = relationship("Message", back_populates="case", cascade="all, delete-orphan")
    audit_blocks = relationship("AuditBlock", back_populates="case", order_by="AuditBlock.block_index", cascade="all, delete-orphan")
    obligations = relationship("Obligation", back_populates="case", cascade="all, delete-orphan")

class Narrative(Base):
    __tablename__ = "narratives"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    party_role = Column(String(50), nullable=False)  # complainant, respondent
    submitted_by = Column(String(36), ForeignKey("users.id"), nullable=False)
    narrative_text = Column(Text, nullable=False)
    stated_goal = Column(String(255), nullable=True)
    minimum_acceptable = Column(Float, nullable=True)
    extracted_entities = Column(JSON, default=dict)
    predicted_category = Column(String(100), nullable=True)
    confidence_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=utc_now)

    case = relationship("Case", back_populates="narratives")
    submitter = relationship("User", foreign_keys=[submitted_by])

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    uploaded_by = Column(String(36), ForeignKey("users.id"), nullable=False)
    exhibit_number = Column(String(20), nullable=True)  # C-1, C-2, R-1, R-2
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    sha256_hash = Column(String(64), nullable=False, index=True)
    storage_path = Column(String(500), nullable=False)
    category = Column(String(50), default="receipt")  # invoice, receipt, chat_log, photo, dispatch_slip
    evidence_weight = Column(Float, default=0.5)
    created_at = Column(DateTime, default=utc_now)

    case = relationship("Case", back_populates="evidence")
    uploader = relationship("User", foreign_keys=[uploaded_by])

class SettlementProposal(Base):
    __tablename__ = "settlement_proposals"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    proposal_type = Column(String(50), nullable=False)
    title = Column(String(255), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="INR")
    terms = Column(Text, nullable=False)
    initiator_utility = Column(Float, default=0.5)
    respondent_utility = Column(Float, default=0.5)
    fairness_score = Column(Float, default=0.5)
    reasoning_steps = Column(JSON, default=list)
    legal_basis = Column(Text, nullable=True)
    is_human_override = Column(Boolean, default=False)
    override_mediator_id = Column(String(36), nullable=True)
    override_justification = Column(Text, nullable=True)
    status = Column(String(50), default="proposed")
    created_at = Column(DateTime, default=utc_now)

    case = relationship("Case", back_populates="proposals")

class Offer(Base):
    __tablename__ = "offers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    offered_by_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    offered_by_role = Column(String(50), nullable=False)  # complainant, respondent, mediator
    
    # Types: full_refund, partial_refund, replacement, repair, credit_note, payment_plan
    offer_type = Column(String(50), nullable=False)
    amount = Column(Float, nullable=True)
    currency = Column(String(10), default="INR")
    instalments = Column(JSON, nullable=True)  # list of {due_date, amount}
    terms = Column(Text, nullable=False)
    expiry_at = Column(DateTime, nullable=True)
    
    # Status: pending, accepted, countered, expired, withdrawn
    status = Column(String(50), default="pending")
    counter_to_offer_id = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    case = relationship("Case", back_populates="offers")
    offered_by = relationship("User", foreign_keys=[offered_by_id])

class SettlementAgreement(Base):
    __tablename__ = "settlement_agreements"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    agreement_number = Column(String(50), unique=True, index=True, nullable=False)
    accepted_offer_id = Column(String(36), ForeignKey("offers.id"), nullable=True)
    
    terms_summary = Column(Text, nullable=False)
    clauses = Column(JSON, default=list)  # list of legal clauses
    
    complainant_signed_at = Column(DateTime, nullable=True)
    complainant_signature_hash = Column(String(64), nullable=True)
    
    respondent_signed_at = Column(DateTime, nullable=True)
    respondent_signature_hash = Column(String(64), nullable=True)
    
    mediator_signed_at = Column(DateTime, nullable=True)
    
    verification_code = Column(String(64), unique=True, index=True, nullable=False)
    audit_leaf_hash = Column(String(64), nullable=False)
    status = Column(String(50), default="pending_signatures")  # pending_signatures, fully_signed, completed
    created_at = Column(DateTime, default=utc_now)

class Obligation(Base):
    __tablename__ = "obligations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    agreement_id = Column(String(36), ForeignKey("settlement_agreements.id"), nullable=True)
    
    obligated_party_role = Column(String(50), nullable=False)  # complainant, respondent
    description = Column(String(500), nullable=False)
    amount = Column(Float, nullable=True)
    due_date = Column(DateTime, nullable=False)
    
    # Status: pending, marked_done, confirmed, overdue
    status = Column(String(50), default="pending")
    marked_done_at = Column(DateTime, nullable=True)
    proof_reference = Column(String(255), nullable=True)
    confirmed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    case = relationship("Case", back_populates="obligations")

class Message(Base):
    __tablename__ = "messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False)
    sender_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    sender_name = Column(String(255), nullable=False)
    sender_role = Column(String(50), nullable=False)  # complainant, respondent, mediator, system
    content = Column(Text, nullable=False)
    proposal_ref_id = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    case = relationship("Case", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id])

class OutboxMessage(Base):
    __tablename__ = "outbox_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), nullable=True)
    recipient = Column(String(255), nullable=False)
    channel = Column(String(20), default="email")  # email, sms
    subject = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    metadata_json = Column(JSON, default=dict)  # token, otp, action url
    created_at = Column(DateTime, default=utc_now)

class AuditBlock(Base):
    __tablename__ = "audit_blocks"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    case_id = Column(String(36), ForeignKey("cases.id"), nullable=False, index=True)
    block_index = Column(Integer, nullable=False)
    timestamp = Column(String(50), nullable=False)
    actor_id = Column(String(50), nullable=False)
    actor_role = Column(String(50), nullable=False)
    action = Column(String(100), nullable=False)
    payload_data = Column(JSON, nullable=False)
    payload_hash = Column(String(64), nullable=False)
    previous_hash = Column(String(64), nullable=False)
    block_hash = Column(String(64), nullable=False, index=True)

    case = relationship("Case", back_populates="audit_blocks")
