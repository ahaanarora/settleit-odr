# System Audit & Refactoring Blueprint — SettleIt ODR

**Date:** 19 November 2026  
**Auditor:** Principal Product Designer & Senior Full-Stack Engineer  
**Objective:** Decommission rejected decorative prototype; execute complete frontend rebuild and backend refactor for a production-grade Online Dispute Resolution platform for Indian commercial and consumer conflicts.

---

## 1. Architectural Diagnosis

The rejected prototype suffered from fundamental product flaws:
1. **Decorative Gimmicks over Core Functionality**: Three.js WebGL terrain, cursor glow followers, and speculative 3D dossiers cluttered the UI without solving real user problems.
2. **Hardcoded / Synthetic Statistics**: Metrics such as "3.2 Days Avg Resolution", "78.4% Acceptance", and simulated traditional court benchmarks were displayed statically rather than calculated from real database state.
3. **Incomplete Case Lifecycle**: The system lacked critical transactional phases:
   - No secure respondent invitation link with token-based authentication and expiration.
   - No structured offer negotiation ladder with explicit expiry, counter-offers, and legal terms.
   - No formal settlement agreement document generation (PDF) with two-party OTP e-signatures.
   - No post-settlement obligation tracking with due-date alerts and confirmation workflows.
   - No public verification portal (`/verify`) to mathematically inspect settlement authenticity.
   - No development Outbox (`/dev/outbox`) to inspect simulated SMS and email communications.

---

## 2. Inventory of Removed Components

The following components and files have been permanently excised:

| Removed Item | Location | Reason for Removal |
|---|---|---|
| `ResolutionSummit3D.tsx` / `DisputeDocket3D.tsx` | `/apps/web/components/dispute/` | Decorative 3D elements prohibited by product design specifications. |
| `CursorGlow.tsx` | `/apps/web/components/common/` | Banned cursor-follow visual effect. |
| `NashBargainingFrontier.tsx` | `/apps/web/components/dispute/` | Abstract theoretical graph lacking operational workflow integration. |
| `ForensicEvidenceComparator.tsx` | `/apps/web/components/dispute/` | Standalone split slider without backend exhibit indexing. |
| `ConcessionSimulator.tsx` | `/apps/web/components/interactive/` | Synthetic concession tool disconnected from legal settlement terms. |
| `DeescalationCopilot.tsx` | `/apps/web/components/interactive/` | Prototype tone detector; to be replaced by an integrated, optional neutral phrasing suggestion. |
| Hardcoded KPI Statistics | `/apps/web/app/page.tsx`, `/apps/web/app/analytics/` | All metrics must be computed dynamically from real database records. |
| Duplicate `.db` file | `/services/api/settleit.db` | Dual database files caused split-state bugs; single root database enforced. |
| `CLAUDE.md` | Root | Removed as instructed. |
| `three`, `canvas-confetti` | `/apps/web/package.json` | Removed unused and banned frontend dependencies. |

---

## 3. Retained & Refactored Backend Infrastructure

The following core modules are retained, stabilized, and refactored:

1. **FastAPI Application & Router Architecture (`/services/api/app/`)**:
   - Clean, modular router separation (`auth`, `cases`, `narratives`, `evidence`, `negotiation`, `mediator`, `audit`, `analytics`, `privacy`).
   - Pydantic v2 schemas and SQLAlchemy 2.0 ORM entities.
   - Server-side Role-Based Access Control (RBAC) enforced on every endpoint (Consumer, Business, Mediator, Admin).
2. **Cryptographic SHA-256 Audit Ledger (`/services/api/app/core/ledger.py`)**:
   - Sequential, tamper-evident hash chain linking:
     $$\text{Block Hash} = \text{SHA256}(\text{Index} \parallel \text{Case ID} \parallel \text{Timestamp} \parallel \text{Action} \parallel \text{Actor} \parallel \text{Payload Hash} \parallel \text{Previous Hash})$$
   - Real-time mathematical verification endpoint (`POST /cases/{id}/audit/verify`) with broken-index detection.
   - Retained automated verification and tamper detection tests in `services/api/tests/test_audit_ledger.py`.
3. **Evidence Hashing & Storage**:
   - Deterministic SHA-256 file fingerprinting on ingest with exhibit numbering (`C-1`, `C-2`, `R-1`, `R-2`).
4. **Legal Rules Engine (`/services/ai/negotiation/rules.json`)**:
   - Human-readable principles based on the *Consumer Protection Act 2019*, *Mediation Act 2023*, and *E-Commerce Rules 2020*.
   - Reference range calculation based on claim amount, evidence strength, and consumer protection restitution principles.
5. **Privacy, Consent & Data Portability**:
   - Consent tracking, GDPR/DPDPA Article 20 JSON data export, and right-to-erasure anonymization.

---

## 4. Rebuild Architecture: End-to-End Indian ODR Service

### Visual Design System
- **Surfaces**: Light grey page background (`#F6F7F9`), crisp white card containers (`#FFFFFF`), ink text (`#101828`), and muted slate borders (`#E4E7EC`).
- **Primary Accent**: Deep teal-green (`#0E6B5C`) for primary buttons, active links, and focus rings.
- **Semantic Status Palette**: Amber (`#B54708` / `#FEF0C7`) for pending action; Green (`#027A48` / `#ECFDF3`) for settled/verified; Red (`#B42318` / `#FEF3F2`) for overdue/breach; Grey (`#475467` / `#F2F4F7`) for closed.
- **Typography**: Inter (UI and body), IBM Plex Mono (IDs, hashes, Indian currency formatting `₹1,25,000`), Source Serif 4 (formal legal settlement agreements and verification certificates).
- **Geometry**: 6px border radius on controls, 8px on cards, 1px hairline borders (`border-slate-200`). Left-aligned layouts, dense information hierarchy.

### The 10-Stage Lifecycle Workflow
1. **FILE**: Guided intake with dispute-type specific questions, minimum acceptable outcome, and evidence upload. Optional narrative parsed for field pre-filling with mandatory user confirmation.
2. **INVITE**: Expiring respondent invitation token link; dev Outbox (`/dev/outbox`) previewing email/SMS notifications; 7-day countdown clock with reminder engine.
3. **RESPOND**: Respondent token portal with mock OTP; response options: accept in full, counter-offer, dispute with narrative & exhibits, or decline. Automatic timeout to "No response" state.
4. **CASE FILE**: Exhibit indexing (`C-1`, `C-2`, `R-1`, `R-2`), unified chronological event timeline, and editable Agreed vs. Disputed facts table.
5. **NEGOTIATE**: Structured offer ladder (refund, replacement, credit note, instalment plan), offer status tracking (pending, accepted, countered, expired), secure message thread, and transparent reference range explanation.
6. **MEDIATE**: Case manager assignment board, scheduling tools, private mediator notes (strict mediator-only RBAC), mediator proposals, and mandatory written override justifications.
7. **SETTLE**: Dynamic settlement agreement generation with clauses, obligations, and e-signatures via mock OTP.
8. **PERFORM**: Trackable obligations with due dates, fulfillment confirmation, and breach prompts.
9. **ESCALATE**: Formal referral bundle generation for consumer forum / arbitration.
10. **VERIFY**: Public `/verify` portal validating settlement certificate authenticity against the SHA-256 hash ledger.