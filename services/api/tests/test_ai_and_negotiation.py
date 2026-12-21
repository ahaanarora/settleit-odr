import pytest
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent.parent
sys.path.insert(0, str(ROOT))

from services.ai.nlp.ner_extractor import extract_entities
from services.ai.nlp.claim_classifier import ClaimClassifier
from services.ai.negotiation.engine import compute_nash_proposal_options
from services.ai.negotiation.evidence_scorer import calculate_evidence_score

def test_ner_entity_extraction():
    sample = "I ordered a 55-inch TV on 15 Oct 2026 under #OD-847291 for ₹42,999 from Samsung. The screen was broken upon arrival."
    entities = extract_entities(sample)

    assert "OD-847291" in entities["order_ids"]
    assert any(a["value"] == 42999.0 for a in entities["amounts"])
    assert "Samsung" in entities["parties"]
    assert any("broken" in t for t in entities["key_terms"])

def test_classifier_probabilities_and_labels():
    clf = ClaimClassifier()
    res = clf.predict("The washing machine leaks water from the drum and technician confirmed manufacturing defect")
    
    assert res["category"] == "defective_product"
    assert res["confidence"] >= 0.50
    assert len(res["all_scores"]) == 5
    assert sum(res["all_scores"].values()) == pytest.approx(1.0, rel=1e-2)

def test_negotiation_fairness_invariants():
    """
    Verifies mathematical negotiation invariants:
    1. Always generates exactly 3 proposals
    2. Fairness score is strictly bounded [0, 100]
    3. Utilities U_i, U_r are positive and bounded
    4. Higher evidence score improves claimant recovery ratio
    """
    # High evidence case
    props_high_ev = compute_nash_proposal_options(
        claim_amount=50000.0,
        currency="INR",
        legal_category="refund",
        evidence_score=0.90
    )
    assert len(props_high_ev) == 3

    # Low evidence case
    props_low_ev = compute_nash_proposal_options(
        claim_amount=50000.0,
        currency="INR",
        legal_category="refund",
        evidence_score=0.20
    )
    assert len(props_low_ev) == 3

    for p in props_high_ev + props_low_ev:
        assert 0.0 <= p["fairness_score"] <= 100.0
        assert p["initiator_utility"] >= 0.0
        assert p["respondent_utility"] >= 0.0
        assert len(p["reasoning_steps"]) >= 2
        assert "legal_basis" in p

    # Invariant: High evidence grants higher or equal restitution than low evidence
    assert props_high_ev[0]["amount"] >= props_low_ev[0]["amount"]

def test_evidence_scorer_heuristic():
    items = [
        {"category": "invoice", "sha256_hash": "a"*64},
        {"category": "diagnostic_report", "sha256_hash": "b"*64}
    ]
    res = calculate_evidence_score(items, narrative_text="Defect reported")
    assert res["score"] >= 0.60
    assert res["level"] in ["Moderate", "High"]
    assert len(res["factors"]) == 3
