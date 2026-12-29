'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Lock,
  FileText,
  Calendar,
  ExternalLink,
  ArrowRight,
  Printer
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

function VerifyContent() {
  const { language } = useAuth();
  const isHi = language === 'hi';
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('code') || searchParams.get('case') || '';

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const performVerification = async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await api.verifyCertificate(q.trim());
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Verification search failed. No record matching identifier.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      performVerification(initialQuery);
    }
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performVerification(queryInput);
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 space-y-8 font-sans">
      {/* Header Banner */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-50 border border-teal-200 text-[#0E6B5C] rounded-full text-xs font-mono font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{isHi ? 'वैधानिक प्रमाणपत्र सार्वजनिक सत्यापन रजिस्ट्री' : 'Statutory Certificate Public Verification Registry'}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 tracking-tight">
          {isHi ? 'मध्यस्थता समझौता प्रमाणपत्र सत्यापित करें' : 'Verify Mediated Settlement Certificate'}
        </h1>
        <p className="text-xs text-slate-500 max-w-xl mx-auto leading-relaxed">
          {isHi ? (
            <>
              <strong>मध्यस्थता अधिनियम, 2023 (धारा 27)</strong> के तहत हुए समझौतों, ऑडिट श्रृंखला की निरंतरता और डिजिटल हस्ताक्षर को सार्वजनिक रूप से जांचें।
            </>
          ) : (
            <>
              Authenticate mediated settlements, court referrals, and arbitral consent awards rendered pursuant to the{' '}
              <strong>Mediation Act, 2023 (Section 27)</strong>. Publicly check tamper continuity and digital signatures.
            </>
          )}
        </p>
      </div>

      {/* Verification Query Input Card */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            {isHi ? 'सत्यापन कोड या केस नंबर दर्ज करें' : 'Enter Verification Code or Dispute Case Docket Number'}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="e.g. SET-VERIFY-C7F03B5409 or SET-2026-1001 or case-01"
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded text-xs font-mono focus:ring-1 focus:ring-[#0E6B5C]"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading || !queryInput.trim()}
              className="px-4 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium font-mono shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5 shrink-0"
            >
              {loading ? (isHi ? 'सत्यापन जारी...' : 'Verifying...') : (isHi ? 'सत्यापित करें' : 'Verify Authenticity')}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span>Quick test:</span>
              <button
                type="button"
                onClick={() => {
                  setQueryInput('SET-VERIFY-C7F03B5409');
                  performVerification('SET-VERIFY-C7F03B5409');
                }}
                className="px-2 py-0.5 rounded bg-teal-50 text-[#0E6B5C] border border-teal-200 hover:bg-teal-100 font-semibold transition-colors"
              >
                SET-VERIFY-C7F03B5409
              </button>
              <button
                type="button"
                onClick={() => {
                  setQueryInput('SET-2026-1001');
                  performVerification('SET-2026-1001');
                }}
                className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 font-semibold transition-colors"
              >
                SET-2026-1001
              </button>
            </div>
            <span>Cryptographic SHA-256 Ledger Validation</span>
          </div>
        </form>
      </div>

      {/* Error / Not Found Display */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-xs text-red-900">
          <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="block text-sm">Certificate Record Not Found</strong>
            <p className="leading-relaxed">{error}</p>
            <p className="text-[11px] text-red-700 font-mono">
              Please double check the identifier or consult the issuing case manager.
            </p>
          </div>
        </div>
      )}

      {/* Verification Result Card */}
      {result && (
        <div className="space-y-6">
          {/* Status Alert Banner */}
          <div
            className={`p-5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              result.status === 'genuine'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : result.status === 'pending'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-red-50 border-red-300 text-red-950'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.status === 'genuine' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : result.status === 'pending' ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide">
                  {result.status === 'genuine'
                    ? 'Authentic & Valid Mediated Settlement Certificate'
                    : result.status === 'pending'
                    ? 'Dispute Active — In Conciliation Proceedings'
                    : 'Unverified or Tampered Certificate'}
                </h3>
                <p className="text-xs mt-0.5 opacity-90 leading-relaxed font-sans">
                  {result.detail_message}
                </p>
              </div>
            </div>

            {result.verification_code && (
              <div className="text-right shrink-0 font-mono text-xs">
                <span className="text-[10px] uppercase opacity-75 block">Certificate Code</span>
                <span className="font-bold">{result.verification_code}</span>
              </div>
            )}
          </div>

          {/* Detailed Certificate Registry Data */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 sm:p-8 space-y-6 font-sans">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block tracking-widest">
                  Public Verification Registry Entry
                </span>
                <h2 className="text-base font-bold text-slate-900 mt-0.5">
                  Docket #{result.case_number}
                </h2>
              </div>
              <span className="px-2.5 py-0.5 bg-slate-100 rounded text-xs font-mono text-slate-700 uppercase font-semibold">
                {result.dispute_type?.replace('_', ' ') || 'Dispute'}
              </span>
            </div>

            {/* Privacy-Protected Party Initials */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#0E6B5C]" />
                  Statutory Privacy Masking (Initials Only)
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  DPDPA 2023 Protected
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Complainant Initials</span>
                  <strong className="text-base text-slate-900">{result.complainant_initials}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase block">Respondent Initials</span>
                  <strong className="text-base text-slate-900">{result.respondent_initials}</strong>
                </div>
              </div>
            </div>

            {/* Cryptographic Ledger & Audit Hash Data */}
            <div className="space-y-3 text-xs">
              <h3 className="font-bold text-slate-900 uppercase text-[11px] tracking-wide text-slate-500 font-mono">
                Cryptographic Audit Ledger Seal
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-[11px]">
                <div className="p-3 bg-white rounded border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block">Governing Statute</span>
                  <strong className="text-slate-800">{result.governing_law}</strong>
                </div>
                <div className="p-3 bg-white rounded border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block">Ledger Continuity</span>
                  <strong className="text-green-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {result.total_blocks} Blocks Verified
                  </strong>
                </div>
                <div className="p-3 bg-white rounded border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase block">Settlement Date</span>
                  <strong className="text-slate-800">
                    {result.settled_at ? new Date(result.settled_at).toLocaleDateString('en-IN') : 'In Conciliation'}
                  </strong>
                </div>
              </div>

              {result.audit_leaf_hash && (
                <div className="p-3 bg-slate-900 text-white rounded font-mono text-[11px] space-y-1">
                  <span className="text-[10px] text-slate-400 uppercase block">SHA-256 Ledger Leaf Hash</span>
                  <span className="select-all block truncate text-emerald-400 font-bold">
                    {result.audit_leaf_hash}
                  </span>
                </div>
              )}
            </div>

            {/* Direct Official PDF Access if genuine */}
            {result.status === 'genuine' && (
              <div className="pt-2 flex justify-end">
                <a
                  href={`http://127.0.0.1:8000/api/v1/cases/${result.case_number}/agreement/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium transition-colors shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Download Verified Agreement PDF</span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PublicVerifyPage() {
  return (
    <Suspense fallback={
      <div className="max-w-4xl mx-auto py-12 px-4 text-center">
        <div className="w-8 h-8 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-500 font-mono">Initializing National Verification Registry...</p>
      </div>
    }>
      <VerifyContent />
    </Suspense>
  );
}
