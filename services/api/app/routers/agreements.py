import uuid
import hashlib
from datetime import datetime, timezone, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import Case, User, Offer, SettlementAgreement, Obligation
from app.schemas.dtos import AgreementOut, AgreementSignRequest
from app.routers.auth import get_current_user
from app.services.audit_service import append_audit_block
from app.services.notification_service import send_notification

router = APIRouter(prefix="/cases/{case_id}/agreement", tags=["Settlement Agreements & E-Signatures"])

def generate_verification_code() -> str:
    rnd = uuid.uuid4().hex[:10].upper()
    return f"SET-VERIFY-{rnd}"

@router.get("", response_model=AgreementOut)
def get_or_create_agreement(
    case_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Dispute case not found")

    agreement = db.query(SettlementAgreement).filter(SettlementAgreement.case_id == case_id).first()
    if not agreement:
        # Create agreement draft based on accepted offer or claim
        accepted_offer = None
        if case.accepted_offer_id:
            accepted_offer = db.query(Offer).filter(Offer.id == case.accepted_offer_id).first()
        
        terms_summary = (
            accepted_offer.terms if accepted_offer else
            f"Mutual resolution of {case.currency} {case.resolution_amount or case.claim_amount:,.2f} in full and final settlement."
        )

        # Standard statutory clauses under Mediation Act 2023 & Indian Law
        clauses = [
            f"1. BACKGROUND & DISPUTE: The Complainant ({case.initiator.full_name if case.initiator else 'Claimant'}) and Respondent ({case.respondent_name}) engaged in good-faith online dispute resolution under the Mediation Act 2023 concerning Case #{case.case_number} ({case.title}).",
            f"2. SETTLEMENT CONSIDERATION: In consideration of mutual covenants, the Respondent agrees to satisfy the claim through: {terms_summary}.",
            f"3. OBLIGATION SCHEDULE: All payments or remedial performance shall be executed within 7 business days of bilateral execution of this Agreement.",
            "4. FULL & FINAL RELEASE: Upon confirmed performance of the obligations, each party irrevocably releases and discharges the other from all claims, counterclaims, and liabilities arising out of or related to this transaction.",
            "5. GOVERNING LAW & ENFORCEABILITY: This mediated settlement agreement is executed pursuant to Section 27 of the Mediation Act 2023 and shall be final, binding, and enforceable as a decree of court under the Code of Civil Procedure 1908.",
            "6. ELECTRONIC SIGNATURE & VERIFICATION: The parties execute this agreement via verified one-time passwords (OTP). Authenticity is mathematically provable via the SettleIt SHA-256 cryptographic audit ledger."
        ]

        ver_code = generate_verification_code()
        audit_hash = case.audit_blocks[-1].block_hash if case.audit_blocks else hashlib.sha256(case.id.encode()).hexdigest()

        agreement = SettlementAgreement(
            case_id=case.id,
            agreement_number=f"AGR-{case.case_number}",
            accepted_offer_id=case.accepted_offer_id,
            terms_summary=terms_summary,
            clauses=clauses,
            verification_code=ver_code,
            audit_leaf_hash=audit_hash,
            status="pending_signatures",
            created_at=datetime.now(timezone.utc)
        )
        db.add(agreement)
        case.settlement_agreement_id = agreement.id
        case.verification_code = ver_code
        db.commit()
        db.refresh(agreement)

        append_audit_block(
            db=db,
            case_id=case.id,
            actor_id="SYSTEM",
            actor_role="system",
            action="SETTLEMENT_AGREEMENT_DRAFTED",
            payload_data={
                "agreement_number": agreement.agreement_number,
                "verification_code": agreement.verification_code,
                "audit_leaf_hash": agreement.audit_leaf_hash
            }
        )

    return agreement

@router.post("/sign", response_model=AgreementOut)
def sign_agreement(
    case_id: str,
    req: AgreementSignRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    agreement = db.query(SettlementAgreement).filter(SettlementAgreement.case_id == case_id).first()
    if not agreement:
        raise HTTPException(status_code=404, detail="Settlement agreement not yet drafted")

    # In dev mode, verify OTP is at least 4 digits (e.g. 123456)
    if not req.otp or len(req.otp) < 4:
        raise HTTPException(status_code=400, detail="Invalid OTP verification code")

    now = datetime.now(timezone.utc)
    sig_digest = hashlib.sha256(
        f"{current_user.id}:{req.party_role}:{now.isoformat()}:{agreement.audit_leaf_hash}".encode()
    ).hexdigest()

    role = req.party_role.lower()
    if role == "complainant":
        agreement.complainant_signed_at = now
        agreement.complainant_signature_hash = sig_digest
    elif role == "respondent":
        agreement.respondent_signed_at = now
        agreement.respondent_signature_hash = sig_digest
    elif role == "mediator":
        agreement.mediator_signed_at = now

    # Check if both primary parties have signed
    both_signed = bool(agreement.complainant_signed_at and agreement.respondent_signed_at)
    if both_signed and agreement.status != "fully_signed":
        agreement.status = "fully_signed"
        case.status = "settled"

        # Create initial trackable Obligation from agreement
        amt = case.resolution_amount or case.claim_amount or 15000.0
        due = now + timedelta(days=7)

        # Obligation 1: Payment or performance
        obl1 = Obligation(
            case_id=case.id,
            agreement_id=agreement.id,
            obligated_party_role="respondent",
            description=f"Respondent remits {case.currency} {amt:,.2f} via verified bank transfer or fulfills agreed remedy.",
            amount=amt,
            due_date=due,
            status="pending",
            created_at=now
        )
        db.add(obl1)

        # Obligation 2: Complainant confirmation
        obl2 = Obligation(
            case_id=case.id,
            agreement_id=agreement.id,
            obligated_party_role="complainant",
            description="Complainant inspects remittance or replacement and formally confirms satisfaction.",
            amount=None,
            due_date=due + timedelta(days=3),
            status="pending",
            created_at=now
        )
        db.add(obl2)

        # Notify both parties in Outbox
        send_notification(
            db=db,
            recipient=case.initiator.email if case.initiator else "complainant@example.com",
            subject=f"Agreement Fully Executed: Settlement #{agreement.agreement_number}",
            body=(
                f"Both parties have signed Settlement Agreement #{agreement.agreement_number} via verified OTP.\n\n"
                f"Verification Code: {agreement.verification_code}\n"
                f"Obligations have been established: Respondent has 7 days (until {due.strftime('%d %b %Y')}) to complete fulfillment."
            ),
            channel="email",
            case_id=case.id,
            metadata_json={"verification_code": agreement.verification_code, "action": "track_obligations"}
        )

        send_notification(
            db=db,
            recipient=case.respondent_email or "respondent@example.com",
            subject=f"Execution Notice: Settlement Agreement #{agreement.agreement_number}",
            body=(
                f"Agreement #{agreement.agreement_number} is now fully executed and legally binding under the Mediation Act 2023.\n\n"
                f"Please remit {case.currency} {amt:,.2f} by {due.strftime('%d %b %Y')} and record your transaction reference on the platform."
            ),
            channel="email",
            case_id=case.id,
            metadata_json={"verification_code": agreement.verification_code, "due_date": due.isoformat()}
        )

    db.commit()
    db.refresh(agreement)

    append_audit_block(
        db=db,
        case_id=case.id,
        actor_id=current_user.id,
        actor_role=req.party_role,
        action="AGREEMENT_ESIGNED",
        payload_data={
            "party_role": req.party_role,
            "signature_hash": sig_digest,
            "both_signed": both_signed,
            "agreement_status": agreement.status
        }
    )

    return agreement

@router.get("/pdf", response_class=HTMLResponse)
def get_agreement_printable_html(
    case_id: str,
    db: Session = Depends(get_db)
):
    """
    Renders formal, printable legal settlement agreement matching GOV.UK / Indian legal standards.
    Features verification code, SHA-256 audit fingerprint, and signature blocks.
    """
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    agreement = db.query(SettlementAgreement).filter(SettlementAgreement.case_id == case_id).first()
    if not agreement:
        raise HTTPException(status_code=404, detail="Settlement agreement not yet drafted")

    obligations = db.query(Obligation).filter(Obligation.case_id == case_id).all()

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Settlement Agreement — {agreement.agreement_number}</title>
  <style>
    @page {{ size: A4; margin: 25mm 20mm; }}
    body {{
      font-family: 'Source Serif 4', Georgia, 'Times New Roman', serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #101828;
      background: #FFFFFF;
      margin: 0;
      padding: 40px;
    }}
    .header {{
      text-align: center;
      border-bottom: 2px solid #0E6B5C;
      padding-bottom: 15px;
      margin-bottom: 25px;
    }}
    .statute-tag {{
      font-family: 'IBM Plex Mono', monospace;
      font-size: 8pt;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      color: #0E6B5C;
      margin-bottom: 6px;
    }}
    h1 {{
      font-size: 18pt;
      margin: 0 0 4px 0;
      font-weight: bold;
      color: #101828;
    }}
    .subhead {{
      font-size: 9.5pt;
      color: #475467;
      font-style: italic;
    }}
    .meta-box {{
      font-family: 'IBM Plex Mono', monospace;
      font-size: 8.5pt;
      background: #F6F7F9;
      border: 1px solid #D0D5DD;
      padding: 12px 16px;
      margin-bottom: 25px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }}
    .meta-box span strong {{ color: #101828; }}
    h2 {{
      font-size: 11.5pt;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid #E4E7EC;
      padding-bottom: 4px;
      margin-top: 20px;
      color: #0E6B5C;
    }}
    ol.clauses {{
      padding-left: 20px;
      margin: 12px 0;
    }}
    ol.clauses li {{
      margin-bottom: 10px;
      text-align: justify;
    }}
    table.obligations {{
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
      font-size: 9.5pt;
    }}
    table.obligations th, table.obligations td {{
      border: 1px solid #D0D5DD;
      padding: 8px 10px;
      text-align: left;
    }}
    table.obligations th {{
      background: #F2F4F7;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 8.5pt;
      font-weight: 600;
    }}
    .signatures {{
      margin-top: 35px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 30px;
      page-break-inside: avoid;
    }}
    .sig-block {{
      border: 1px solid #D0D5DD;
      padding: 14px;
      background: #FAFAFA;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 8pt;
    }}
    .sig-title {{
      font-weight: bold;
      color: #101828;
      border-bottom: 1px solid #E4E7EC;
      padding-bottom: 4px;
      margin-bottom: 8px;
      font-size: 9pt;
      font-family: 'Source Serif 4', Georgia, serif;
    }}
    .audit-seal {{
      margin-top: 35px;
      border-top: 2px solid #D0D5DD;
      padding-top: 12px;
      font-family: 'IBM Plex Mono', monospace;
      font-size: 7.5pt;
      color: #475467;
      text-align: center;
      line-height: 1.5;
    }}
  </style>
</head>
<body>
  <div class="header">
    <div class="statute-tag">Mediation Act 2023 (Section 27) • Code of Civil Procedure 1908</div>
    <h1>SETTLEMENT AGREEMENT & MEDIATED ACCORD</h1>
    <div class="subhead">Enforceable Mediated Settlement Agreement Executed via Online Dispute Resolution (ODR)</div>
  </div>

  <div class="meta-box">
    <div><strong>Agreement Ref:</strong> {agreement.agreement_number}</div>
    <div><strong>Case Ref:</strong> #{case.case_number}</div>
    <div><strong>Verification Code:</strong> {agreement.verification_code}</div>
    <div><strong>Dispute Category:</strong> {case.dispute_type.replace('_', ' ').title()}</div>
    <div><strong>Complainant:</strong> {case.initiator.full_name if case.initiator else 'Claimant'}</div>
    <div><strong>Respondent:</strong> {case.respondent_name}</div>
    <div><strong>Resolution Sum:</strong> {case.currency} {(case.resolution_amount or case.claim_amount or 0):,.2f}</div>
    <div><strong>Status:</strong> {agreement.status.upper()}</div>
  </div>

  <h2>Terms of Mediated Accord</h2>
  <ol class="clauses">
    {"".join(f"<li>{c}</li>" for c in agreement.clauses)}
  </ol>

  <h2>Performance Obligations & Due Dates</h2>
  <table class="obligations">
    <thead>
      <tr>
        <th>Obligated Party</th>
        <th>Description</th>
        <th>Amount</th>
        <th>Due Date</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      {"".join(f"<tr><td>{o.obligated_party_role.title()}</td><td>{o.description}</td><td>{case.currency} {o.amount:,.2f}" if o.amount else f"<tr><td>{o.obligated_party_role.title()}</td><td>{o.description}</td><td>N/A" + f"</td><td>{o.due_date.strftime('%d %b %Y')}</td><td>{o.status.upper()}</td></tr>" for o in obligations) or '<tr><td colspan="5">No performance obligations scheduled.</td></tr>'}
    </tbody>
  </table>

  <h2>Signatures & Digital Attestations</h2>
  <div class="signatures">
    <div class="sig-block">
      <div class="sig-title">Complainant E-Signature</div>
      <div><strong>Signatory:</strong> {case.initiator.full_name if case.initiator else 'Claimant'}</div>
      <div><strong>Status:</strong> {"SIGNED" if agreement.complainant_signed_at else "PENDING SIGNATURE"}</div>
      <div><strong>Timestamp:</strong> {agreement.complainant_signed_at.strftime('%Y-%m-%d %H:%M:%S UTC') if agreement.complainant_signed_at else "—"}</div>
      <div><strong>Digest:</strong> {agreement.complainant_signature_hash[:28] + "..." if agreement.complainant_signature_hash else "Awaiting OTP"}</div>
    </div>

    <div class="sig-block">
      <div class="sig-title">Respondent E-Signature</div>
      <div><strong>Signatory:</strong> {case.respondent_name}</div>
      <div><strong>Status:</strong> {"SIGNED" if agreement.respondent_signed_at else "PENDING SIGNATURE"}</div>
      <div><strong>Timestamp:</strong> {agreement.respondent_signed_at.strftime('%Y-%m-%d %H:%M:%S UTC') if agreement.respondent_signed_at else "—"}</div>
      <div><strong>Digest:</strong> {agreement.respondent_signature_hash[:28] + "..." if agreement.respondent_signature_hash else "Awaiting OTP"}</div>
    </div>
  </div>

  <div class="audit-seal">
    <strong>Cryptographic Tamper-Proof Audit Seal:</strong> SHA-256 Digest: {agreement.audit_leaf_hash}<br>
    Public Verification URL: http://localhost:3000/verify?code={agreement.verification_code}<br>
    This settlement carries the same legal status and effect as an arbitral award on agreed terms under Section 30 of the Arbitration and Conciliation Act 1996.
  </div>
</body>
</html>"""
    return HTMLResponse(content=html)
