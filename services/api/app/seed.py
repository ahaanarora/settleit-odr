import os
import sys
import hashlib
from datetime import datetime, timezone, timedelta
from pathlib import Path

# Add services/api and root to python path
API_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = API_DIR.parent.parent
sys.path.insert(0, str(API_DIR))
sys.path.insert(0, str(ROOT_DIR))

from app.core.database import Base, engine, SessionLocal
from app.core.security import hash_password
from app.models.entities import User, Case, Narrative, Evidence, SettlementProposal, Message, AuditBlock
from app.core.ledger import hash_payload, compute_block_hash
from services.ai.nlp.ner_extractor import extract_entities
from services.ai.nlp.claim_classifier import classifier
from services.ai.negotiation.engine import compute_nash_proposal_options

def seed_database():
    print("Re-creating clean database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    print("Seeding 12 users (3 per role: Consumer, Business, Mediator, Admin)...")
    pwd_hash = hash_password("Password123!")

    users_data = [
        # Consumers
        {"id": "usr-c1", "email": "priya.sharma@example.com", "name": "Priya Sharma", "role": "consumer", "org": None, "phone": "+91 98765 43210"},
        {"id": "usr-c2", "email": "rahul.verma@example.com", "name": "Rahul Verma", "role": "consumer", "org": None, "phone": "+91 98111 22334"},
        {"id": "usr-c3", "email": "ananya.iyer@example.com", "name": "Ananya Iyer", "role": "consumer", "org": None, "phone": "+91 97222 33445"},
        # Businesses
        {"id": "usr-b1", "email": "operations@electrohub.com", "name": "ElectroHub Electronics Ltd", "role": "business", "org": "ElectroHub India", "phone": "+91 11 4455 6677"},
        {"id": "usr-b2", "email": "support@novatextiles.in", "name": "Nova Textiles Pvt Ltd", "role": "business", "org": "Nova Group", "phone": "+91 22 3344 5566"},
        {"id": "usr-b3", "email": "billing@apexlogistics.com", "name": "Apex Logistics Global", "role": "business", "org": "Apex Freight", "phone": "+91 80 5566 7788"},
        # Mediators
        {"id": "usr-m1", "email": "mediator.kapoor@settleit.law", "name": "Advocate Vikram Kapoor", "role": "mediator", "org": "Delhi High Court Bar ODR Panel", "phone": "+91 99000 11223"},
        {"id": "usr-m2", "email": "dr.arushi.malik@odr.university.edu", "name": "Dr. Arushi Malik", "role": "mediator", "org": "Centre for Alternative Dispute Resolution", "phone": "+91 98999 55443"},
        {"id": "usr-m3", "email": "mediator.mehta@settleit.law", "name": "Sunita Mehta", "role": "mediator", "org": "National Mediation Institute", "phone": "+91 97888 66778"},
        # Admins
        {"id": "usr-a1", "email": "admin@settleit.org", "name": "System Administrator", "role": "admin", "org": "SettleIt Platform Ops", "phone": "+91 11 0000 1111"},
        {"id": "usr-a2", "email": "shorya.gupta@student.uni.edu", "name": "Shorya Gupta", "role": "admin", "org": "AIML ODR Research Group", "phone": "+91 98700 12345"},
        {"id": "usr-a3", "email": "compliance@settleit.org", "name": "Auditor Sarah Jenkins", "role": "admin", "org": "ODR Regulatory & Ethics Commission", "phone": "+91 98700 54321"},
    ]

    users_map = {}
    for u in users_data:
        user = User(
            id=u["id"],
            email=u["email"],
            hashed_password=pwd_hash,
            full_name=u["name"],
            role=u["role"],
            organization=u["org"],
            phone=u["phone"],
            consent_data_processing=True,
            consent_ai_assistance=True
        )
        db.add(user)
        users_map[u["id"]] = user
    db.commit()

    print("Seeding 14 realistic disputes across 5 categories and 3 tiers with audit chains...")

    disputes_seed_data = [
        # 1. REFUND - Negotiation Tier - Open
        {
            "id": "case-01",
            "number": "SET-2026-1001",
            "title": "Flight Cancellation Refund Withheld Following Carrier Grounding",
            "category": "refund",
            "tier": "negotiation",
            "status": "open",
            "initiator_id": "usr-c1",
            "respondent_id": "usr-b1",
            "amount": 18450.0,
            "currency": "INR",
            "narrative_init": "I booked tickets on flight 6E-802 for 15 October 2026 under PNR #IND-98421. The airline cancelled due to technical grounding. They charged ₹18,450 to my credit card but refused cash refund, issuing only an expiring travel voucher that I cannot use.",
            "narrative_resp": "We understand customer frustration, however ticket booking conditions state that carrier-initiated cancellations offer travel credit vouchers or rescheduled flights within 6 months.",
            "evidence": [
                {"name": "booking_confirmation_pnr98421.pdf", "cat": "receipt", "size": 245000, "hash": "a1f8e4c7b2a9d8e7f6c5b4a3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4e3"},
                {"name": "cancellation_sms_screenshot.png", "cat": "chat_log", "size": 182000, "hash": "c2b3a4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3"}
            ]
        },
        # 2. DEFECTIVE_PRODUCT - Mediation Tier - Supervised Review
        {
            "id": "case-02",
            "number": "SET-2026-1002",
            "title": "Unboxing Damage: 55-inch QLED Smart TV Display Panel Shattered",
            "category": "defective_product",
            "tier": "mediation",
            "status": "under_review",
            "initiator_id": "usr-c2",
            "respondent_id": "usr-b1",
            "amount": 42999.0,
            "currency": "INR",
            "narrative_init": "Received television order #OD-847291 on 28 October 2026. The outer packaging was dented. When unboxing with technician present, the internal LED matrix was cracked and showed no display on power up.",
            "narrative_resp": "Customer accepted the delivery without noting packaging transit damage on the courier delivery run sheet. Outer cardboard showed only superficial creasing according to delivery driver.",
            "evidence": [
                {"name": "tv_shattered_panel_photo.jpg", "cat": "photo", "size": 3120000, "hash": "f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3"},
                {"name": "service_technician_inspection_sheet.pdf", "cat": "diagnostic_report", "size": 415000, "hash": "e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8"}
            ]
        },
        # 3. NON_DELIVERY - Negotiation Tier - Settlement Proposed
        {
            "id": "case-03",
            "number": "SET-2026-1003",
            "title": "Festive Gift Hamper Consignment Never Delivered Despite Tracking Completion",
            "category": "non_delivery",
            "tier": "negotiation",
            "status": "settlement_proposed",
            "initiator_id": "usr-c3",
            "respondent_id": "usr-b3",
            "amount": 9500.0,
            "currency": "INR",
            "narrative_init": "Ordered Diwali gift boxes #ORD-77412 costing ₹9,500 on 12 October 2026. Delivery tracking shows 'Delivered at front desk' but our society security register and CCTV show no courier vehicle arrived.",
            "narrative_resp": "Courier driver marked delivered. We are investigating GPS coordinates of the driver at delivery timestamp with our regional dispatch hub.",
            "evidence": [
                {"name": "society_cctv_log_oct12.pdf", "cat": "tracking_doc", "size": 650000, "hash": "d1c2b3a4f5e6d7c8b9a0f1e2d3c4b5a6f7e8d9c0b1a2f3e4d5c6b7a8f9e0d1c2"}
            ]
        },
        # 4. SERVICE_QUALITY - Arbitration Tier - Escalated
        {
            "id": "case-04",
            "number": "SET-2026-1004",
            "title": "Modular Kitchen Carpentry Substandard & Non-Compliant with CAD Agreement",
            "category": "service_quality",
            "tier": "arbitration",
            "status": "escalated",
            "initiator_id": "usr-c1",
            "respondent_id": "usr-b2",
            "amount": 145000.0,
            "currency": "INR",
            "narrative_init": "Contracted custom kitchen under agreement #CTR-2026-09 for ₹145,000. Cabinets are misaligned, drawers jam, and contractor substituted commercial MDF instead of waterproof marine ply as promised in agreement.",
            "narrative_resp": "Client made multiple change requests during carpentry framing. Delays and finish variance resulted from claimant's unapproved alteration of tile backsplashes.",
            "evidence": [
                {"name": "signed_contract_kitchen_specs.pdf", "cat": "contract", "size": 1250000, "hash": "b5a6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6"},
                {"name": "cabinet_alignment_defect_video.mp4", "cat": "video", "size": 8900000, "hash": "7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b"}
            ]
        },
        # 5. B2B_INVOICE - Mediation Tier - Resolved
        {
            "id": "case-05",
            "number": "SET-2026-1005",
            "title": "Industrial Valve Shipment Net-30 Invoice Withheld for 90+ Days",
            "category": "b2b_invoice",
            "tier": "mediation",
            "status": "resolved",
            "initiator_id": "usr-b2",
            "respondent_id": "usr-b1",
            "amount": 320000.0,
            "currency": "INR",
            "narrative_init": "Supplied 200 precision industrial check valves under PO #PO-90412. Delivery accepted on 10 August 2026 with clean inspection receipt. Invoice #INV-5512 for ₹320,000 has remained unpaid for 90 days past Net-30 terms.",
            "narrative_resp": "Client QA detected minor packaging corrosion on batch 3. We withheld payment awaiting formal inspection sign-off from our plant engineer.",
            "evidence": [
                {"name": "delivery_challan_signed_aug10.pdf", "cat": "invoice", "size": 820000, "hash": "9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e"},
                {"name": "master_purchase_agreement.pdf", "cat": "contract", "size": 2100000, "hash": "3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d"}
            ]
        },
        # 6. REFUND - Negotiation Tier - Resolved
        {
            "id": "case-06",
            "number": "SET-2026-1006",
            "title": "Double Credit Card Charge for Enterprise Software Subscription Renewal",
            "category": "refund",
            "tier": "negotiation",
            "status": "resolved",
            "initiator_id": "usr-b3",
            "respondent_id": "usr-b2",
            "amount": 36000.0,
            "currency": "INR",
            "narrative_init": "Our corporate credit card was billed twice for SaaS subscription renewal #TXN-48201 on 1 September 2026. Duplicate charge of ₹36,000 confirmed by HDFC Bank statement.",
            "narrative_resp": "Payment gateway sync delay caused simultaneous webhook execution. Merchant accounting acknowledges duplicate and is processing reversal.",
            "evidence": [
                {"name": "hdfc_bank_statement_sept2026.pdf", "cat": "receipt", "size": 430000, "hash": "2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b"}
            ]
        },
        # 7. DEFECTIVE_PRODUCT - Negotiation Tier - Open
        {
            "id": "case-07",
            "number": "SET-2026-1007",
            "title": "Electric Scooter Rapid Motor Overheating and Battery Drain Within Week 1",
            "category": "defective_product",
            "tier": "negotiation",
            "status": "open",
            "initiator_id": "usr-c2",
            "respondent_id": "usr-b1",
            "amount": 89000.0,
            "currency": "INR",
            "narrative_init": "Purchased EV scooter #EV-2026-441 on 5 November 2026 for ₹89,000. After 15km of city driving, motor warning indicator illuminates and battery drains from 80% to 5% instantly.",
            "narrative_resp": "Vehicle telematics indicate normal battery thermal cycling. We offered a complimentary software firmware calibration at our local dealership.",
            "evidence": [
                {"name": "dashboard_error_code_log.png", "cat": "photo", "size": 950000, "hash": "6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a"}
            ]
        },
        # 8. B2B_INVOICE - Negotiation Tier - Open
        {
            "id": "case-08",
            "number": "SET-2026-1008",
            "title": "Freight Forwarding Demurrage Billing Discrepancy for Nhava Sheva Port Cargo",
            "category": "b2b_invoice",
            "tier": "negotiation",
            "status": "open",
            "initiator_id": "usr-b1",
            "respondent_id": "usr-b3",
            "amount": 78500.0,
            "currency": "INR",
            "narrative_init": "Apex Logistics billed ₹78,500 container port demurrage on invoice #INV-9921. Container release was delayed due to carrier clerical error in maritime Bill of Lading, not our clearing agent.",
            "narrative_resp": "Port terminal tariffs accrued strictly according to port trust regulatory schedules irrespective of document processing timelines.",
            "evidence": [
                {"name": "customs_bill_of_lading_annotated.pdf", "cat": "tracking_doc", "size": 1100000, "hash": "8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c"}
            ]
        },
        # 9. SERVICE_QUALITY - Mediation Tier - Under Review
        {
            "id": "case-09",
            "number": "SET-2026-1009",
            "title": "Corporate Conference Audiovisual & Webcast Failure During Keynote",
            "category": "service_quality",
            "tier": "mediation",
            "status": "under_review",
            "initiator_id": "usr-b2",
            "respondent_id": "usr-b1",
            "amount": 65000.0,
            "currency": "INR",
            "narrative_init": "AV crew contracted for ₹65,000 under order #AV-4011 experienced complete audio feedback screech and 45-minute live webcast blackout during CEO keynote.",
            "narrative_resp": "Venue electrical supply suffered localized brownouts causing server reboots beyond our technician's control.",
            "evidence": [
                {"name": "conference_incident_report.pdf", "cat": "diagnostic_report", "size": 520000, "hash": "5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b"}
            ]
        },
        # 10. NON_DELIVERY - Mediation Tier - Open
        {
            "id": "case-10",
            "number": "SET-2026-1010",
            "title": "Designer Wedding Wardrobe Parcel Dispatched via Courier Lost in Sorting Hub",
            "category": "non_delivery",
            "tier": "mediation",
            "status": "open",
            "initiator_id": "usr-c3",
            "respondent_id": "usr-b3",
            "amount": 54000.0,
            "currency": "INR",
            "narrative_init": "Purchased silk bridal lehenga #ORD-55912 on 20 September 2026 for ₹54,000. AWB tracking has shown 'Hub in-scan' at Bhiwandi terminal for 32 days.",
            "narrative_resp": "Carrier internal tracer confirmed lost consignment status on 24 October. Escalated to commercial cargo insurance underwriter.",
            "evidence": [
                {"name": "courier_awb_lost_declaration.pdf", "cat": "tracking_doc", "size": 470000, "hash": "1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f"}
            ]
        },
        # 11. REFUND - Negotiation Tier - Settlement Proposed
        {
            "id": "case-11",
            "number": "SET-2026-1011",
            "title": "Gym Membership Annual Advance Unrefunded After Facility Sudden Closure",
            "category": "refund",
            "tier": "negotiation",
            "status": "settlement_proposed",
            "initiator_id": "usr-c1",
            "respondent_id": "usr-b2",
            "amount": 22000.0,
            "currency": "INR",
            "narrative_init": "Paid 1-year advance membership ₹22,000 on invoice #GYM-8812. 6 weeks later gym closed for renovation indefinitely with zero refund offered.",
            "narrative_resp": "Facility is offering transfer of active membership period to our affiliate branch 4km away once operational.",
            "evidence": [
                {"name": "membership_payment_slip.jpg", "cat": "receipt", "size": 390000, "hash": "4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c"}
            ]
        },
        # 12. DEFECTIVE_PRODUCT - Mediation Tier - Mediator Override (Showcase feature!)
        {
            "id": "case-12",
            "number": "SET-2026-1012",
            "title": "Commercial Bakery Spiral Mixer Motor Burnout on Day 3 of Operation",
            "category": "defective_product",
            "tier": "mediation",
            "status": "settlement_proposed",
            "initiator_id": "usr-b1",
            "respondent_id": "usr-b2",
            "amount": 165000.0,
            "currency": "INR",
            "narrative_init": "Installed commercial spiral dough mixer #MIX-1092 costing ₹165,000 for our central bakery. On day 3, 3-phase gearbox seized and electrical winding burned out under half-rated load.",
            "narrative_resp": "Our field inspection indicated possible phase voltage imbalance in client bakery distribution panel, though motor overload relay did not trip.",
            "evidence": [
                {"name": "motor_diagnostic_winding_burn.pdf", "cat": "diagnostic_report", "size": 1400000, "hash": "3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b"}
            ]
        },
        # 13. B2B_INVOICE - Arbitration Tier - Escalated
        {
            "id": "case-13",
            "number": "SET-2026-1013",
            "title": "Milestone Dispute on Enterprise ERP Migration Contract Deliverables",
            "category": "b2b_invoice",
            "tier": "arbitration",
            "status": "escalated",
            "initiator_id": "usr-b3",
            "respondent_id": "usr-b1",
            "amount": 480000.0,
            "currency": "INR",
            "narrative_init": "Completed Milestone 3 (Data Lake Ingestion & User Acceptance Testing) under contract #ERP-2026. Client signed UAT sign-off certificate on 15 September but has frozen invoice payment of ₹480,000.",
            "narrative_resp": "Post-deployment audit revealed critical query latency regressions on reporting microservices that required internal DevOps intervention.",
            "evidence": [
                {"name": "signed_uat_signoff_certificate.pdf", "cat": "contract", "size": 950000, "hash": "2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a"}
            ]
        },
        # 14. SERVICE_QUALITY - Negotiation Tier - Resolved
        {
            "id": "case-14",
            "number": "SET-2026-1014",
            "title": "Defective Commercial Waterproofing Membrane Causing Basement Inundation",
            "category": "service_quality",
            "tier": "negotiation",
            "status": "resolved",
            "initiator_id": "usr-b2",
            "respondent_id": "usr-b1",
            "amount": 92000.0,
            "currency": "INR",
            "narrative_init": "Waterproofing contractor applied crystalline membrane under job #WP-3301. First monsoon rain caused 4 inches of groundwater seepage in inventory storage basement.",
            "narrative_resp": "Contractor performed pressure injection grouting on 10 October and agreed to 50% invoice adjustment plus 5-year warranty bond.",
            "evidence": [
                {"name": "basement_water_seepage_photographs.pdf", "cat": "photo", "size": 2800000, "hash": "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b"}
            ]
        }
    ]

    for d_idx, d in enumerate(disputes_seed_data):
        init_user = users_map[d["initiator_id"]]
        resp_user = users_map[d["respondent_id"]]
        
        # Calculate resolution values if resolved
        res_amt = d["amount"] * 0.85 if d["status"] == "resolved" else None
        
        case_created_time = datetime.now(timezone.utc) - timedelta(days=14 - d_idx, hours=4)
        
        cat_to_dtype = {
            "refund": "refund_refusal",
            "defective_product": "defective_goods",
            "non_delivery": "non_delivery",
            "service_quality": "poor_service",
            "b2b_invoice": "unpaid_invoices",
        }
        case = Case(
            id=d["id"],
            case_number=d["number"],
            title=d["title"],
            description=d["narrative_init"][:200] + "...",
            legal_category=d["category"],
            dispute_type=cat_to_dtype.get(d["category"], "refund_refusal"),
            tier=d["tier"],
            status=d["status"],
            initiator_id=d["initiator_id"],
            respondent_id=d["respondent_id"],
            respondent_name=resp_user.full_name,
            respondent_email=resp_user.email,
            claim_amount=d["amount"],
            currency=d["currency"],
            resolution_amount=res_amt,
            requires_mediator_review=(d["tier"] in ["mediation", "arbitration"] or d["id"] == "case-12"),
            created_at=case_created_time,
            updated_at=datetime.now(timezone.utc),
            resolved_at=datetime.now(timezone.utc) if d["status"] == "resolved" else None
        )
        db.add(case)
        db.commit()

        # Build Cryptographic Audit Chain for this case
        block_idx = 0
        prev_hash = "0" * 64

        def add_block(actor_id, actor_role, action, payload, block_time):
            nonlocal block_idx, prev_hash
            ts = block_time.isoformat()
            p_hash = hash_payload(payload)
            b_hash = compute_block_hash(
                block_index=block_idx,
                timestamp=ts,
                actor_id=str(actor_id),
                actor_role=actor_role,
                action=action,
                payload_hash=p_hash,
                previous_hash=prev_hash
            )
            blk = AuditBlock(
                case_id=case.id,
                block_index=block_idx,
                timestamp=ts,
                actor_id=str(actor_id),
                actor_role=actor_role,
                action=action,
                payload_data=payload,
                payload_hash=p_hash,
                previous_hash=prev_hash,
                block_hash=b_hash
            )
            db.add(blk)
            db.commit()
            prev_hash = b_hash
            block_idx += 1
            return blk

        # Block 0: Genesis - Case Created
        add_block(
            actor_id=init_user.id,
            actor_role=init_user.role,
            action="CASE_CREATED",
            payload={
                "case_number": case.case_number,
                "title": case.title,
                "claim_amount": case.claim_amount,
                "currency": case.currency,
                "legal_category": case.legal_category
            },
            block_time=case_created_time
        )

        # Block 1: Initiator Narrative
        init_entities = extract_entities(d["narrative_init"])
        init_clf = classifier.predict(d["narrative_init"])
        nar_init = Narrative(
            case_id=case.id,
            party_role="initiator",
            submitted_by=init_user.id,
            narrative_text=d["narrative_init"],
            stated_goal="Full settlement and prompt restitution",
            extracted_entities=init_entities,
            predicted_category=init_clf["category"],
            confidence_score=init_clf["confidence"],
            created_at=case_created_time + timedelta(minutes=5)
        )
        db.add(nar_init)
        db.commit()

        add_block(
            actor_id=init_user.id,
            actor_role=init_user.role,
            action="NARRATIVE_SUBMITTED",
            payload={
                "party_role": "initiator",
                "extracted_entities": init_entities,
                "predicted_category": init_clf["category"],
                "confidence": init_clf["confidence"]
            },
            block_time=case_created_time + timedelta(minutes=5)
        )

        # Block 2 & 3: Evidence files
        ev_items = []
        for e_idx, e in enumerate(d.get("evidence", [])):
            ev_model = Evidence(
                case_id=case.id,
                uploaded_by=init_user.id,
                file_name=e["name"],
                file_type="application/pdf" if e["name"].endswith(".pdf") else "image/jpeg",
                file_size=e["size"],
                sha256_hash=e["hash"],
                storage_path=f"storage/evidence/{case.id}/{e['hash'][:12]}_{e['name']}",
                category=e["cat"],
                evidence_weight=0.35,
                created_at=case_created_time + timedelta(minutes=10 + e_idx*2)
            )
            db.add(ev_model)
            db.commit()
            ev_items.append(ev_model)

            add_block(
                actor_id=init_user.id,
                actor_role=init_user.role,
                action="EVIDENCE_UPLOADED",
                payload={
                    "evidence_id": ev_model.id,
                    "file_name": e["name"],
                    "sha256_hash": e["hash"],
                    "category": e["cat"],
                    "size_bytes": e["size"]
                },
                block_time=case_created_time + timedelta(minutes=10 + e_idx*2)
            )

        # Block 4: Respondent Narrative
        resp_entities = extract_entities(d["narrative_resp"])
        nar_resp = Narrative(
            case_id=case.id,
            party_role="respondent",
            submitted_by=resp_user.id,
            narrative_text=d["narrative_resp"],
            stated_goal="Mutual compromise and waiver of penalties",
            extracted_entities=resp_entities,
            predicted_category=init_clf["category"],
            confidence_score=init_clf["confidence"],
            created_at=case_created_time + timedelta(hours=2)
        )
        db.add(nar_resp)
        db.commit()

        add_block(
            actor_id=resp_user.id,
            actor_role=resp_user.role,
            action="NARRATIVE_SUBMITTED",
            payload={
                "party_role": "respondent",
                "extracted_entities": resp_entities
            },
            block_time=case_created_time + timedelta(hours=2)
        )

        # Block 5: Generate AI Nash Proposals
        nash_proposals = compute_nash_proposal_options(
            claim_amount=case.claim_amount,
            currency=case.currency,
            legal_category=case.legal_category,
            evidence_score=0.72
        )

        created_props = []
        for p in nash_proposals:
            prop = SettlementProposal(
                case_id=case.id,
                proposal_type=p["proposal_type"],
                title=p["title"],
                amount=p["amount"],
                currency=p["currency"],
                terms=p["terms"],
                initiator_utility=p["initiator_utility"],
                respondent_utility=p["respondent_utility"],
                fairness_score=p["fairness_score"],
                reasoning_steps=p["reasoning_steps"],
                legal_basis=p["legal_basis"],
                status="accepted" if (case.status == "resolved" and p == nash_proposals[0]) else "proposed",
                created_at=case_created_time + timedelta(hours=3)
            )
            db.add(prop)
            created_props.append(prop)
        db.commit()

        if case.status == "resolved":
            case.accepted_proposal_id = created_props[0].id

        add_block(
            actor_id="AI_ENGINE",
            actor_role="ai_mediator",
            action="AI_PROPOSALS_GENERATED",
            payload={
                "proposal_count": len(created_props),
                "options": [
                    {"title": p.title, "amount": p.amount, "fairness": p.fairness_score}
                    for p in created_props
                ]
            },
            block_time=case_created_time + timedelta(hours=3)
        )

        # Messages thread
        msg1 = Message(
            case_id=case.id,
            sender_id=None,
            sender_name="SettleIt AI Mediator",
            sender_role="ai_mediator",
            content=f"Welcome {init_user.full_name} and {resp_user.full_name} to the SettleIt Case Room. I have synthesized your statements and generated 3 balanced settlement options grounded in commercial fairness standards.",
            created_at=case_created_time + timedelta(hours=3, minutes=1)
        )
        msg2 = Message(
            case_id=case.id,
            sender_id=init_user.id,
            sender_name=init_user.full_name,
            sender_role=init_user.role,
            content=f"Hello. We are seeking a swift and equitable closure for '{case.title}'. Our documentation is fully attached.",
            created_at=case_created_time + timedelta(hours=3, minutes=15)
        )
        msg3 = Message(
            case_id=case.id,
            sender_id=resp_user.id,
            sender_name=resp_user.full_name,
            sender_role=resp_user.role,
            content="Thank you. We have reviewed the initial terms and are ready to examine the proposed options.",
            created_at=case_created_time + timedelta(hours=4)
        )
        db.add_all([msg1, msg2, msg3])
        db.commit()

        # If Case 12: Showcase Mediator Override feature!
        if case.id == "case-12":
            override_prop = SettlementProposal(
                case_id=case.id,
                proposal_type="custom_settlement",
                title="Supervised Mediator Compromise: Warranty Re-wind & 50% Restitution",
                amount=82500.0,
                currency="INR",
                terms="Vendor provides brand new heavy-duty replacement motor with reinforced phase insulation, plus ₹82,500 reimbursement for commercial downtime.",
                initiator_utility=0.90,
                respondent_utility=0.85,
                fairness_score=94.0,
                reasoning_steps=[
                    "Mediated determination by Dr. Arushi Malik (Centre for ADR).",
                    "Independent electrical diagnostic verified manufacturer stator insulation failure under ordinary bakery load.",
                    "Written Justification: The commercial downtime loss warrants financial credit while immediate motor replacement restores bakery production capability."
                ],
                legal_basis="Mediated Accord under Implied Warranty of Fitness for Purpose",
                is_human_override=True,
                override_mediator_id="usr-m2",
                override_justification="Technical inspection confirms stator insulation failure. Balancing 50% monetary compensation with expedited motor replacement ensures complete commercial fairness.",
                status="proposed",
                created_at=case_created_time + timedelta(hours=6)
            )
            db.add(override_prop)
            db.commit()

            add_block(
                actor_id="usr-m2",
                actor_role="mediator",
                action="MEDIATOR_OVERRIDE",
                payload={
                    "proposal_id": override_prop.id,
                    "mediator_name": "Dr. Arushi Malik",
                    "amount": 82500.0,
                    "justification": override_prop.override_justification
                },
                block_time=case_created_time + timedelta(hours=6)
            )

        # If resolved: Add OFFER_ACCEPTED audit block
        if case.status == "resolved":
            add_block(
                actor_id=resp_user.id,
                actor_role=resp_user.role,
                action="OFFER_ACCEPTED",
                payload={
                    "proposal_id": created_props[0].id,
                    "title": created_props[0].title,
                    "settlement_amount": created_props[0].amount,
                    "accepted_by": resp_user.full_name
                },
                block_time=case_created_time + timedelta(days=2)
            )
            msg_res = Message(
                case_id=case.id,
                sender_id=None,
                sender_name="SettleIt Resolution Sentinel",
                sender_role="system",
                content=f"Settlement accepted by {resp_user.full_name}. Agreement reached on '{created_props[0].title}' for {case.currency} {created_props[0].amount:,.2f}.",
                created_at=case_created_time + timedelta(days=2)
            )
            db.add(msg_res)
            db.commit()

        # If escalated: Add TIER_ESCALATED block
        if case.tier in ["mediation", "arbitration"]:
            add_block(
                actor_id=init_user.id,
                actor_role=init_user.role,
                action="TIER_ESCALATED",
                payload={
                    "escalated_to_tier": case.tier,
                    "reason": "Direct negotiation stalled on financial variance. Human supervisory intervention requested."
                },
                block_time=case_created_time + timedelta(hours=5)
            )

    print("Seed complete! 12 Users, 14 Dispute Cases across all tiers & categories, and complete SHA-256 audit chains created.")
    db.close()

if __name__ == "__main__":
    seed_database()
