'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import {
  FileText,
  Upload,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  Copy,
  ExternalLink,
  Shield,
  Layers,
  ChevronRight,
  FileCheck,
  Check,
  Bot
} from 'lucide-react';

const DISPUTE_TYPES = [
  {
    id: 'refund_refusal',
    label: 'Refund Refusal',
    statute: 'Consumer Protection Act 2019, E-Commerce Rules 2020',
    description: 'Merchant or platform refused cash return or restitution for returned/cancelled order.',
    typicalRange: '80% - 100% of purchase price',
  },
  {
    id: 'non_delivery',
    label: 'Non-Delivery of Goods',
    statute: 'Consumer Protection Act 2019',
    description: 'Paid consignment never arrived or parcel tracking stalled indefinitely.',
    typicalRange: 'Full refund + statutory interest or courier transit credit',
  },
  {
    id: 'defective_goods',
    label: 'Defective Goods',
    statute: 'Sale of Goods Act 1930 / CPA 2019',
    description: 'Product received broken, malfunctioning, or materially different from description.',
    typicalRange: 'Direct replacement, repair under warranty, or full refund',
  },
  {
    id: 'poor_service',
    label: 'Poor or Deficient Service',
    statute: 'Consumer Protection Act 2019 / Mediation Act 2023',
    description: 'Contracted service performed substandardly, incompletely, or with major delays.',
    typicalRange: 'Pro-rata invoice deduction, remedial completion, or partial restitution',
  },
  {
    id: 'unpaid_b2b_invoice',
    label: 'Unpaid B2B Invoices',
    statute: 'MSME Development Act 2006 / Mediation Act 2023',
    description: 'Commercial supplier invoice past Net-30/45 payment terms without valid rejection.',
    typicalRange: 'Principal invoice value + compounding interest under MSMED Act',
  },
];

async function computeSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function GuidedDisputeFilingPage() {
  const router = useRouter();
  const { user, language } = useAuth();
  const isHi = language === 'hi';

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [disputeType, setDisputeType] = useState('refund_refusal');
  const [title, setTitle] = useState('');
  const [orderDate, setOrderDate] = useState('2026-10-28');
  const [amountPaid, setAmountPaid] = useState<number | ''>(24500);
  const [claimAmount, setClaimAmount] = useState<number | ''>(24500);
  const [currency] = useState('INR');

  // Guided narrative fields
  const [whatWasPromised, setWhatWasPromised] = useState('');
  const [whatHappened, setWhatHappened] = useState('');
  const [whatWasTried, setWhatWasTried] = useState('');
  const [desiredOutcome, setDesiredOutcome] = useState('');
  const [minAcceptableOutcome, setMinAcceptableOutcome] = useState('');

  // AI Extraction Helper
  const [freeTextStory, setFreeTextStory] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedFacts, setExtractedFacts] = useState<any | null>(null);

  // Evidence Files with SHA-256
  const [evidenceFiles, setEvidenceFiles] = useState<{ file: File; hash: string; category: string }[]>([]);

  // Respondent details
  const [respondentName, setRespondentName] = useState('ElectroHub India Private Limited');
  const [respondentEmail, setRespondentEmail] = useState('operations@electrohub.com');
  const [respondentPhone, setRespondentPhone] = useState('+91 98765 43210');
  const [isPilot, setIsPilot] = useState(false);

  // Submission Result
  const [createdCase, setCreatedCase] = useState<any | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    for (const f of files) {
      const hash = await computeSha256(f);
      setEvidenceFiles((prev) => [...prev, { file: f, hash, category: 'receipt' }]);
    }
  };

  const handleRunAiExtraction = async () => {
    if (!freeTextStory.trim()) return;
    setIsExtracting(true);
    setError(null);
    try {
      const res = await api.liveAnalyze(freeTextStory);
      setExtractedFacts(res);
    } catch (err: any) {
      setError(err.message || 'AI extraction failed. You may enter details manually.');
    } finally {
      setIsExtracting(false);
    }
  };

  const applyExtractedFacts = () => {
    if (!extractedFacts) return;
    const { entities, predicted_category } = extractedFacts;
    if (predicted_category && DISPUTE_TYPES.some((d) => d.id === predicted_category)) {
      setDisputeType(predicted_category);
    }
    if (entities.amounts && entities.amounts.length > 0) {
      const val = parseFloat(entities.amounts[0].replace(/[^0-9.]/g, ''));
      if (!isNaN(val) && val > 0) {
        setAmountPaid(val);
        setClaimAmount(val);
      }
    }
    if (entities.parties && entities.parties.length > 0 && !respondentName) {
      setRespondentName(entities.parties[0]);
    }
    if (entities.dates && entities.dates.length > 0 && !orderDate) {
      setOrderDate(entities.dates[0]);
    }
    if (!whatHappened) {
      setWhatHappened(freeTextStory);
    }
    setError(null);
  };

  const handleSubmit = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const payload = {
        dispute_type: disputeType,
        title: title || `${DISPUTE_TYPES.find((d) => d.id === disputeType)?.label} Dispute — ${respondentName}`,
        order_date: orderDate,
        amount_paid: Number(amountPaid) || 0,
        claim_amount: Number(claimAmount) || 1,
        currency,
        respondent_name: respondentName,
        respondent_email: respondentEmail,
        respondent_phone: respondentPhone,
        what_was_promised: whatWasPromised || 'Delivery of goods matching invoice specifications.',
        what_happened: whatHappened || 'Goods received were non-compliant or refund was denied.',
        what_was_tried: whatWasTried || 'Direct customer service resolution attempted with merchant.',
        desired_outcome: desiredOutcome || `Full financial restitution of ${currency} ${claimAmount}`,
        minimum_acceptable_outcome: minAcceptableOutcome || undefined,
        free_text_story: freeTextStory || undefined,
        is_pilot: isPilot,
      };

      const newCase = await api.createGuidedCase(payload);

      // Sequentially upload evidence if present
      for (const ev of evidenceFiles) {
        try {
          await api.uploadEvidence(newCase.id, ev.file, ev.category);
        } catch (uploadErr) {
          console.warn('Evidence upload failed for file:', ev.file.name, uploadErr);
        }
      }

      setCreatedCase(newCase);
      setStep(6);
    } catch (err: any) {
      setError(err.message || 'Failed to submit guided dispute complaint.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedTypeObj = DISPUTE_TYPES.find((d) => d.id === disputeType) || DISPUTE_TYPES[0];

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      {/* Header */}
      <div className="mb-8 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 uppercase tracking-wider mb-1">
          <Shield className="w-3.5 h-3.5 text-[#0E6B5C]" />
          <span>{isHi ? 'चरण 01 / विवाद दर्ज करें' : 'Stage 01 / Intake'}</span>
          <span>•</span>
          <span>{isHi ? 'SettleIt भारतीय ODR प्रणाली' : 'SettleIt Indian ODR System'}</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isHi ? 'संरचित विवाद शिकायत दर्ज करें' : 'File a Structured Dispute Complaint'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {isHi
            ? 'वैधानिक प्रश्नों के उत्तर देकर प्रवर्तनीय विवाद डॉकेट प्रारंभ करें। सभी दावे SHA-256 ऑडिट लेजर में दर्ज होते हैं।'
            : 'Answer guided statutory questions to initiate an enforceable, time-stamped dispute docket. All claims are audited against the SHA-256 hash ledger.'}
        </p>

        {/* Step Indicator */}
        {step < 6 && (
          <div className="flex items-center gap-2 mt-6 overflow-x-auto pb-2 text-xs font-medium">
            {[
              { num: 1, label: isHi ? 'विवाद श्रेणी' : 'Dispute Type' },
              { num: 2, label: isHi ? 'तथ्य व लेनदेन' : 'Facts & Transaction' },
              { num: 3, label: isHi ? 'राहत व सीमा' : 'Relief & Bounds' },
              { num: 4, label: isHi ? 'साक्ष्य व AI जाँच' : 'Evidence & AI Verification' },
              { num: 5, label: isHi ? 'प्रतिवादी व समीक्षा' : 'Respondent & Review' },
            ].map((s) => (
              <div
                key={s.num}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md border transition-colors ${
                  step === s.num
                    ? 'bg-[#0E6B5C] text-white border-[#0E6B5C]'
                    : step > s.num
                    ? 'bg-slate-100 text-slate-700 border-slate-200'
                    : 'bg-white text-slate-400 border-slate-200'
                }`}
              >
                <span className="font-mono">{s.num}</span>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-start gap-3 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {/* STEP 1: Select Dispute Type */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              {isHi ? 'विवाद श्रेणी चुनें' : 'Select Dispute Category'}
            </h2>
            <p className="text-xs text-slate-500">
              {isHi
                ? 'मुख्य वैधानिक उल्लंघन के अनुसार उपयुक्त विवाद श्रेणी का चयन करें।'
                : 'Pick the statutory category that best reflects the core violation. This configures the dispute ruleset.'}
            </p>
          </div>

          <div className="grid gap-3">
            {DISPUTE_TYPES.map((dt) => (
              <label
                key={dt.id}
                onClick={() => setDisputeType(dt.id)}
                className={`p-4 rounded-lg border cursor-pointer transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                  disputeType === dt.id
                    ? 'border-[#0E6B5C] bg-teal-50/40 ring-1 ring-[#0E6B5C]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 text-sm">{dt.label}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 text-slate-600 rounded border border-slate-200">
                      {dt.statute}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{dt.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[11px] font-mono text-[#0E6B5C] bg-white px-2 py-1 rounded border border-teal-200">
                    Typical remedy: {dt.typicalRange}
                  </span>
                </div>
              </label>
            ))}
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-sm font-medium rounded-md shadow-sm transition-colors"
            >
              Continue to Transaction Details
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Facts & Transaction Details */}
      {step === 2 && (
        <div className="space-y-5 bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Transaction & Factual Record</h2>
            <p className="text-xs text-slate-500">
              Provide factual details under {selectedTypeObj.label} ({selectedTypeObj.statute}).
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Dispute Title / Headline *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Return of Unboxed Shattered TV Denied by Merchant"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Order / Contract Date
              </label>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Amount Paid (₹) *
              </label>
              <input
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Claim Amount Sought (₹) *
              </label>
              <input
                type="number"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              What Was Promised? *
            </label>
            <textarea
              rows={2}
              value={whatWasPromised}
              onChange={(e) => setWhatWasPromised(e.target.value)}
              placeholder="e.g. 55-inch Brand new Smart TV delivered with 1-year brand warranty and 14-day hassle-free replacement."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              What Actually Happened? *
            </label>
            <textarea
              rows={3}
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              placeholder="e.g. Courier delivered on 28 Oct; upon opening with technician present, internal screen matrix was shattered. Merchant claimed transit liability was not reported immediately on delivery slip and refused return."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              What Steps Were Already Attempted?
            </label>
            <textarea
              rows={2}
              value={whatWasTried}
              onChange={(e) => setWhatWasTried(e.target.value)}
              placeholder="e.g. Raised support ticket #TK-8891; customer support closed ticket stating 'Physical damage outside delivery window'."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => {
                if (!whatHappened || !amountPaid) {
                  setError('Please fill in what happened and the amount paid.');
                  return;
                }
                setError(null);
                setStep(3);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-sm font-medium rounded-md shadow-sm transition-colors"
            >
              Next: Relief & Settlement Bounds <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Relief & Settlement Bounds */}
      {step === 3 && (
        <div className="space-y-6 bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Relief Sought & Negotiation Bounds</h2>
            <p className="text-xs text-slate-500">
              Define your desired outcome and private walk-away threshold. SettleIt uses these bounds to structure fair settlement proposals.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Specific Desired Outcome *
            </label>
            <textarea
              rows={2}
              value={desiredOutcome}
              onChange={(e) => setDesiredOutcome(e.target.value)}
              placeholder="e.g. Immediate full refund of ₹24,500 credited back to bank account and courier pickup of damaged unit."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
            <p className="text-[11px] text-slate-500 mt-1">This will be communicated to the respondent.</p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Minimum Acceptable Outcome (Private Anchor)
              </label>
              <span className="text-[11px] font-mono text-slate-400">Strictly confidential</span>
            </div>
            <textarea
              rows={2}
              value={minAcceptableOutcome}
              onChange={(e) => setMinAcceptableOutcome(e.target.value)}
              placeholder="e.g. Brand new replacement unit delivered within 7 business days or 85% cash refund (₹20,825)."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Kept private from the respondent. Used only to establish the settlement zone.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 flex items-start gap-2">
            <Bot className="w-4 h-4 text-[#0E6B5C] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-800">Decision support, not legal advice: </span>
              Your minimum acceptable outcome helps calculate a transparent reference range. You are never obligated to accept any proposal.
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => {
                if (!desiredOutcome) {
                  setError('Please specify your desired outcome.');
                  return;
                }
                setError(null);
                setStep(4);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-sm font-medium rounded-md shadow-sm transition-colors"
            >
              Next: Evidence & AI Assistant <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Evidence & AI Assistant */}
      {step === 4 && (
        <div className="space-y-6">
          {/* AI Story Parser (Optional) */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Bot className="w-4 h-4 text-[#0E6B5C]" />
                  Optional: Extract Facts from Story or Email Thread
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Paste unstructured emails, customer support transcripts, or narrative text to verify fields.
                </p>
              </div>
              <span className="text-[10px] font-mono text-slate-400 uppercase bg-slate-100 px-2 py-0.5 rounded">
                Assisted
              </span>
            </div>

            <textarea
              rows={4}
              value={freeTextStory}
              onChange={(e) => setFreeTextStory(e.target.value)}
              placeholder="Paste email correspondence, WhatsApp chat logs, or your unfiltered account of events here..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                AI extracts dates, monetary figures, order IDs, and legal claims.
              </span>
              <button
                type="button"
                onClick={handleRunAiExtraction}
                disabled={isExtracting || !freeTextStory.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-md disabled:opacity-50 transition-colors"
              >
                {isExtracting ? 'Analyzing...' : 'Extract Facts with AI'}
              </button>
            </div>

            {extractedFacts && (
              <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-md space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">Extracted Dispute Entities</span>
                  <span className="font-mono text-[10px] text-teal-800">
                    Confidence: {(extractedFacts.confidence_score * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-mono">
                  <div className="p-2 bg-white rounded border border-teal-100">
                    <span className="text-[10px] text-slate-400 block">Dates</span>
                    <span className="text-slate-800 font-medium">
                      {extractedFacts.entities.dates?.join(', ') || 'None found'}
                    </span>
                  </div>
                  <div className="p-2 bg-white rounded border border-teal-100">
                    <span className="text-[10px] text-slate-400 block">Amounts</span>
                    <span className="text-slate-800 font-medium">
                      {extractedFacts.entities.amounts?.length
                        ? extractedFacts.entities.amounts
                            .map((a: any) =>
                              typeof a === 'object' && a !== null
                                ? a.raw || `₹${Number(a.value || 0).toLocaleString('en-IN')}`
                                : String(a)
                            )
                            .join(', ')
                        : 'None found'}
                    </span>
                  </div>
                  <div className="p-2 bg-white rounded border border-teal-100">
                    <span className="text-[10px] text-slate-400 block">Order IDs</span>
                    <span className="text-slate-800 font-medium">
                      {extractedFacts.entities.order_ids?.join(', ') || 'None found'}
                    </span>
                  </div>
                  <div className="p-2 bg-white rounded border border-teal-100">
                    <span className="text-[10px] text-slate-400 block">Parties</span>
                    <span className="text-slate-800 font-medium">
                      {extractedFacts.entities.parties?.join(', ') || 'None found'}
                    </span>
                  </div>
                </div>
                {extractedFacts.legal_reasoning && (
                  <div className="p-3 bg-white rounded border border-teal-200 text-xs space-y-1.5">
                    <div className="font-semibold text-[#0E6B5C] text-[11px] uppercase tracking-wider">
                      Applied Law &amp; Short AI Reasoning
                    </div>
                    <p className="text-slate-700 leading-relaxed">{extractedFacts.legal_reasoning}</p>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-slate-500 italic">
                    Decision support, not legal advice. Confirm extracted facts before applying.
                  </span>
                  <button
                    type="button"
                    onClick={applyExtractedFacts}
                    className="inline-flex items-center gap-1 px-3 py-1 bg-[#0E6B5C] text-white text-xs font-medium rounded hover:bg-[#0A5246] transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Apply Extracted Facts to Form
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Evidence Upload */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-900">Upload Exhibits & Documentation</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Invoices, unboxing photographs, payment receipts, or courier dispatch slips.
                Each file receives an exhibit number (C-1, C-2...) and a cryptographic SHA-256 fingerprint.
              </p>
            </div>

            <div className="border-2 border-dashed border-slate-200 hover:border-[#0E6B5C] rounded-lg p-6 text-center cursor-pointer transition-colors bg-slate-50/50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <label htmlFor="file-upload" className="cursor-pointer">
                <span className="text-sm font-medium text-[#0E6B5C] hover:underline">
                  Click to choose evidence files
                </span>
                <span className="text-xs text-slate-500 block mt-1">
                  PDF, PNG, JPG, CSV up to 15MB each
                </span>
                <input
                  id="file-upload"
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {evidenceFiles.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 block">
                  Staged Exhibits ({evidenceFiles.length})
                </span>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md bg-white">
                  {evidenceFiles.map((ev, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#0E6B5C] px-1.5 py-0.5 bg-teal-50 border border-teal-200 rounded">
                          C-{idx + 1}
                        </span>
                        <div>
                          <span className="font-medium text-slate-800">{ev.file.name}</span>
                          <span className="text-[10px] text-slate-400 block font-mono">
                            SHA-256: {ev.hash.slice(0, 16)}...{ev.hash.slice(-8)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {(ev.file.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => setStep(5)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-sm font-medium rounded-md shadow-sm transition-colors"
            >
              Next: Respondent & Final Review <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Respondent Details & Review */}
      {step === 5 && (
        <div className="space-y-6 bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">Respondent Notice Details & Review</h2>
            <p className="text-xs text-slate-500">
              Provide contact details for the counter-party. An expiring 7-day token link will be dispatched immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Respondent Company / Merchant Name *
              </label>
              <input
                type="text"
                value={respondentName}
                onChange={(e) => setRespondentName(e.target.value)}
                placeholder="e.g. ElectroHub India Private Limited"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Respondent Notice Email *
              </label>
              <input
                type="email"
                value={respondentEmail}
                onChange={(e) => setRespondentEmail(e.target.value)}
                placeholder="e.g. operations@electrohub.com"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Respondent Contact Phone (for SMS Notification)
            </label>
            <input
              type="text"
              value={respondentPhone}
              onChange={(e) => setRespondentPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              id="pilot-checkbox"
              type="checkbox"
              checked={isPilot}
              onChange={(e) => setIsPilot(e.target.checked)}
              className="rounded border-slate-300 text-[#0E6B5C] focus:ring-[#0E6B5C]"
            />
            <label htmlFor="pilot-checkbox" className="text-xs text-slate-600">
              Mark as live pilot claim (subject to 48-hour expedited mediation concierge under Mediation Act 2023)
            </label>
          </div>

          {/* Dossier Summary Box */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
              Dossier Summary Preview
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Type</span>
                <span className="font-medium text-slate-900">{selectedTypeObj.label}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Claim Amount</span>
                <span className="font-mono font-bold text-slate-900">₹{Number(claimAmount || 0).toLocaleString('en-IN')}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Order Date</span>
                <span className="font-mono text-slate-900">{orderDate || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Exhibits Staged</span>
                <span className="font-mono text-slate-900">{evidenceFiles.length} file(s)</span>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-slate-200 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || !respondentEmail}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-sm font-medium rounded-md shadow-sm disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? (
                <>Submitting & Logging Audit Hash...</>
              ) : (
                <>
                  <FileCheck className="w-4 h-4" />
                  Sign & Submit Formal Complaint
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 6: Confirmation Screen */}
      {step === 6 && createdCase && (
        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-3 text-green-700 bg-green-50 p-4 rounded-md border border-green-200">
            <CheckCircle className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-green-900">
                Dispute Docket Successfully Initialized & Hash-Chained
              </h2>
              <p className="text-xs text-green-800 mt-0.5">
                Case #{createdCase.case_number} recorded in the tamper-evident ledger.
                7-day respondent notice has been generated.
              </p>
            </div>
          </div>

          {/* Case Identifiers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono p-4 bg-slate-50 rounded-md border border-slate-200">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Case Number</span>
              <span className="font-bold text-slate-900 text-sm">{createdCase.case_number}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Claim Value</span>
              <span className="font-bold text-slate-900 text-sm">₹{createdCase.claim_amount?.toLocaleString('en-IN')}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Response Window</span>
              <span className="font-bold text-amber-700 text-sm flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> 7 Days Countdown
              </span>
            </div>
          </div>

          {/* Secure Invitation Link */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Respondent Secure Invitation Link
              </span>
              <span className="text-[11px] font-mono text-slate-500">Token-based • Single-use OTP protected</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={`http://localhost:3000/respond/${createdCase.invite_token}`}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-md text-slate-700 select-all"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`http://localhost:3000/respond/${createdCase.invite_token}`);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2500);
                }}
                className="px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-md text-xs font-medium text-slate-700 shrink-0 flex items-center gap-1"
              >
                {copiedLink ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                {copiedLink ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              The respondent receives this link via automated notice. You may also share it directly with their legal team.
            </p>
          </div>

          {/* Action Navigation */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <Link
              href="/dev/outbox"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-mono rounded-md"
            >
              Inspect Simulated Email/SMS in Dev Outbox
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <Link
              href={`/disputes/${createdCase.id}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-sm"
            >
              Open Dispute Case Room
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
