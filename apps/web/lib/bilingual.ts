'use client';

export type Lang = 'en' | 'hi';

const CATEGORY_HI: Record<string, string> = {
  refund_refusal: 'रिफंड अस्वीकृति',
  refund: 'रिफंड अस्वीकृति',
  non_delivery: 'डिलीवरी न होना',
  defective_goods: 'दोषपूर्ण उत्पाद',
  defective_product: 'दोषपूर्ण उत्पाद',
  poor_service: 'सेवा में कमी',
  service_quality: 'सेवा में कमी',
  unpaid_b2b_invoice: 'बकाया B2B चालान',
  b2b_invoice: 'बकाया B2B चालान',
};

const STATUS_HI: Record<string, string> = {
  filed: 'दायर',
  invited: 'आमंत्रित',
  pending_invite: 'आमंत्रण लंबित',
  viewed: 'देखा गया',
  negotiating: 'समझौता वार्ता जारी',
  mediated: 'मध्यस्थता जारी',
  settled: 'समझौता पूर्ण',
  resolved: 'निस्तारित',
  closed: 'बंद',
  escalated: 'उच्च स्तर पर भेजा गया',
  no_response: 'कोई प्रतिक्रिया नहीं',
  awaiting_response: 'प्रतिक्रिया की प्रतीक्षा',
  accepted: 'स्वीकृत',
  countered: 'प्रति-प्रस्तावित',
};

const TIER_HI: Record<string, string> = {
  negotiation: 'समझौता वार्ता',
  mediation: 'मध्यस्थता',
  arbitration: 'मध्यस्थ निर्णय',
  intake: 'प्रारंभिक जाँच',
};

const MERIT_HI: Record<string, string> = {
  High: 'उच्च',
  Moderate: 'मध्यम',
  Low: 'कम',
  Medium: 'मध्यम',
};

const FACTOR_NAME_HI: Record<string, string> = {
  'Document Completeness': 'दस्तावेज़ पूर्णता',
  'SHA-256 Cryptographic Integrity': 'SHA-256 क्रिप्टोग्राफिक अखंडता',
  'Narrative Entity Alignment': 'विवरण व साक्ष्य मिलान',
  'Document Volume & Relevance': 'दस्तावेज़ मात्रा व प्रासंगिकता',
  'Cryptographic Verification': 'क्रिप्टोग्राफिक सत्यापन',
  'Statutory & Entity Match': 'वैधानिक एवं तथ्य मिलान',
};

export function translateCategory(cat: string | undefined, lang: Lang): string {
  if (!cat) return '';
  if (lang === 'en') return cat.replace(/_/g, ' ');
  return CATEGORY_HI[cat] || cat.replace(/_/g, ' ');
}

export function translateStatus(status: string | undefined, lang: Lang): string {
  if (!status) return '';
  const key = status.toLowerCase();
  if (lang === 'en') return status.replace(/_/g, ' ').toUpperCase();
  return STATUS_HI[key] || status.replace(/_/g, ' ');
}

export function translateTier(tier: string | undefined, lang: Lang): string {
  if (!tier) return '';
  if (lang === 'en') return tier;
  return TIER_HI[tier.toLowerCase()] || tier;
}

export function translateMerit(level: string | undefined, lang: Lang): string {
  if (!level) return lang === 'hi' ? 'उच्च साक्ष्य योग्यता' : 'High Evidentiary Merit';
  if (lang === 'en') return `${level} Evidentiary Merit`;
  return `${MERIT_HI[level] || level} साक्ष्य योग्यता`;
}

export function translateReliability(level: string | undefined, lang: Lang): string {
  if (!level) return lang === 'hi' ? 'उच्च विश्वसनीयता मानक' : 'High Reliability Standard';
  if (lang === 'en') return `${level} Reliability Standard`;
  return `${MERIT_HI[level] || level} विश्वसनीयता मानक`;
}

export function translateFactorName(name: string, lang: Lang): string {
  if (lang === 'en') return name;
  return FACTOR_NAME_HI[name] || name;
}

export function translateFactText(fact: string, lang: Lang): string {
  if (lang === 'en' || !fact) return fact;

  let out = fact
    .replace(/^Claimant filed under category:\s*/i, 'शिकायतकर्ता द्वारा दर्ज श्रेणी: ')
    .replace(/^Order\/transaction amount recorded as\s*/i, 'आदेश/लेनदेन की दर्ज राशि: ')
    .replace(/^Contract\/transaction recorded under\s*/i, 'संविदा/लेनदेन की दर्ज श्रेणी: ')
    .replace(/^Total claim amount verified at\s*/i, 'सत्यापित कुल दावा राशि: ')
    .replace(/^Promised:\s*/i, 'अपेक्षित / वादा किया गया: ')
    .replace(/^Actual event reported by claimant:\s*/i, 'शिकायतकर्ता द्वारा वर्णित वास्तविक घटना: ')
    .replace(/^Relief sought:\s*/i, 'माँगी गई राहत: ')
    .replace(/^Claimant reports:\s*/i, 'शिकायतकर्ता का विवरण: ')
    .replace(/^Respondent position:\s*/i, 'प्रतिवादी का पक्ष: ')
    .replace(/Refund Refusal/gi, 'रिफंड अस्वीकृति')
    .replace(/Non Delivery/gi, 'डिलीवरी न होना')
    .replace(/Defective Goods|Defective Product/gi, 'दोषपूर्ण उत्पाद')
    .replace(/Poor Service|Service Quality/gi, 'सेवा में कमी')
    .replace(/B2B Invoice|Unpaid B2b Invoice/gi, 'बकाया B2B चालान')
    .replace(/Goods as described/gi, 'विवरण के अनुसार सही उत्पाद')
    .replace(/Defective upon receipt/gi, 'प्राप्त होने पर उत्पाद दोषपूर्ण पाया गया')
    .replace(/Full refund/gi, 'पूर्ण धनवापसी (रिफंड)')
    .replace(/Awaiting formal defense statement\./gi, 'औपचारिक प्रतिवादी पक्ष की प्रतीक्षा है।');

  return out;
}
