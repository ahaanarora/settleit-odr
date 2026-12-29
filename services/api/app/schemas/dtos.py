from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime

# --- Auth & User ---
class UserRegister(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=6)
    full_name: str
    role: str = Field(default="consumer", pattern="^(consumer|business|mediator|admin)$")
    organization: Optional[str] = None
    phone: Optional[str] = None
    consent_data_processing: bool = True
    consent_ai_assistance: bool = True

class UserLogin(BaseModel):
    email: str = Field(min_length=3, max_length=255)
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: str
    organization: Optional[str] = None
    phone: Optional[str] = None
    consent_data_processing: bool
    consent_ai_assistance: bool
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut

# --- Guided Dispute Filing ---
class GuidedFilingCreate(BaseModel):
    dispute_type: str = Field(default="refund_refusal")  # refund_refusal, non_delivery, defective_goods, poor_service, unpaid_b2b_invoice
    title: str = Field(min_length=3, max_length=255)
    order_date: Optional[str] = None
    amount_paid: float = Field(ge=0)
    claim_amount: float = Field(gt=0)
    currency: str = Field(default="INR")
    
    respondent_name: str = Field(min_length=2)
    respondent_email: str = Field(min_length=3)
    respondent_phone: Optional[str] = None
    
    what_was_promised: str = Field(min_length=5)
    what_happened: str = Field(min_length=5)
    what_was_tried: Optional[str] = None
    desired_outcome: str = Field(min_length=3)
    minimum_acceptable_outcome: Optional[str] = None
    free_text_story: Optional[str] = None
    is_pilot: bool = False

# Legacy / Basic Case creation
class CaseCreate(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    description: Optional[str] = None
    legal_category: str = Field(default="refund")
    dispute_type: Optional[str] = "refund_refusal"
    claim_amount: float = Field(gt=0)
    currency: str = Field(default="INR")
    respondent_name: Optional[str] = None
    respondent_email: Optional[str] = None
    respondent_phone: Optional[str] = None

class CaseTierUpdate(BaseModel):
    tier: str
    escalation_reason: Optional[str] = None

class CaseStatusUpdate(BaseModel):
    status: str
    resolution_amount: Optional[float] = None
    reason: Optional[str] = None

# --- Respondent Invitation & Portal ---
class RespondentInviteVerify(BaseModel):
    token: str
    otp: str

class RespondentResponseSubmit(BaseModel):
    action: str = Field(pattern="^(accept_in_full|make_offer|dispute|decline)$")
    what_happened_respondent: Optional[str] = None
    offer_type: Optional[str] = None
    offer_amount: Optional[float] = None
    offer_terms: Optional[str] = None
    decline_reason: Optional[str] = None

# --- Case File (Agreed vs Disputed Facts) ---
class CaseFactsUpdate(BaseModel):
    agreed_facts: List[str] = []
    disputed_facts: List[str] = []

# --- Structured Negotiation Offers ---
class StructuredOfferCreate(BaseModel):
    offer_type: str = Field(pattern="^(full_refund|partial_refund|replacement|repair|credit_note|payment_plan)$")
    amount: Optional[float] = None
    currency: str = Field(default="INR")
    instalments: Optional[List[Dict[str, Any]]] = None  # [{"due_date": "2026-12-01", "amount": 5000}]
    terms: str = Field(min_length=5)
    expiry_days: int = Field(default=3, ge=1, le=14)
    counter_to_offer_id: Optional[str] = None

class OfferActionRequest(BaseModel):
    proposal_id: str
    action: str  # accept, reject, counter
    counter_amount: Optional[float] = None
    counter_terms: Optional[str] = None

class CounterOfferCreate(BaseModel):
    parent_offer_id: str
    offer_type: str
    amount: Optional[float] = None
    terms: str = Field(min_length=5)
    expiry_days: int = Field(default=3)

class OfferOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    offered_by_id: str
    offered_by_role: str
    offer_type: str
    amount: Optional[float] = None
    currency: str
    instalments: Optional[List[Dict[str, Any]]] = None
    terms: str
    expiry_at: Optional[datetime] = None
    status: str
    counter_to_offer_id: Optional[str] = None
    created_at: datetime

# --- Settlement Agreement & E-Signing ---
class AgreementDraftCreate(BaseModel):
    accepted_offer_id: str
    governing_law: Optional[str] = "The Arbitration and Conciliation Act 1996 and Mediation Act 2023 of India"
    custom_clauses: Optional[List[str]] = None

class AgreementSignRequest(BaseModel):
    otp: str
    party_role: str = Field(pattern="^(complainant|respondent|mediator)$")

class AgreementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    agreement_number: str
    accepted_offer_id: Optional[str] = None
    terms_summary: str
    clauses: List[str] = []
    complainant_signed_at: Optional[datetime] = None
    respondent_signed_at: Optional[datetime] = None
    mediator_signed_at: Optional[datetime] = None
    verification_code: str
    audit_leaf_hash: str
    status: str
    created_at: datetime

# --- Trackable Obligations ---
class ObligationMarkDoneRequest(BaseModel):
    proof_reference: Optional[str] = None  # e.g. transaction UTR, courier AWB
    note: Optional[str] = None

class ObligationConfirmRequest(BaseModel):
    confirmed: bool = True
    dispute_reason: Optional[str] = None

class ObligationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    agreement_id: Optional[str] = None
    obligated_party_role: str
    description: str
    amount: Optional[float] = None
    due_date: datetime
    status: str
    marked_done_at: Optional[datetime] = None
    proof_reference: Optional[str] = None
    confirmed_at: Optional[datetime] = None
    created_at: datetime

# --- Case Out ---
class CaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_number: str
    title: str
    description: Optional[str] = None
    dispute_type: str = "refund_refusal"
    legal_category: str = "refund"
    tier: str = "negotiation"
    status: str = "open"
    
    initiator_id: str
    initiator_name: Optional[str] = None
    respondent_id: Optional[str] = None
    respondent_name: Optional[str] = None
    respondent_email: Optional[str] = None
    respondent_status: Optional[str] = None
    
    order_date: Optional[str] = None
    amount_paid: float = 0.0
    claim_amount: float = 0.0
    currency: str = "INR"
    what_was_promised: Optional[str] = None
    what_happened: Optional[str] = None
    what_was_tried: Optional[str] = None
    desired_outcome: Optional[str] = None
    minimum_acceptable_outcome: Optional[str] = None
    what_happened_respondent: Optional[str] = None
    
    invite_token: Optional[str] = None
    invite_expires_at: Optional[datetime] = None
    response_deadline: Optional[datetime] = None
    
    agreed_facts: List[str] = []
    disputed_facts: List[str] = []
    
    assigned_mediator_id: Optional[str] = None
    assigned_mediator_name: Optional[str] = None
    mediator_session_at: Optional[datetime] = None
    mediator_session_link: Optional[str] = None
    
    resolution_amount: Optional[float] = None
    verification_code: Optional[str] = None
    is_pilot: bool = False
    
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

# --- Evidence ---
class EvidenceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    uploaded_by: str
    uploader_name: Optional[str] = None
    exhibit_number: Optional[str] = None
    file_name: str
    file_type: str
    file_size: int
    sha256_hash: str
    storage_path: Optional[str] = None
    category: str
    evidence_weight: float = 0.5
    created_at: datetime

# --- Messages ---
class MessageCreate(BaseModel):
    content: str = Field(min_length=1)
    proposal_ref_id: Optional[str] = None

class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    sender_id: Optional[str] = None
    sender_name: str
    sender_role: str
    content: str
    proposal_ref_id: Optional[str] = None
    created_at: datetime

# --- Dev Outbox ---
class OutboxOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: Optional[str] = None
    recipient: str
    channel: str
    subject: str
    body: str
    metadata_json: Dict[str, Any] = {}
    created_at: datetime

# --- Public Verification ---
class PublicVerificationResponse(BaseModel):
    is_genuine: bool
    case_number: str
    date_settled: Optional[str] = None
    parties_initials: str
    dispute_type: str
    verification_code: str
    audit_leaf_hash: str
    broken_block_index: Optional[int] = None
    status_summary: str

# --- AI Proposals & Legacy ---
class ProposalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    proposal_type: str
    title: str
    amount: float
    currency: str
    terms: str
    initiator_utility: float
    respondent_utility: float
    fairness_score: float
    reasoning_steps: List[str] = []
    legal_basis: Optional[str] = None
    is_human_override: bool = False
    override_mediator_id: Optional[str] = None
    override_justification: Optional[str] = None
    status: str
    created_at: datetime

# --- Narratives ---
class NarrativeCreate(BaseModel):
    party_role: str
    narrative_text: str
    stated_goal: Optional[str] = None
    minimum_acceptable: Optional[float] = None

class NarrativeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    party_role: str
    submitted_by: str
    narrative_text: str
    stated_goal: Optional[str] = None
    minimum_acceptable: Optional[float] = None
    extracted_entities: Dict[str, Any] = {}
    predicted_category: Optional[str] = None
    confidence_score: float = 0.0
    created_at: datetime

# --- Audit Trail ---
class AuditBlockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    case_id: str
    block_index: int
    timestamp: str
    actor_id: str
    actor_role: str
    action: str
    payload_data: Dict[str, Any]
    payload_hash: str
    previous_hash: str
    block_hash: str

class AuditVerifyResponse(BaseModel):
    valid: bool
    total_blocks: Optional[int] = 0
    block_count: Optional[int] = 0
    broken_index: Optional[int] = None
    reason: str
    verification_timestamp: Optional[str] = None
    verified_at: Optional[str] = None
    latest_block_hash: Optional[str] = None

# --- Mediator Override ---
class MediatorOverrideRequest(BaseModel):
    case_id: str
    amount: float
    terms: str
    justification: str
    title: Optional[str] = None

# --- Analytics Summary ---
class AnalyticsSummaryOut(BaseModel):
    total_disputes: int
    resolved_disputes: int
    active_disputes: int = 0
    no_response_disputes: int = 0
    resolution_rate_percent: float
    average_fairness_score: float = 88.0
    median_resolution_days: float = 3.5
    average_resolution_days: float = 3.2
    total_claim_value: float = 0.0
    total_settled_value: float = 0.0
    average_claim_value: float = 0.0
    average_settled_value: float = 0.0
    offer_acceptance_rate_percent: float = 0.0
    settlement_acceptance_rate: float = 0.0
    total_offers_recorded: int = 0
    accepted_offers_count: int = 0
    category_distribution: Dict[str, int] = {}
    tier_distribution: Dict[str, int] = {}
    is_pilot_filtered: Optional[bool] = None
    pilot_count: int = 0
    demo_count: int = 0
    court_time_saved_days: int = 180
    court_cost_saved_inr: float = 45000.0
    traditional_comparison: Dict[str, Any] = {}

# --- Privacy & Consent ---
class ConsentUpdate(BaseModel):
    consent_data_processing: Optional[bool] = None
    consent_ai_assistance: Optional[bool] = None

class DataExportOut(BaseModel):
    user_id: str
    export_timestamp: str
    user_profile: Dict[str, Any]
    cases: List[Dict[str, Any]] = []
    narratives: List[Dict[str, Any]] = []
    evidence: List[Dict[str, Any]] = []

# --- AI Live Analysis ---
class ExtractedEntities(BaseModel):
    parties: List[str] = []
    amounts: Any = []
    dates: List[str] = []
    order_ids: List[str] = []
    key_terms: List[str] = []

class LiveAnalysisRequest(BaseModel):
    narrative_text: str

class LiveAnalysisResponse(BaseModel):
    entities: ExtractedEntities
    predicted_category: str
    category_label: Optional[str] = None
    confidence: Optional[float] = 0.85
    confidence_score: Optional[float] = 0.85
    all_scores: Dict[str, float] = {}
    suggested_focus: Optional[str] = None
    legal_reasoning: Optional[str] = None
    applicable_statutes: List[Dict[str, Any]] = []
    disclaimer: str = "Decision support, not legal advice."
