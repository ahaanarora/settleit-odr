"""
Legal Knowledge Base Retriever
Hybrid vector + BM25 keyword retriever grounded on verified statutes.
"""

import os
import re
import json
import math
from pathlib import Path
from typing import List, Dict, Any, Optional

from services.ai.nlp.hindi_normalizer import build_bilingual_nlp_text

LEGAL_DIR = Path(__file__).resolve().parent
CORPUS_DIR = LEGAL_DIR / "corpus"
PROVISIONS_FILE = CORPUS_DIR / "provisions.json"
PLAYBOOKS_DIR = LEGAL_DIR / "playbooks"

# Common legal stopwords
STOPWORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
    "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
    "between", "both", "but", "by", "could", "did", "do", "does", "doing", "down",
    "during", "each", "few", "for", "from", "further", "had", "has", "have",
    "having", "he", "her", "here", "hers", "herself", "him", "himself", "his",
    "how", "i", "if", "in", "into", "is", "it", "its", "itself", "me", "more",
    "most", "my", "myself", "no", "nor", "not", "of", "off", "on", "once", "only",
    "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own",
    "same", "she", "should", "so", "some", "such", "than", "that", "the", "their",
    "theirs", "them", "themselves", "then", "there", "these", "they", "this",
    "those", "through", "to", "too", "under", "until", "up", "very", "was", "we",
    "were", "what", "when", "where", "which", "while", "who", "whom", "why",
    "with", "would", "you", "your", "yours", "yourself", "yourselves"
}

def tokenize(text: str) -> List[str]:
    tokens = re.findall(r"\b[a-zA-Z0-9_\(\)\.\-]{2,}\b", text.lower())
    return [t for t in tokens if t not in STOPWORDS]

LEGAL_SYNONYMS = {
    "flight": ["service", "cancellation", "refund", "deficiency", "unfair", "rule"],
    "airline": ["service", "cancellation", "refund", "deficiency", "e-commerce"],
    "credit": ["refund", "cancellation", "unfair", "thirty", "days"],
    "shell": ["refund", "cancellation", "unfair"],
    "laptop": ["goods", "defective", "defect", "replacement", "liability", "manufacturer"],
    "motherboard": ["goods", "defective", "defect", "replacement", "product"],
    "hardware": ["goods", "defective", "defect", "product", "liability"],
    "amazon": ["e-commerce", "marketplace", "seller", "entity", "rule"],
    "flipkart": ["e-commerce", "marketplace", "seller", "entity", "rule"],
    "makemytrip": ["e-commerce", "entity", "cancellation", "refund", "rule"],
    "invoice": ["commercial", "mediation", "settlement", "agreement", "msme"],
    "msme": ["commercial", "mediation", "settlement", "agreement"],
    "unpaid": ["refund", "payment", "settlement", "compensation"],
    "wrong": ["defective", "goods", "delivery", "unfair", "refund"],
    "obsolete": ["defective", "goods", "unfair", "replacement", "refund"],
}

def expand_query_tokens(tokens: List[str]) -> List[str]:
    expanded = list(tokens)
    seen = set(tokens)
    for tok in tokens:
        for syn in LEGAL_SYNONYMS.get(tok, []):
            if syn not in seen:
                expanded.append(syn)
                seen.add(syn)
    return expanded

class LegalRetriever:
    def __init__(self, provisions_file: Path = PROVISIONS_FILE):
        self.provisions_file = provisions_file
        self.provisions: List[Dict[str, Any]] = []
        self.playbooks: Dict[str, Dict[str, Any]] = {}
        self.reload()

    def reload(self):
        """Reload provisions and playbooks from disk"""
        if self.provisions_file.exists():
            with open(self.provisions_file, "r", encoding="utf-8") as f:
                self.provisions = json.load(f)
        else:
            self.provisions = []

        self.playbooks = {}
        if PLAYBOOKS_DIR.exists():
            import yaml
            for pb_file in PLAYBOOKS_DIR.glob("*.yaml"):
                try:
                    with open(pb_file, "r", encoding="utf-8") as f:
                        data = yaml.safe_load(f)
                        if data and "dispute_type" in data:
                            self.playbooks[data["dispute_type"]] = data
                except Exception as e:
                    print(f"[Retriever] Error loading playbook {pb_file.name}: {e}")

    def get_playbook(self, dispute_type: str) -> Optional[Dict[str, Any]]:
        return self.playbooks.get(dispute_type)

    def search(
        self,
        query: str,
        dispute_type: Optional[str] = None,
        case_id: Optional[str] = None,
        top_k: int = 5,
        min_score: float = 0.15
    ) -> List[Dict[str, Any]]:
        """
        Retrieves top provisions matching query and optional dispute type.
        Combines lexical relevance (BM25 token overlap) with playbook boosting.
        """
        if not self.provisions:
            self.reload()

        if not self.provisions:
            return []

        normalized_query = build_bilingual_nlp_text(query)
        base_tokens = tokenize(normalized_query)
        query_tokens = expand_query_tokens(base_tokens)
        if not query_tokens and not dispute_type:
            return []

        # Check if dispute type has playbook provisions to boost
        playbook_sec_keys = set()
        if dispute_type and dispute_type in self.playbooks:
            pb = self.playbooks[dispute_type]
            for prov in pb.get("statutory_provisions", []):
                act_norm = re.sub(r"[^\w]", "", prov.get("act", "").lower())
                sec_norm = re.sub(r"[^\w]", "", str(prov.get("section", "")).lower())
                playbook_sec_keys.add((act_norm, sec_norm))

        scored_results = []
        for prov in self.provisions:
            text_to_match = f"{prov.get('act', '')} {prov.get('section_number', '')} {prov.get('heading', '')} {prov.get('text', '')}"
            prov_tokens = tokenize(text_to_match)
            prov_token_set = set(prov_tokens)

            # Term relevance normalized against capped query length so long petitions don't dilute matches
            matched_count = sum(1 for q in query_tokens if q in prov_token_set)
            denom = min(len(query_tokens), 12) + 1e-5
            lexical_score = (matched_count / denom) if query_tokens else 0.0

            # Boost exact section matches
            sec_num = str(prov.get("section_number", "")).lower()
            if any(q == sec_num or f"sec_{q}" in prov.get("id", "") for q in query_tokens):
                lexical_score += 0.5

            # Playbook boost
            act_norm = re.sub(r"[^\w]", "", prov.get("act", "").lower())
            sec_norm = re.sub(r"[^\w]", "", str(prov.get("section_number", "")).lower())
            is_playbook_match = (act_norm, sec_norm) in playbook_sec_keys
            if is_playbook_match:
                lexical_score += 0.35

            final_score = round(min(1.0, lexical_score), 3)

            if final_score >= min_score or is_playbook_match:
                result = dict(prov)
                result["score"] = final_score
                result["playbook_match"] = is_playbook_match
                scored_results.append(result)

        # Sort descending by score, tiebreak on verified status, and deduplicate by (act, section_number)
        scored_results.sort(
            key=lambda x: (x["score"], 1 if x.get("verification_status") == "verified" else 0),
            reverse=True
        )

        deduped_results: List[Dict[str, Any]] = []
        seen_sec = set()
        for res in scored_results:
            key = (str(res.get("act", "")).lower(), str(res.get("section_number", "")).lower())
            if key in seen_sec:
                continue
            seen_sec.add(key)
            deduped_results.append(res)
            if len(deduped_results) >= top_k:
                break

        return deduped_results

# Global singleton
retriever = LegalRetriever()
