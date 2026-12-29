'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Printer,
  ExternalLink,
  Lock,
  KeyRound,
  AlertTriangle,
  ChevronRight
} from 'lucide-react';

interface SettlementAgreementViewerProps {
  caseId: string;
  onSigned?: () => void;
}

export default function SettlementAgreementViewer({
  caseId,
  onSigned,
}: SettlementAgreementViewerProps) {
  const { user, language } = useAuth();
  const isHi = language === 'hi';
  const [agreement, setAgreement] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingRole, setSigningRole] = useState<'complainant' | 'respondent' | null>(null);
  const [otpInput, setOtpInput] = useState('123456');
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);

  const loadAgreement = async () => {
    try {
      const data = await api.getAgreement(caseId);
      setAgreement(data);
    } catch (err) {
      console.error('Failed to load settlement agreement', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgreement();
  }, [caseId]);

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signingRole) return;
    setSignError(null);
    setSigning(true);
    try {
      await api.signAgreement(caseId, otpInput.trim(), signingRole);
      setSigningRole(null);
      await loadAgreement();
      if (onSigned) onSigned();
    } catch (err: any) {
      setSignError(err.message || 'Signature verification failed');
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-mono text-xs flex items-center justify-center gap-2">
        <div className="w-4 h-4 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
        <span>{isHi ? 'समझौता अनुबंध लोड हो रहा है...' : 'Loading settlement agreement docket...'}</span>
      </div>
    );
  }

  if (!agreement) {
    return (
      <div className="bg-white p-6 rounded-lg border border-slate-200 text-center space-y-2">
        <p className="text-xs text-slate-500 font-mono">
          {isHi ? 'इस विवाद के लिए अभी तक कोई समझौता अनुबंध तैयार नहीं हुआ है।' : 'No settlement agreement has been generated yet for this dispute.'}
        </p>
        <p className="text-xs text-slate-400">
          {isHi
            ? 'समझौता सीढ़ी (Negotiation Ladder) में प्रस्ताव स्वीकार होते ही अनुबंध स्वतः तैयार हो जाता है।'
            : 'An agreement is automatically generated once an offer is mutually accepted in the Negotiation Ladder.'}
        </p>
      </div>
    );
  }

  const isFullySigned = agreement.status === 'fully_signed';
  const cSigned = !!agreement.complainant_signed_at;
  const rSigned = !!agreement.respondent_signed_at;

  const pdfUrl = `http://127.0.0.1:8000/api/v1/cases/${caseId}/agreement/pdf`;

  return (
    <div className="space-y-6">
      {/* 1. STATUS BANNER & DOWNLOAD ACTIONS */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xs px-2.5 py-0.5 rounded font-semibold uppercase ${
                isFullySigned
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {isFullySigned
                ? (isHi ? 'पूर्णतः हस्ताक्षरित एवं निष्पादित' : 'Fully Signed & Executed')
                : (isHi ? 'ई-हस्ताक्षर की प्रतीक्षा' : 'Awaiting E-Signatures')}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {isHi ? 'कोड:' : 'Code:'} <strong className="text-slate-800">{agreement.verification_code}</strong>
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-1">
            {isHi ? 'मध्यस्थता अधिनियम, 2023 के अंतर्गत समझौता अनुबंध' : 'Settlement Agreement under Mediation Act, 2023'}
          </h2>
          <p className="text-xs text-slate-500">
            {isHi
              ? 'SHA-256 ऑडिट लेजर सील सहित बाध्यकारी वैधानिक समझौता प्रमाणपत्र।'
              : 'Binding statutory settlement certificate with cryptographic SHA-256 audit ledger seal.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-sm transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isHi ? 'आधिकारिक PDF डाउनलोड करें' : 'Download Official PDF'}</span>
          </a>
          <Link
            href={`/verify?code=${agreement.verification_code}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-md transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0E6B5C]" />
            <span>{isHi ? 'सार्वजनिक सत्यापन' : 'Public Verify'}</span>
          </Link>
        </div>
      </div>

      {/* 2. FORMAL LEGAL AGREEMENT PAPER PREVIEW */}
      <div className="bg-white border border-slate-300 rounded-lg shadow-sm p-8 sm:p-12 font-serif text-slate-900 space-y-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center border-b-2 border-slate-900 pb-6 space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-widest text-slate-500">
            Government of India • Online Dispute Resolution Protocol
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            MEDIATED SETTLEMENT AGREEMENT
          </h1>
          <p className="text-xs font-sans text-slate-600 max-w-lg mx-auto">
            Formulated pursuant to <strong>Section 27 of the Mediation Act, 2023</strong> and authenticated via the SettleIt Cryptographic Ledger.
          </p>
          <div className="font-mono text-xs text-slate-700 pt-2 flex justify-center gap-6">
            <span>Docket: <strong>{caseId}</strong></span>
            <span>Date: <strong>{new Date().toLocaleDateString('en-IN')}</strong></span>
            <span>Auth Code: <strong>{agreement.verification_code}</strong></span>
          </div>
        </div>

        {/* Parties */}
        <div className="space-y-4 font-sans text-xs">
          <h3 className="font-serif font-bold text-sm text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            1. PARTIES TO THE SETTLEMENT
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">Party of the First Part (Complainant)</span>
              <strong className="text-slate-900 text-sm font-sans block">{agreement.complainant_name}</strong>
              <span className="text-slate-500 font-mono text-[11px] block">{agreement.complainant_email}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">Party of the Second Part (Respondent)</span>
              <strong className="text-slate-900 text-sm font-sans block">{agreement.respondent_name}</strong>
              <span className="text-slate-500 font-mono text-[11px] block">{agreement.respondent_email}</span>
            </div>
          </div>
        </div>

        {/* Dispute Background */}
        <div className="space-y-2 text-xs font-sans leading-relaxed">
          <h3 className="font-serif font-bold text-sm text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            2. RECITALS & REASON FOR DISPUTE
          </h3>
          <p className="text-slate-700">
            WHEREAS, the Complainant filed a formal online dispute docket concerning <em>{agreement.dispute_title}</em> alleging non-fulfillment and financial loss assessed at ₹{agreement.settlement_amount?.toLocaleString('en-IN')};
          </p>
          <p className="text-slate-700">
            AND WHEREAS, the Parties engaged in structured conciliation on the SettleIt platform and have voluntarily resolved all differences on the terms set forth herein.
          </p>
        </div>

        {/* Settlement Terms */}
        <div className="space-y-3 text-xs font-sans leading-relaxed">
          <h3 className="font-serif font-bold text-sm text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
            3. AGREED SETTLEMENT TERMS & CONSIDERATION
          </h3>
          <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-md">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-teal-200/60 font-mono">
              <span className="text-teal-900 font-bold uppercase text-[11px]">Agreed Consideration</span>
              <span className="text-base font-bold text-[#0E6B5C]">
                ₹{agreement.settlement_amount?.toLocaleString('en-IN')} ({agreement.currency})
              </span>
            </div>
            <p className="text-slate-800 font-sans leading-relaxed whitespace-pre-wrap">
              {agreement.terms}
            </p>
          </div>
        </div>

        {/* Obligations Clause */}
        {agreement.obligations && agreement.obligations.length > 0 && (
          <div className="space-y-3 text-xs font-sans leading-relaxed">
            <h3 className="font-serif font-bold text-sm text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1">
              4. SCHEDULE OF COMPLIANCE & PERFORMANCE
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded">
              {agreement.obligations.map((obl: any, idx: number) => (
                <div key={obl.id || idx} className="p-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-400 font-bold">{idx + 1}.</span>
                    <span className="text-slate-800 font-medium">{obl.description}</span>
                  </div>
                  <div className="text-right font-mono text-[11px]">
                    <span className="text-slate-500">Due: </span>
                    <strong className="text-slate-900">
                      {obl.due_date ? new Date(obl.due_date).toLocaleDateString('en-IN') : 'Within 7 business days'}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Consent & Enforcement Clause */}
        <div className="space-y-2 text-xs font-sans leading-relaxed border-t border-slate-200 pt-4">
          <h3 className="font-serif font-bold text-sm text-slate-900 uppercase tracking-wide">
            5. STATUTORY CONSENT & ENFORCEABILITY
          </h3>
          <p className="text-slate-600 text-[11px]">
            In accordance with <strong>Section 27(2) and Section 28 of the Mediation Act, 2023</strong>, this mediated settlement agreement shall be final, binding, and enforceable in the same manner as a judgment or decree of a court of law. Neither party shall seek re-litigation on matters settled hereunder.
          </p>
        </div>

        {/* Signatures Block */}
        <div className="space-y-4 pt-6 border-t-2 border-slate-900 font-sans">
          <h3 className="font-serif font-bold text-sm text-slate-900 uppercase tracking-wide">
            6. DIGITAL SIGNATURE VERIFICATION (OTP E-SIGN)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Complainant Signature Chip */}
            <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Complainant E-Signature</span>
                {cSigned ? (
                  <span className="font-mono text-[10px] px-2 py-0.5 bg-green-100 text-green-800 rounded font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Signed
                  </span>
                ) : (
                  <span className="font-mono text-[10px] px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Pending OTP
                  </span>
                )}
              </div>

              {cSigned ? (
                <div className="space-y-1 font-mono text-[10px] text-slate-500 pt-1">
                  <div>Timestamp: {new Date(agreement.complainant_signed_at).toLocaleString('en-IN')}</div>
                  <div className="truncate select-all text-slate-700">Digest: {agreement.complainant_signature_hash}</div>
                </div>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSigningRole('complainant');
                      setOtpInput('123456');
                    }}
                    className="w-full py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded font-medium text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Sign as Complainant (OTP)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Respondent Signature Chip */}
            <div className="p-4 border border-slate-200 rounded-lg space-y-2 bg-slate-50">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Respondent E-Signature</span>
                {rSigned ? (
                  <span className="font-mono text-[10px] px-2 py-0.5 bg-green-100 text-green-800 rounded font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Signed
                  </span>
                ) : (
                  <span className="font-mono text-[10px] px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Pending OTP
                  </span>
                )}
              </div>

              {rSigned ? (
                <div className="space-y-1 font-mono text-[10px] text-slate-500 pt-1">
                  <div>Timestamp: {new Date(agreement.respondent_signed_at).toLocaleString('en-IN')}</div>
                  <div className="truncate select-all text-slate-700">Digest: {agreement.respondent_signature_hash}</div>
                </div>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSigningRole('respondent');
                      setOtpInput('123456');
                    }}
                    className="w-full py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded font-medium text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Sign as Respondent (OTP)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tamper Seal Footer */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[10px] font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-[#0E6B5C]" />
            <span>SHA-256 Ledger Root: {agreement.audit_hash?.slice(0, 32)}...</span>
          </div>
          <div>Verification: /verify?code={agreement.verification_code}</div>
        </div>
      </div>

      {/* 3. OTP SIGNATURE MODAL DIALOG */}
      {signingRole && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#0E6B5C]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Authenticate E-Signature ({signingRole.toUpperCase()})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSigningRole(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-mono"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              To affirm your voluntary acceptance of this mediated settlement, enter the 6-digit one-time passcode sent to your registered address.
            </p>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 space-y-1">
              <span className="font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Dev Mode Outbox OTP:
              </span>
              <p>
                Default test OTP is <strong className="font-mono">123456</strong>. You can inspect the actual dispatched security notice in the{' '}
                <Link href="/dev/outbox" target="_blank" className="underline font-semibold">
                  Dev Outbox
                </Link>.
              </p>
            </div>

            {signError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                {signError}
              </div>
            )}

            <form onSubmit={handleSign} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  6-Digit One-Time Verification Passcode
                </label>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  maxLength={6}
                  placeholder="123456"
                  className="w-full text-center tracking-widest font-mono text-lg py-2 border border-slate-200 rounded focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSigningRole(null)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-700 text-xs rounded hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={signing || otpInput.length < 6}
                  className="px-4 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs rounded font-medium shadow-xs disabled:opacity-50"
                >
                  {signing ? 'Affixing Seal...' : 'Confirm & Affix Digital Seal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
