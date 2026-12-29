"""Case File & Stored Dossier Service.

Ensures every dispute case (seeded demo cases, guided filings, and ingested
public court dockets) has real, readable physical files on disk in
`storage/evidence/{case_id}/`, serves clean PDFs inline or as downloads, and
runs SettleIt's deterministic AI & grounded statutory analysis directly over
the stored case documents.
"""

from __future__ import annotations

import hashlib
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

import pypdf
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer
from sqlalchemy.orm import Session

from app.core.config import PROJECT_ROOT, settings
from app.models.entities import Case, Evidence, Narrative

_NIRMALA_TTC = r"C:\Windows\Fonts\Nirmala.ttc"
_FONT_REGULAR = "Helvetica"
_FONT_BOLD = "Helvetica-Bold"
if os.path.exists(_NIRMALA_TTC):
    try:
        if "Nirmala" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont("Nirmala", _NIRMALA_TTC, subfontIndex=0))
        if "NirmalaBold" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont("NirmalaBold", _NIRMALA_TTC, subfontIndex=1))
        _FONT_REGULAR = "Nirmala"
        _FONT_BOLD = "NirmalaBold"
    except Exception:
        pass

CATEGORY_MAP = {
    "refund": "refund_refusal",
    "refund_refusal": "refund_refusal",
    "defective_product": "defective_goods",
    "defective_goods": "defective_goods",
    "non_delivery": "non_delivery",
    "service_quality": "poor_service",
    "poor_service": "poor_service",
    "b2b_invoice": "unpaid_invoices",
    "unpaid_invoices": "unpaid_invoices",
}


def _safe_xml(text: Any) -> str:
    s = str(text or "")
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def _render_pdf(dest_path: Path, header: str, sub: str, meta: str, blocks: List[tuple[str, List[str]]]) -> None:
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(dest_path),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
    )
    st_title = ParagraphStyle("T", fontName=_FONT_BOLD, fontSize=12.5, leading=16, alignment=1, textColor=colors.HexColor("#111827"))
    st_sub = ParagraphStyle("S", fontName=_FONT_BOLD, fontSize=10, leading=14, alignment=1, textColor=colors.HexColor("#0E6B5C"))
    st_meta = ParagraphStyle("M", fontName=_FONT_REGULAR, fontSize=9, leading=13, alignment=1, textColor=colors.HexColor("#4B5563"))
    st_sec = ParagraphStyle("H", fontName=_FONT_BOLD, fontSize=10, leading=14, spaceBefore=8, spaceAfter=3, textColor=colors.HexColor("#0E6B5C"))
    st_body = ParagraphStyle("B", fontName=_FONT_REGULAR, fontSize=9.5, leading=14, spaceAfter=4, textColor=colors.HexColor("#111827"))

    story = [
        Paragraph(_safe_xml(header), st_title),
        Spacer(1, 3),
        Paragraph(_safe_xml(sub), st_sub),
        Paragraph(_safe_xml(meta), st_meta),
        Spacer(1, 6),
        HRFlowable(width="100%", thickness=1.0, color=colors.HexColor("#111827")),
        Spacer(1, 8),
    ]
    for sec_title, lines in blocks:
        story.append(Paragraph(_safe_xml(sec_title), st_sec))
        for ln in lines:
            if ln:
                story.append(Paragraph(_safe_xml(ln), st_body))
    doc.build(story)


def _canonical_dispute_type(case: Case) -> str:
    if case.legal_category and case.legal_category in CATEGORY_MAP:
        # Prefer explicit legal_category when dispute_type looks stuck on default
        if not case.dispute_type or (case.dispute_type == "refund_refusal" and case.legal_category != "refund"):
            return CATEGORY_MAP[case.legal_category]
    return CATEGORY_MAP.get(case.dispute_type or "", CATEGORY_MAP.get(case.legal_category or "", "refund_refusal"))


def ensure_case_dossier_pdf(db: Session, case: Case) -> Path:
    """Builds or refreshes the official readable PDF case file for `case` on disk."""
    case_dir = Path(settings.STORAGE_DIR) / case.id
    case_dir.mkdir(parents=True, exist_ok=True)
    safe_num = re.sub(r"[^A-Za-z0-9\-_]", "_", case.case_number or case.id)
    pdf_path = case_dir / f"Case_Dossier_{safe_num}.pdf"

    narratives = db.query(Narrative).filter(Narrative.case_id == case.id).order_by(Narrative.created_at.asc()).all()
    evidence_items = db.query(Evidence).filter(Evidence.case_id == case.id).order_by(Evidence.created_at.asc()).all()

    complainant_name = case.initiator.full_name if case.initiator else "Complainant"
    respondent_name = case.respondent_name or "Respondent Party"
    dtype = _canonical_dispute_type(case)

    narrative_lines: List[str] = []
    if case.description:
        narrative_lines.append(f"Case Summary: {case.description}")
    for n in narratives:
        role_lbl = (n.party_role or "party").replace("_", " ").title()
        narrative_lines.append(f"[{role_lbl} Submission]: {n.narrative_text}")
    if not narrative_lines:
        narrative_lines.append(f"Dispute concerning {case.title} under category {dtype} for INR {case.claim_amount:,.2f}.")

    fact_lines: List[str] = []
    for f in (case.agreed_facts or []):
        fact_lines.append(f"Agreed: {f}")
    for f in (case.disputed_facts or []):
        fact_lines.append(f"Disputed: {f}")
    if not fact_lines:
        fact_lines.append(f"Consideration Value: {case.currency or 'INR'} {case.claim_amount:,.2f}")

    exhibit_lines: List[str] = []
    for idx, ev in enumerate(evidence_items):
        ex_no = ev.exhibit_number or f"C-{idx + 1}"
        exhibit_lines.append(
            f"{ex_no} | {ev.file_name} ({ev.category or 'record'}) | SHA-256: {(ev.sha256_hash or '')[:24]}..."
        )
    if not exhibit_lines:
        exhibit_lines.append("Exhibit C-1 | Primary Dispute Record filed via SettleIt ODR Registry")

    blocks = [
        (
            "1. PARTIES & STATUTORY DOCKET METADATA",
            [
                f"Docket Number: {case.case_number}   |   Category: {dtype.replace('_', ' ').title()}",
                f"Complainant: {complainant_name}",
                f"Respondent: {respondent_name}",
                f"Claim Consideration: {case.currency or 'INR'} {case.claim_amount:,.2f}   |   Stage: {(case.tier or 'negotiation').title()}",
            ],
        ),
        ("2. PLEADINGS & PARTY NARRATIVES", narrative_lines),
        ("3. AGREED & DISPUTED FACTUAL MATRIX", fact_lines),
        ("4. INDEXED EXHIBITS & CRYPTOGRAPHIC AUDIT RECORD", exhibit_lines),
    ]

    _render_pdf(
        pdf_path,
        header=f"SETTLEIT ODR PLATFORM — OFFICIAL CASE FILE DOSSIER ({case.case_number})",
        sub=case.title,
        meta=f"Status: {(case.status or 'open').replace('_', ' ').upper()}  |  Claim: {case.currency or 'INR'} {case.claim_amount:,.2f}",
        blocks=blocks,
    )
    return pdf_path


def ensure_exhibit_file_on_disk(db: Session, case: Case, ev: Evidence) -> Path:
    """Ensures any registered Evidence row has a real readable file on disk when opened/downloaded."""
    if ev.storage_path:
        existing = Path(ev.storage_path)
        if existing.is_file():
            return existing

    case_dir = Path(settings.STORAGE_DIR) / case.id
    case_dir.mkdir(parents=True, exist_ok=True)
    safe_name = Path(ev.file_name or f"{ev.id}.pdf").name
    target = case_dir / safe_name

    # If the original petition/exhibit corresponds to a real sample PDF/TXT, copy it verbatim
    sample_dir = PROJECT_ROOT / "apps" / "web" / "public" / "sample_case_documents"
    if (sample_dir / safe_name).is_file():
        target.write_bytes((sample_dir / safe_name).read_bytes())
        ev.storage_path = str(target)
        db.commit()
        return target

    # Materialize a structured evidence record document for seeded/virtual exhibits
    ext = target.suffix.lower()
    narratives = db.query(Narrative).filter(Narrative.case_id == case.id).all()
    context_text = narratives[0].narrative_text if narratives else (case.description or case.title)
    if ext in {".txt", ".md", ".csv"}:
        target.write_text(
            f"SETTLEIT ODR EXHIBIT RECORD ({ev.exhibit_number or 'C-1'})\n"
            f"Case: {case.case_number} - {case.title}\n"
            f"Category: {ev.category}\n"
            f"SHA-256 Digest: {ev.sha256_hash}\n\n"
            f"Case Context:\n{context_text}\n",
            encoding="utf-8",
        )
    else:
        pdf_target = target.with_suffix(".pdf") if ext != ".pdf" else target
        _render_pdf(
            pdf_target,
            header=f"SETTLEIT EXHIBIT RECORD — {ev.exhibit_number or 'C-1'}",
            sub=f"{safe_name} ({case.case_number})",
            meta=f"Category: {(ev.category or 'receipt').upper()}  |  SHA-256: {(ev.sha256_hash or '')[:32]}...",
            blocks=[
                (
                    "EXHIBIT VERIFICATION SUMMARY",
                    [
                        f"Matter: {case.title}",
                        f"Claim Value: {case.currency or 'INR'} {case.claim_amount:,.2f}",
                        f"Recorded SHA-256 Fingerprint: {ev.sha256_hash}",
                        f"Relevant Facts / Context: {context_text}",
                    ],
                )
            ],
        )
        target = pdf_target

    ev.storage_path = str(target)
    ev.file_size = target.stat().st_size
    db.commit()
    return target


def extract_case_dossier_text(db: Session, case: Case, dossier_pdf: Path) -> str:
    """Combines full text extracted from the case's PDF file + original narratives for AI analysis."""
    chunks: List[str] = []
    if dossier_pdf.is_file():
        try:
            reader = pypdf.PdfReader(str(dossier_pdf))
            pdf_txt = "\n".join((p.extract_text() or "") for p in reader.pages).strip()
            if pdf_txt:
                chunks.append(pdf_txt)
        except Exception:
            pass

    narratives = db.query(Narrative).filter(Narrative.case_id == case.id).order_by(Narrative.created_at.asc()).all()
    for n in narratives:
        if n.narrative_text and n.narrative_text not in "\n".join(chunks):
            chunks.append(n.narrative_text)

    if case.description and case.description not in "\n".join(chunks):
        chunks.append(case.description)

    return "\n\n".join(chunks).strip() or case.title


def list_case_stored_files(db: Session, case: Case) -> Dict[str, Any]:
    """Ensures the main PDF dossier and all exhibit files exist on disk and returns metadata + URLs."""
    dossier_pdf = ensure_case_dossier_pdf(db, case)
    dossier_bytes = dossier_pdf.read_bytes()
    dossier_sha = hashlib.sha256(dossier_bytes).hexdigest()

    files: List[Dict[str, Any]] = [
        {
            "id": f"dossier-{case.id}",
            "kind": "dossier",
            "exhibit_number": "DOSSIER",
            "file_name": dossier_pdf.name,
            "file_type": "application/pdf",
            "file_size": len(dossier_bytes),
            "sha256_hash": dossier_sha,
            "category": "official_dossier",
            "open_url": f"/api/v1/cases/{case.id}/dossier/pdf?inline=1",
            "download_url": f"/api/v1/cases/{case.id}/dossier/pdf?inline=0",
        }
    ]

    evidence_items = db.query(Evidence).filter(Evidence.case_id == case.id).order_by(Evidence.created_at.asc()).all()
    for idx, ev in enumerate(evidence_items):
        disk_path = ensure_exhibit_file_on_disk(db, case, ev)
        files.append(
            {
                "id": ev.id,
                "kind": "exhibit",
                "exhibit_number": ev.exhibit_number or f"C-{idx + 1}",
                "file_name": ev.file_name,
                "file_type": "application/pdf" if disk_path.suffix.lower() == ".pdf" else (ev.file_type or "application/octet-stream"),
                "file_size": disk_path.stat().st_size,
                "sha256_hash": ev.sha256_hash,
                "category": ev.category or "receipt",
                "open_url": f"/api/v1/cases/{case.id}/evidence/download/{ev.id}?inline=1",
                "download_url": f"/api/v1/cases/{case.id}/evidence/download/{ev.id}?inline=0",
            }
        )

    return {
        "case_id": case.id,
        "case_number": case.case_number,
        "title": case.title,
        "total_files": len(files),
        "files": files,
    }
