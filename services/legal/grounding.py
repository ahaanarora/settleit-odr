"""
Legal Grounding Enforcement and Citation Validator
Ensures AI outputs cite ONLY statutory provisions returned by the Legal Retriever.
Prohibits hallucinated sections and enforces "No applicable provision found" fallback.
"""

import re
from typing import List, Dict, Any, Tuple, Optional

class CitationGroundingError(Exception):
    """Raised when an AI generated output cites a statutory provision not present in the retrieved set."""
    pass

CITATION_PATTERNS = [
    re.compile(r"(?:Section|Sec\.?)\s+([0-9]+(?:\([0-9a-zA-Z]+\))*[a-zA-Z]?)", re.IGNORECASE),
    re.compile(r"(?:Rule)\s+([0-9]+(?:\([0-9a-zA-Z]+\))*[a-zA-Z]?)", re.IGNORECASE),
    re.compile(r"(?:Article|Art\.?)\s+([0-9]+(?:\([0-9a-zA-Z]+\))*[a-zA-Z]?)", re.IGNORECASE),
]

def normalize_citation(cit: str) -> str:
    cleaned = re.sub(r"^(?:section|sec|rule|article|art)\s*", "", cit.strip(), flags=re.IGNORECASE)
    return re.sub(r"[^\w]", "", cleaned.lower())

def extract_citations(text: str) -> List[str]:
    """Extracts all statutory section / rule numbers mentioned in text."""
    found = []
    for pattern in CITATION_PATTERNS:
        matches = pattern.findall(text)
        found.extend(matches)
    # Deduplicate while preserving order
    seen = set()
    result = []
    for c in found:
        norm = normalize_citation(c)
        if norm not in seen:
            seen.add(norm)
            result.append(c)
    return result

def validate_legal_grounding(
    ai_output: str,
    retrieved_provisions: List[Dict[str, Any]],
    strict_raise: bool = False
) -> Dict[str, Any]:
    """
    Validates whether every legal citation in `ai_output` is strictly grounded in `retrieved_provisions`.
    If no provisions were retrieved, output must declare 'No applicable provision found'.
    If ungrounded citations are found, returns validation details or raises CitationGroundingError.
    """
    # 1. If nothing retrieved, the output must not cite any provision
    if not retrieved_provisions:
        citations = extract_citations(ai_output)
        if citations:
            if strict_raise:
                raise CitationGroundingError(
                    f"No provisions were retrieved, but AI output cited ungrounded provisions: {citations}. "
                    "Expected 'No applicable provision found'."
                )
            return {
                "grounded": False,
                "sanitized_output": "No applicable provision found.",
                "unretrieved_citations": citations,
                "message": "Citations detected without retrieved context."
            }
        return {
            "grounded": True,
            "sanitized_output": ai_output,
            "unretrieved_citations": [],
            "message": "Zero citations properly aligned with empty retrieval."
        }

    # 2. Extract allowed section numbers from retrieved provisions
    allowed_norm_sections = set()
    for prov in retrieved_provisions:
        sec = str(prov.get("section_number", ""))
        allowed_norm_sections.add(normalize_citation(sec))
        # Also add subsection prefixes (e.g. '2' for '2(47)')
        base = sec.split("(")[0].strip()
        if base:
            allowed_norm_sections.add(normalize_citation(base))

    # 3. Check citations in output
    output_citations = extract_citations(ai_output)
    unretrieved = []
    for cit in output_citations:
        if normalize_citation(cit) not in allowed_norm_sections:
            unretrieved.append(cit)

    if unretrieved:
        if strict_raise:
            raise CitationGroundingError(
                f"Statutory citation violation: AI cited unretrieved provisions {unretrieved}. "
                f"Allowed retrieved provisions: {[p.get('section_number') for p in retrieved_provisions]}"
            )
        return {
            "grounded": False,
            "sanitized_output": (
                "Decision support, not legal advice. "
                "Certain cited statutory provisions could not be verified against official India Code corpus. "
                "Consult a legal professional."
            ),
            "unretrieved_citations": unretrieved,
            "allowed_sections": list(allowed_norm_sections),
            "message": f"Ungrounded citations found: {unretrieved}"
        }

    return {
        "grounded": True,
        "sanitized_output": ai_output,
        "unretrieved_citations": [],
        "allowed_sections": list(allowed_norm_sections),
        "message": "All citations verified against retrieved corpus."
    }
