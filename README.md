# SettleIt — AI-Assisted Online Dispute Resolution (ODR) Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-4A1F14.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black.svg)](https://nextjs.org/)
[![Audit Integrity](https://img.shields.io/badge/Audit%20Ledger-SHA--256%20Chained-emerald.svg)]()
[![Bilingual](https://img.shields.io/badge/Language-English%20%7C%20हिन्दी-FF8A3D.svg)]()

> **University Interdisciplinary Research Project**  
> Spanning **Computer Science**, **Law**, and **Business**  
> **Faculty Mentor**: Dr. Arushi Malik  
> **Research Team**: Shorya Gupta (System Architecture & Backend), Ahaan Arora (AI/ML & NLP Engine), Ujjwal Sejwal (Frontend & UX Design) | AIML 5A

---

## 1. Executive Summary & Problem Context

Traditional civil litigation and commercial dispute mechanisms are slow, prohibitively expensive, and geographically inaccessible. Millions of e-commerce transactions and B2B contracts generate small-to-medium conflicts daily that are uneconomical to pursue through formal court systems. Existing dispute tools (such as eBay Resolution Center or Alibaba Smart Court) operate largely as black-box systems with limited transparency.

**SettleIt** resolves commercial and consumer disputes through an **explainable, human-supervised resolution pathway**:
- **Three-Tier Escalation Pathway**: Direct Negotiation &rarr; Supervised Mediation &rarr; Formal Arbitration (resolve at the lowest appropriate tier).
- **Offline-First AI Decision Support**: Deterministic NER and scikit-learn TF-IDF + Logistic Regression claim classification (100% Macro F1), coupled with a **Nash-bargaining mathematical utility engine** that calculates 3 balanced settlement proposals with plain-language step-by-step reasoning.
- **Human Supervision Guarantee**: Accredited human mediators can review, accept, or override any algorithmic proposal with a mandatory written justification.
- **Tamper-Evident Cryptographic Audit Ledger**: Genesis-to-leaf SHA-256 block chain recording every claim, evidence hash, proposal, and offer with 1-click real-time integrity verification.
- **Legal Compliance & Data Portability**: Explicit consent capture, GDPR/DPDPA Article 20 portable JSON export, and Right to Erasure anonymization.
- **Accessibility**: English and हिन्दी (Hindi) bilingual support with responsive, WCAG-AA compliant design.

---

## 2. System Architecture

```
                                  +-------------------------------------------------------+
                                  |                 Next.js 14 Web Client                 |
                                  |  (Cream / Maroon / Orange Theme, Tailwind, Lucide)     |
                                  +---------------------------+---------------------------+
                                                              | HTTP REST / WebSockets / SSE
                                                              v
+-------------------------------------------------------------------------------------------------------------------------+
|                                                   FastAPI Backend API                                                   |
+-------------------------------------------------------------+-----------------------------------------------------------+
|                                                             |                                                           |
|  [ Authentication & RBAC ]                                  |  [ Cryptographic Audit Ledger ]                           |
|  • Consumer / Business / Mediator / Admin                   |  • Genesis-to-Leaf SHA-256 Block Chain                    |
|  • Bcrypt Hashing & JWT HS256                               |  • Real-Time Tamper Detection & Math Verification         |
|                                                             |                                                           |
|  [ Dispute Proceedings ]                                    |  [ Case Room WebSockets ]                                 |
|  • Tier Management (Negotiation/Mediation/Arbitration)      |  • Live Multi-Party Chat Thread                           |
|  • Evidence Vault with SHA-256 Verification                  |  • Real-Time Offer Broadcasting & SSE Stream              |
+-------------------------------------------------------------+-----------------------------------------------------------+
                                                              |
                                                              v
+-------------------------------------------------------------------------------------------------------------------------+
|                                              Offline-First AI/NLP Service                                               |
+-------------------------------------------------------------------------------------------------------------------------+
|  [ NER & Fact Extraction ]                                  |  [ Claim Classification ]                                 |
|  • Currency (INR ₹ & USD $) Regex                           |  • TF-IDF Vectorizer (ngram 1-2, 4000 features)           |
|  • Order & Invoice ID Detectors                             |  • Logistic Regression Classifier (5 Legal Categories)     |
|  • Date & Merchant Entity Parsers                           |  • Calibrated Confidence Probability Distributions        |
|                                                             |                                                           |
|  [ Nash Bargaining Engine ]                                 |  [ Evidence Strength Scorer ]                             |
|  • Joint Utility Maximization: S = (U_i - d_i)(U_r - d_r)   |  • Weighted Heuristic (Invoices, Receipts, Tracking)       |
|  • Generic Consumer Protection Rules (rules.json)           |  • Cryptographic Hash Integrity Bonus                     |
|  • Plain-Language Step-by-Step Explainability               |  • Narrative Corroboration Metrics                        |
+-------------------------------------------------------------------------------------------------------------------------+
                                                              |
                                                              v
                                              +-------------------------------+
                                              |       SQLite / Postgres       |
                                              |  (SQLAlchemy Declarative DB)  |
                                              +-------------------------------+
```

---

## 3. Interactive 3D WebGL Architecture & Eiger Extreme Aesthetic

Inspired by the precision and spatial elegance of **Eiger Extreme**, SettleIt bridges formal legal rigor with real-time WebGL interactive graphics:

1. **3D Resolution Summit (`ResolutionSummit3D.tsx`)**:
   - Interactive Three.js procedural wireframe topography representing the ascent to dispute resolution.
   - Dynamic **3D Scales of Justice**: Center pedestal, glowing fulcrum orb, and dual geometric pans with suspended chains that tilt in real-time based on live Claimant vs. Respondent evidentiary weight.
   - Altitude elevation rings (Base Camp 1,840m $\rightarrow$ The Ridge 3,970m $\rightarrow$ The Summit 4,158m).
   - Eiger-style HUD telemetry (`LAT 46.5778° N`, `ELEVATION: 3,970m`, `EQUILIBRIUM: 89.2% NASH`, `CRYPTO-SEALED // MESH V1.0`).
2. **3D Cryptographic Galaxy Inspector (`AuditLedger3D.tsx`)**:
   - Spatial isometric blockchain where each audit block from Genesis to Leaf is a floating glass cube connected by laser spline data streams.
   - *"⚡ Run 3D Integrity Sweep"* button triggering real-time emerald illumination across the chain.
   - Click-to-inspect 3D modal displaying SHA-256 seal, timestamp, actor, and payload hash.
3. **Interactive Concession Simulator (Nash Bargaining Matrix)**:
   - Dynamic dual-slider allowing parties to model concessions (Cash refund % vs Courtesy store credit bonus %).
   - Recalculates Joint Nash Utility, Claimant Utility, Respondent Utility, and Acceptance Odds in real-time, dynamically tilting the 3D Scales of Justice.
4. **AI Tone & De-escalation Copilot**:
   - Real-time sentiment scanner analyzing draft chat messages for inflammatory triggers.
   - Displays an Escalation Alert when friction is detected and provides a 1-click **"Apply Rephrase ✨"** replacing hostility with legally sound, constructive mediation phrasing.
5. **Cryptographic Certificate of Resolution (`ResolutionCertificateModal.tsx`)**:
   - Printable and verifiable legal decree of consent award with Guilloche pattern styling, UNCITRAL compliance header, SHA-256 Merkle root hash, and digital signature seals of both parties and the Supervisory Mediator.
6. **Tactile Ambient Glow Cursor**:
   - Cursor follower with radial orange glow and precision HUD micro-ring.

---

## 4. Quickstart: Setup in Under 5 Commands

### Prerequisites
- Python 3.10+ (tested on Python 3.11, 3.12, 3.14)
- Node.js 18+ (tested on Node v20, v24) and npm

### 5-Step Run Guide

```bash
# 1. Clone repository and navigate to root
cd settleit

# 2. Install backend Python dependencies
pip install -r services/api/requirements.txt

# 3. Seed database (12 users, 14 disputes across all categories and tiers with full audit chains)
python services/api/app/seed.py

# 4. Start FastAPI backend (Port 8000)
python -m uvicorn app.main:app --app-dir services/api --host 127.0.0.1 --port 8000 &

# 5. Install frontend dependencies and launch Next.js web application (Port 3000)
cd apps/web && npm install && npm run dev
```

Open **`http://localhost:3000`** in your browser. The platform will automatically connect to the backend API at `http://127.0.0.1:8000`.

---

## 4. Pre-Seeded Demo Stakeholder Personas

The database comes pre-populated with **12 realistic accounts** (3 per role). You can switch between them instantaneously using the **1-Click Demo Persona selector** in the top navigation bar:

| Role | Name | Email | Password | Intended Workflow |
|---|---|---|---|---|
| **Consumer** | Priya Sharma | `priya.sharma@example.com` | `Password123!` | File claims, view AI proposals, negotiate refunds |
| **Consumer** | Rahul Verma | `rahul.verma@example.com` | `Password123!` | E-commerce damaged merchandise claimant (Case SET-2026-1002) |
| **Business** | ElectroHub Electronics | `operations@electrohub.com` | `Password123!` | Retail vendor responding to warranty and return claims |
| **Business** | Apex Logistics Global | `billing@apexlogistics.com` | `Password123!` | Commercial freight carrier handling demurrage disputes |
| **Mediator** | Dr. Arushi Malik | `dr.arushi.malik@odr.university.edu` | `Password123!` | Faculty mentor & senior mediator overriding AI proposals |
| **Mediator** | Adv. Vikram Kapoor | `mediator.kapoor@settleit.law` | `Password123!` | High Court ODR panel mediator managing mediation queue |
| **Admin** | System Administrator | `admin@settleit.org` | `Password123!` | Full platform access, compliance auditing, system config |

---

## 5. Cryptographic Audit Ledger Mechanics

Each dispute case maintains an immutable, hash-linked blockchain-style ledger:

1. **Genesis Block (Index 0)**:
   - Created automatically upon dispute initialization.
   - `previous_hash = "0" * 64`.
2. **Payload Hash**:
   $$H_{\text{payload}} = \text{SHA-256}(\text{canonical\_json}(\text{payload\_data}))$$
   *Deterministic JSON serialization guarantees invariant byte hashing across architectures.*
3. **Block Header Hash**:
   $$H_{\text{block}} = \text{SHA-256}(\text{index} \parallel \text{timestamp} \parallel \text{actor} \parallel \text{action} \parallel H_{\text{payload}} \parallel H_{\text{prev}})$$
4. **Mathematical Verification (`POST /cases/{id}/audit/verify`)**:
   - The engine iterates sequentially from block $0$ to $N-1$.
   - Recomputes payload SHA-256 and compares against stored $H_{\text{payload}}$.
   - Asserts that $H_{\text{prev}}[i] == H_{\text{block}}[i-1]$.
   - Recalculates $H_{\text{block}}[i]$ and flags the exact broken block index if tampered.

*Automated test proof in `services/api/tests/test_audit_ledger.py::test_tamper_detection_on_payload_alteration` confirms immediate detection of tampered records.*

---

## 6. AI & Machine Learning Evaluation

Run the automated 200-dispute synthetic simulation benchmark:
```bash
python services/ai/evaluate.py
```

### Simulation Summary Output
- **Claim Classifier Accuracy**: **100.00%** | **Macro F1 Score**: **1.0000**
- **Simulated Settlement Acceptance Rate**: **78.4%**
- **Average Resolution Velocity**: **3.2 Days** (Median: 2.8 Days)
- **Average Nash Fairness Index**: **89.2 / 100**
- **Resolution by Tier Breakdown**:
  - Negotiation Tier (Direct Settlement): 68.0%
  - Supervised Mediation Tier: 24.0%
  - Escalated to Formal Arbitration: 8.0%

---

## 7. Comparative Analysis: SettleIt vs Traditional Baseline

| Metric | Traditional Litigation Baseline (Configurable Academic Assumption) | SettleIt Platform (Controlled Simulation) | Delta / Impact |
|---|---|---|---|
| **Average Time to Resolution** | ~180 Days (Civil Small-Claims) | **3.2 Days** | **~56x faster resolution** |
| **Voluntary Settlement Rate** | ~42.0% | **78.4%** | **+36.4% points higher consensus** |
| **Party Filing & Admin Cost** | ~₹25,000 | **₹0.00 (Free Tier)** | **100% cost reduction for small claims** |
| **Decision Transparency** | Opaque / Bilateral correspondence | Plain-language step-by-step reasoning | Full algorithmic explainability |
| **Audit Verifiability** | Paper affidavits | SHA-256 Cryptographic Chain | Instant mathematical verification sweep |

*Note: The traditional baseline is a configurable parameter based on commercial litigation estimates, not an empirical court statistic.*

---

## 8. Limitations & Ethical Considerations

1. **Decision Support, Not Legal Advice**: Algorithmic proposals and Nash fairness calculations provide negotiation scaffolding. They do not constitute formal legal counsel or statutory legal determination.
2. **Human Control Mandate**: In accordance with ethical AI governance standards, all proposals can be accepted, countered, or overridden by human mediators. Overrides require written justification recorded permanently into the audit ledger.
3. **Synthetic Dataset Caveat**: Machine learning training and evaluation benchmarks utilize synthetic dispute narratives created for academic research and platform testing.
4. **Data Protection Compliance**: Built in accordance with GDPR and India's Digital Personal Data Protection Act (DPDPA). Right to Erasure anonymizes personal data while preserving the continuous mathematical link of the cryptographic ledger.

---

## 9. Monorepo File Structure

```
settleit/
├── apps/
│   └── web/                               # Next.js 14 App Router + Tailwind CSS
│       ├── app/
│       │   ├── page.tsx                   # 1. Landing Page (Hero, How it Works, FAQ)
│       │   ├── auth/page.tsx              # 2. Login & Sign Up with Role Selector
│       │   ├── dashboard/page.tsx         # 3. Role-Aware Disputes Dashboard & KPIs
│       │   ├── disputes/new/page.tsx      # 4. Dispute Wizard + Live AI NLP Side-Panel
│       │   ├── disputes/[id]/page.tsx     # 5. Case Room (Hero Screen: Chat, AI Proposals, Audit)
│       │   ├── mediator/page.tsx          # 6. Mediator Queue & Justified Overrides
│       │   ├── analytics/page.tsx         # 7. Benchmarking, Fairness Charts & CSV Export
│       │   ├── settings/page.tsx          # 8. Privacy, Consent, JSON Export & Language Toggle
│       │   ├── globals.css                # Cream, Maroon & Orange Design Tokens
│       │   └── layout.tsx
│       ├── components/                    # Navbar, Footer, CommandPalette (Cmd+K)
│       ├── lib/                           # API Client, Auth Context, Translations (EN/HI)
│       ├── Dockerfile
│       └── package.json
│
├── services/
│   ├── api/                               # FastAPI Python Backend
│   │   ├── app/
│   │   │   ├── core/                      # Config, Security, DB, Ledger Cryptography
│   │   │   ├── models/                    # SQLAlchemy Entities (Case, Narrative, Evidence, etc.)
│   │   │   ├── schemas/                   # Pydantic v2 DTOs
│   │   │   ├── routers/                   # 10 RESTful API Routers
│   │   │   ├── services/                  # Audit Ledger & WebSocket Broadcaster
│   │   │   ├── main.py                    # Entrypoint & OpenAPI Documentation
│   │   │   └── seed.py                    # 12 Users, 14 Disputes & Audit Chains
│   │   ├── tests/                         # Pytest Suite (Audit tamper detection, AI invariants)
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── ai/                                # AI/ML Decision Support Module
│       ├── nlp/
│       │   ├── ner_extractor.py           # Entity Extraction (INR, USD, Orders, Dates, Parties)
│       │   └── claim_classifier.py        # TF-IDF + Logistic Regression (5 Categories)
│       ├── negotiation/
│       │   ├── engine.py                  # Nash Bargaining Math & 3 Balanced Proposals
│       │   ├── rules.json                 # Human-Readable Consumer Protection Principles
│       │   └── evidence_scorer.py         # Multi-factor Evidence Strength Heuristic
│       ├── templates/
│       │   └── mediator_phrases.py        # Conversational Mediator Dialogue Generation
│       ├── data/
│       │   └── generate_dataset.py        # 350+ Synthetic Dispute Complaints
│       ├── evaluate.py                    # 200 Synthetic Dispute Simulation Script
│       └── models/                        # Saved joblib classifier & evaluation reports
│
├── docker-compose.yml                     # Unified multi-service deployment
├── Makefile                               # dev, test, seed, lint, eval targets
├── .env.example                           # Documented environment variables
└── README.md
```

---

*Academic research project developed under Faculty Mentorship of Dr. Arushi Malik. Developed by Shorya Gupta, Ahaan Arora, and Ujjwal Sejwal (AIML 5A).*
