"""Deterministic Devanagari/Hindi-to-English legal & consumer keyword bridge.

Allows SettleIt's CPU-only NER, TF-IDF ClaimClassifier, BM25 LegalRetriever, and
docket parser to process pure Hindi, Hinglish, and bilingual Indian petitions
without calling external translation APIs or LLMs.
"""

import re
from typing import List, Tuple

_DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
_DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")

# Ordered longest/most-specific phrases first
HINDI_LEGAL_MAP: List[Tuple[str, str]] = [
    ("जिला उपभोक्ता विवाद प्रतितोष आयोग", "District Consumer Disputes Redressal Commission"),
    ("जिला उपभोक्ता आयोग", "District Consumer Disputes Redressal Commission"),
    ("राज्य उपभोक्ता आयोग", "State Consumer Disputes Redressal Commission"),
    ("राष्ट्रीय उपभोक्ता आयोग", "National Consumer Disputes Redressal Commission"),
    ("उपभोक्ता संरक्षण अधिनियम", "Consumer Protection Act 2019 Section 35"),
    ("ई-कॉमर्स नियम", "Consumer Protection E-Commerce Rules 2020"),
    ("मध्यस्थता अधिनियम", "Mediation Act 2023 Section 27"),
    ("सूक्ष्म, लघु एवं मध्यम उद्यम", "MSME MSMED Act 2006"),
    ("अनुचित व्यापार व्यवहार", "unfair trade practice deficiency"),
    ("सेवा में कमी", "poor service quality deficiency in service"),
    ("उत्पाद दायित्व", "product liability defective"),
    ("डिलीवरी नहीं", "non delivery not delivered item never arrived"),
    ("प्राप्त नहीं हुआ", "non delivery never arrived not received shipment"),
    ("नहीं पहुंचा", "non delivery never arrived transit stalled"),
    ("सामान नहीं मिला", "non delivery item never arrived missing parcel"),
    ("वापसी अस्वीकार", "refund refused return rejected cancelled order"),
    ("रिफंड नहीं", "refund refused withhold refund awaiting credit"),
    ("धनवापसी नहीं", "refund refused unissued refund"),
    ("पैसे वापस", "refund money back returned order"),
    ("टिकट रद्द", "cancelled flight ticket refund"),
    ("उड़ान रद्द", "flight cancelled airline refund"),
    ("दोषपूर्ण उत्पाद", "defective product faulty damaged goods warranty"),
    ("खराब उत्पाद", "defective product faulty damaged broken"),
    ("खराब सामान", "defective product damaged faulty"),
    ("गलत उत्पाद", "wrong item defective product different from description"),
    ("नकली उत्पाद", "counterfeit fake defective product"),
    ("बकाया चालान", "unpaid b2b invoice commercial payment overdue"),
    ("बकाया भुगतान", "unpaid b2b invoice overdue commercial payment"),
    ("व्यावसायिक बिल", "b2b invoice commercial bill unpaid"),
    ("धनवापसी", "refund returned money"),
    ("रिफंड", "refund cancellation"),
    ("रद्द किया", "cancelled"),
    ("रद्द", "cancelled"),
    ("डिलीवरी", "delivery shipment"),
    ("दोषपूर्ण", "defective faulty"),
    ("खराब", "defective broken malfunction"),
    ("टूटा हुआ", "broken shattered damaged"),
    ("टूटी स्क्रीन", "shattered screen broken defect"),
    ("मरम्मत", "repair service"),
    ("प्रतिस्थापन", "replacement exchange"),
    ("वारंटी", "warranty guarantee"),
    ("तकनीकी रिपोर्ट", "diagnostic report service job sheet"),
    ("जॉब शीट", "job sheet diagnostic report"),
    ("चालान", "invoice tax invoice bill"),
    ("रसीद", "receipt payment proof"),
    ("रुपये", "INR"),
    ("रु.", "INR"),
    ("रुपए", "INR"),
    ("हज़ार", "thousand"),
    ("लाख", "lakh"),
    ("शिकायतकर्ता", "Complainant"),
    ("वादी", "Complainant"),
    ("प्रतिवादी", "Respondent"),
    ("विपक्षी", "Opposite Party Respondent"),
    ("ऑर्डर संख्या", "Order No"),
    ("आदेश संख्या", "Order No"),
    ("प्रकरण संख्या", "Case No"),
    ("शिकायत संख्या", "Complaint No"),
    ("दिनांक", "Date"),
    ("जनवरी", "January"),
    ("फरवरी", "February"),
    ("मार्च", "March"),
    ("अप्रैल", "April"),
    ("मई", "May"),
    ("जून", "June"),
    ("जुलाई", "July"),
    ("अगस्त", "August"),
    ("सितंबर", "September"),
    ("सितम्बर", "September"),
    ("अक्टूबर", "October"),
    ("अक्तूबर", "October"),
    ("नवंबर", "November"),
    ("नवम्बर", "November"),
    ("दिसंबर", "December"),
    ("दिसम्बर", "December"),
]


def detect_script_language(text: str) -> str:
    """Returns 'hi' if text has meaningful Devanagari content, else 'en'."""
    if not text:
        return "en"
    dev_chars = len(_DEVANAGARI_RE.findall(text))
    return "hi" if dev_chars >= 6 else "en"


def normalize_digits_and_currency(text: str) -> str:
    """Converts Devanagari numerals (०-९), Hindi month names, and currency markers to ASCII."""
    if not text:
        return ""
    normalized = text.translate(_DEVANAGARI_DIGITS)
    normalized = re.sub(r"(?:रु\.?|रुपये|रुपए)\s*", "Rs. ", normalized)
    normalized = re.sub(r"(\d[\d,\.]*)\s*Rs\.\s*", r"Rs. \1 ", normalized)
    months = {
        "जनवरी": "January", "फरवरी": "February", "मार्च": "March", "अप्रैल": "April",
        "मई": "May", "जून": "June", "जुलाई": "July", "अगस्त": "August",
        "सितंबर": "September", "सितम्बर": "September", "अक्टूबर": "October", "अक्तूबर": "October",
        "नवंबर": "November", "नवम्बर": "November", "दिसंबर": "December", "दिसम्बर": "December",
    }
    for hi_m, en_m in months.items():
        normalized = normalized.replace(hi_m, en_m)
    return normalized


def build_bilingual_nlp_text(text: str) -> str:
    """Preserves original text and appends canonical English legal/domain tokens for Hindi terms."""
    if not text:
        return ""
    normalized = normalize_digits_and_currency(text)
    if detect_script_language(text) != "hi":
        return normalized

    mapped_tokens: List[str] = []
    for hi_term, en_equiv in HINDI_LEGAL_MAP:
        if hi_term in text:
            mapped_tokens.append(en_equiv)

    if not mapped_tokens:
        return normalized
    return normalized + "\n" + " ".join(mapped_tokens)
