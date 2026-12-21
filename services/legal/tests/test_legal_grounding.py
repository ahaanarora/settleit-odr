"""
Automated Unit Tests for Legal Grounding & Statutory Citation Verification
Verifies strict prohibition of hallucinated legal sections.
"""

import pytest
from services.legal.grounding import (
    validate_legal_grounding,
    extract_citations,
    CitationGroundingError
)
from services.legal.retriever import LegalRetriever

@pytest.fixture
def sample_retrieved():
    return [
        {
            "id": "cpa_2019_sec_2_47",
            "act": "Consumer Protection Act",
            "year": 2019,
            "section_number": "2(47)",
            "heading": "Unfair trade practice"
        },
        {
            "id": "cpa_2019_sec_35",
            "act": "Consumer Protection Act",
            "year": 2019,
            "section_number": "35",
            "heading": "Manner in which complaint shall be made"
        },
        {
            "id": "ecommerce_2020_rule_7",
            "act": "Consumer Protection (E-Commerce) Rules",
            "year": 2020,
            "section_number": "Rule 7",
            "heading": "Duties with respect to refund"
        }
    ]

def test_extract_citations():
    text = "Under Section 2(47) and Section 35, along with Rule 7, the respondent is obligated."
    cits = extract_citations(text)
    assert "2(47)" in cits
    assert "35" in cits
    assert "7" in cits

def test_grounded_citation_passes(sample_retrieved):
    text = "The refusal to refund within 30 days is an unfair practice under Section 2(47) and Rule 7."
    res = validate_legal_grounding(text, sample_retrieved, strict_raise=True)
    assert res["grounded"] is True
    assert len(res["unretrieved_citations"]) == 0

def test_unretrieved_citation_fails_strict(sample_retrieved):
    # Section 420 or Section 138 is NOT in sample_retrieved
    hallucinated_text = "The respondent is liable under Section 420 of IPC and Section 138."
    with pytest.raises(CitationGroundingError) as exc_info:
        validate_legal_grounding(hallucinated_text, sample_retrieved, strict_raise=True)
    assert "unretrieved provisions" in str(exc_info.value)
    assert "420" in str(exc_info.value)

def test_unretrieved_citation_soft_sanitization(sample_retrieved):
    hallucinated_text = "The respondent is liable under Section 89."
    res = validate_legal_grounding(hallucinated_text, sample_retrieved, strict_raise=False)
    assert res["grounded"] is False
    assert "89" in res["unretrieved_citations"]
    assert "could not be verified" in res["sanitized_output"]

def test_empty_retrieval_requires_no_applicable_provision():
    empty_retrieved = []
    text_with_citation = "Remedy is available under Section 9."
    with pytest.raises(CitationGroundingError):
        validate_legal_grounding(text_with_citation, empty_retrieved, strict_raise=True)

    text_no_citation = "No applicable provision found."
    res = validate_legal_grounding(text_no_citation, empty_retrieved, strict_raise=True)
    assert res["grounded"] is True
