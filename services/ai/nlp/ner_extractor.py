import re
from typing import Dict, List, Any

from services.ai.nlp.hindi_normalizer import build_bilingual_nlp_text

# Currency and amount regex patterns (INR & USD, including Indian lakh/crore units)
AMOUNT_PATTERNS = [
    r'(?:₹|\b(?:rs\.?|inr|rupees?))\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)(?:\s*(lakhs?|lacs?|crores?|cr\b))?',
    r'([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)\s*(?:(lakhs?|lacs?|crores?|cr\b)\s*)?(?:₹|\b(?:inr|rs\.?|rupees?)\b)',
    r'(?:\$|\b(?:usd|dollars?))\s*([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)',
    r'([0-9]{1,3}(?:,[0-9]{2,3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)\s*\b(?:usd|dollars?)\b',
]

ORDER_ID_PATTERNS = [
    r'\b(?:order|ord|inv|invoice|ref|tracking|awb|bill|ticket|case)[\s#:\-]+([A-Za-z0-9\-]{4,20})\b',
    r'#([A-Za-z0-9\-]{5,15})\b'
]

DATE_PATTERNS = [
    r'\b(?:\d{1,2}(?:st|nd|rd|th)?[\s/\-\.](?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[\s/\-\.]\d{2,4})\b',
    r'\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[\s/\-\.]\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{2,4})?\b',
    r'\b\d{4}-\d{2}-\d{2}\b',
    r'\b\d{1,2}/\d{1,2}/\d{2,4}\b',
    r'\b(?:yesterday|last week|2 days ago|3 weeks ago|yesterday morning)\b'
]

COMMON_VENDORS = [
    "Amazon", "Flipkart", "Myntra", "Ajio", "Tata Cliq", "Reliance Retail",
    "Zomato", "Swiggy", "Uber", "Ola", "BlueDart", "Delhivery", "FedEx",
    "Croma", "Vijay Sales", "Samsung", "Apple", "Dell", "HP", "Lenovo",
    "Urban Company", "MakeMyTrip", "Goibibo", "IRCTC", "Infosys", "Wipro",
    "Apex Logistics", "Nova Textiles", "Zenith Solutions", "Global Cargo",
    "Vertex Supplies", "QuickMart", "ElectroHub", "Prime Logistics"
]

KEY_LEGAL_TERMS = [
    "refund", "delayed", "damaged", "defective", "counterfeit", "warranty",
    "invoice", "unresponsive", "broken", "breach of contract", "non-delivery",
    "overcharged", "replacement", "substandard", "chargeback", "latent defect"
]

def extract_entities(text: str) -> Dict[str, Any]:
    """
    Extracts structured entities from dispute narrative:
    - Amounts (INR, USD)
    - Order / Invoice references
    - Dates
    - Named parties / Vendors
    - Key dispute terminology
    """
    if not text:
        return {
            "parties": [],
            "amounts": [],
            "dates": [],
            "order_ids": [],
            "key_terms": []
        }

    # Normalize Devanagari numerals, Hindi currency words, and legal keywords
    text = build_bilingual_nlp_text(text)

    # 1. Amounts
    found_amounts = []
    for pattern in AMOUNT_PATTERNS:
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for m in matches:
            val_str = m.group(1).replace(',', '')
            try:
                val = float(val_str)
                unit = (m.group(2) or '').lower() if m.lastindex and m.lastindex >= 2 else ''
                if unit.startswith(('lakh', 'lac')):
                    val *= 100000.0
                elif unit.startswith(('crore', 'cr')):
                    val *= 10000000.0
                curr = "USD" if ("$" in m.group(0).lower() or "usd" in m.group(0).lower() or "dollar" in m.group(0).lower()) else "INR"
                found_amounts.append({"raw": m.group(0).strip(), "value": val, "currency": curr})
            except ValueError:
                pass
    
    # Deduplicate amounts by value & currency
    seen_amounts = set()
    deduped_amounts = []
    for item in found_amounts:
        key = (item["value"], item["currency"])
        if key not in seen_amounts:
            seen_amounts.add(key)
            deduped_amounts.append(item)

    # 2. Order IDs
    found_orders = []
    for pattern in ORDER_ID_PATTERNS:
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for m in matches:
            found_orders.append(m.group(1).strip())
    deduped_orders = list(dict.fromkeys(found_orders))

    # 3. Dates
    found_dates = []
    for pattern in DATE_PATTERNS:
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for m in matches:
            found_dates.append(m.group(0).strip())
    deduped_dates = list(dict.fromkeys(found_dates))

    # 4. Parties & Vendors
    found_parties = []
    for vendor in COMMON_VENDORS:
        if re.search(r'\b' + re.escape(vendor) + r'\b', text, re.IGNORECASE):
            found_parties.append(vendor)
    
    # Additional pattern for company suffixes like "Ltd", "Pvt Ltd", "LLC", "Corp", "Inc"
    company_pattern = r'\b([A-Z][a-zA-Z0-9\s&]{2,30}(?:Pvt\.?\s*Ltd\.?|Ltd\.?|LLC|Corp\.?|Enterprises|Services))\b'
    for m in re.finditer(company_pattern, text):
        found_parties.append(m.group(1).strip())
    deduped_parties = list(dict.fromkeys(found_parties))

    # 5. Key Terms
    found_terms = []
    for term in KEY_LEGAL_TERMS:
        if re.search(r'\b' + re.escape(term) + r'\b', text, re.IGNORECASE):
            found_terms.append(term)

    return {
        "parties": deduped_parties,
        "amounts": deduped_amounts,
        "dates": deduped_dates,
        "order_ids": deduped_orders,
        "key_terms": found_terms
    }
