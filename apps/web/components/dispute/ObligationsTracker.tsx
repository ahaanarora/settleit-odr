'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Send,
  FileCheck,
  Building,
  Check,
  RotateCcw
} from 'lucide-react';

interface ObligationsTrackerProps {
  caseId: string;
  onObligationUpdated?: () => void;
}

export default function ObligationsTracker({
  caseId,
  onObligationUpdated,
}: ObligationsTrackerProps) {
  const { user, language } = useAuth();
  const isHi = language === 'hi';
  const [obligations, setObligations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Mark Done Dialog State
  const [activeMarkDoneObl, setActiveMarkDoneObl] = useState<any | null>(null);
  const [proofRef, setProofRef] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [submittingMarkDone, setSubmittingMarkDone] = useState(false);

  // Escalate Dialog State
  const [escalatingOblId, setEscalatingOblId] = useState<string | null>(null);

  const loadObligations = async () => {
    try {
      const data = await api.getObligations(caseId);
      setObligations(data);
    } catch (err) {
      console.error('Failed to load obligations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadObligations();
  }, [caseId]);

  const handleMarkDoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMarkDoneObl || !proofRef.trim()) return;
    setSubmittingMarkDone(true);
    try {
      await api.markObligationDone(caseId, activeMarkDoneObl.id, proofRef.trim(), proofNote.trim());
      setActiveMarkDoneObl(null);
      setProofRef('');
      setProofNote('');
      await loadObligations();
      if (onObligationUpdated) onObligationUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to mark obligation complete');
    } finally {
      setSubmittingMarkDone(false);
    }
  };

  const handleConfirm = async (oblId: string, confirmed: boolean) => {
    const actionText = confirmed ? 'confirm receipt and fulfillment of' : 'reject fulfillment of';
    if (!confirm(`Are you sure you want to ${actionText} this obligation?`)) return;

    try {
      await api.confirmObligation(caseId, oblId, confirmed);
      await loadObligations();
      if (onObligationUpdated) onObligationUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to update obligation');
    }
  };

  const handleEscalate = async (oblId: string) => {
    if (!confirm('This will issue a formal default breach notice under Section 28 of the Mediation Act, 2023. Proceed?')) {
      return;
    }
    setEscalatingOblId(oblId);
    try {
      await api.escalateObligation(caseId, oblId);
      await loadObligations();
      if (onObligationUpdated) onObligationUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to record escalation');
    } finally {
      setEscalatingOblId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-mono text-xs flex items-center justify-center gap-2">
        <div className="w-4 h-4 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
        <span>{isHi ? 'अनुपालन दायित्व लोड हो रहे हैं...' : 'Loading performance obligations...'}</span>
      </div>
    );
  }

  if (obligations.length === 0) {
    return (
      <div className="bg-white p-6 rounded-lg border border-slate-200 text-center space-y-2">
        <p className="text-xs text-slate-500 font-mono">
          {isHi ? 'वर्तमान में कोई लंबित अनुपालन दायित्व नहीं है।' : 'No actionable obligations currently pending performance.'}
        </p>
        <p className="text-xs text-slate-400">
          {isHi
            ? 'दोनों पक्षों द्वारा समझौता अनुबंध पर हस्ताक्षर करने के बाद भुगतान या डिलीवरी दायित्व यहाँ दिखाई देंगे।'
            : 'Once the settlement agreement is signed by both parties, contractual obligations (e.g., payment, return of goods) will appear here.'}
        </p>
      </div>
    );
  }

  const allConfirmed = obligations.every((o) => o.status === 'confirmed');
  const pendingCount = obligations.filter((o) => o.status !== 'confirmed').length;

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & CLOSURE STATUS */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-[#0E6B5C]" />
              {isHi ? 'ट्रैक करने योग्य समझौता दायित्व' : 'Trackable Settlement Obligations'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isHi
                ? 'समझौते के बाद भुगतान/डिलीवरी प्रमाण और आपसी पुष्टि की लाइव ट्रैकिंग।'
                : 'Live tracking of post-settlement compliance, proof of payment/delivery, and mutual confirmation.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xs px-2.5 py-1 rounded font-semibold uppercase ${
                allConfirmed
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {allConfirmed ? 'All Obligations Confirmed (Case Closed)' : `${pendingCount} Obligations Pending`}
            </span>
          </div>
        </div>

        {allConfirmed && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3 text-xs text-green-900 font-sans">
            <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
            <div>
              <strong className="block text-sm">Dispute Successfully Resolved and Closed</strong>
              <span>
                All agreed statutory obligations have been executed, verified, and affirmed by both parties under the Mediation Act, 2023.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 2. OBLIGATIONS LIST */}
      <div className="space-y-3">
        {obligations.map((obl, idx) => {
          const isPending = obl.status === 'pending';
          const isCompleted = obl.status === 'completed';
          const isConfirmed = obl.status === 'confirmed';
          const isEscalated = obl.status === 'escalated';

          return (
            <div
              key={obl.id}
              className={`bg-white p-5 rounded-lg border transition-colors space-y-4 text-xs ${
                isConfirmed
                  ? 'border-green-300 bg-green-50/20'
                  : isEscalated
                  ? 'border-red-300 bg-red-50/20'
                  : isCompleted
                  ? 'border-blue-200 bg-blue-50/20'
                  : 'border-slate-200 shadow-xs'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-slate-900 text-sm font-sans">
                    {obl.description}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {obl.amount && obl.amount > 0 && (
                    <span className="font-mono text-sm font-bold text-slate-900">
                      ₹{obl.amount.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span
                    className={`font-mono text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                      isConfirmed
                        ? 'bg-green-100 text-green-800'
                        : isCompleted
                        ? 'bg-blue-100 text-blue-800'
                        : isEscalated
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {obl.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Obligation Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[11px] text-slate-600 bg-slate-50/60 p-3 rounded">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Obligor (Performing Party)</span>
                  <strong className="text-slate-800 font-sans">{obl.obligor_role?.toUpperCase()}</strong>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Compliance Due Date</span>
                  <strong className="text-slate-800">
                    {obl.due_date ? new Date(obl.due_date).toLocaleDateString('en-IN') : 'Within 7 business days'}
                  </strong>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Proof Reference</span>
                  <strong className="text-slate-800">
                    {obl.proof_reference || 'Awaiting fulfillment proof'}
                  </strong>
                </div>
              </div>

              {obl.note && (
                <p className="text-slate-700 italic font-sans bg-white p-2 rounded border border-slate-100 text-xs">
                  Note: "{obl.note}"
                </p>
              )}

              {/* Obligation Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-[11px] font-mono text-slate-400">
                  {isConfirmed && obl.confirmed_at && (
                    <span>Confirmed on {new Date(obl.confirmed_at).toLocaleDateString('en-IN')}</span>
                  )}
                  {isCompleted && obl.completed_at && !isConfirmed && (
                    <span className="text-blue-700">Proof submitted on {new Date(obl.completed_at).toLocaleDateString('en-IN')} - Awaiting counter-party confirmation</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Mark Done button */}
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMarkDoneObl(obl);
                        setProofRef('');
                        setProofNote('');
                      }}
                      className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium shadow-xs transition-colors flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark as Done (Provide Proof)</span>
                    </button>
                  )}

                  {/* Confirm Fulfillment button for counterparty */}
                  {isCompleted && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirm(obl.id, true)}
                        className="px-3 py-1.5 bg-green-700 hover:bg-green-800 text-white rounded text-xs font-medium shadow-xs transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirm Receipt / Fulfillment</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirm(obl.id, false)}
                        className="px-2.5 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded text-xs transition-colors"
                      >
                        Dispute Proof
                      </button>
                    </div>
                  )}

                  {/* Escalate button if pending or disputed */}
                  {(isPending || isCompleted) && !isEscalated && (
                    <button
                      type="button"
                      onClick={() => handleEscalate(obl.id)}
                      disabled={escalatingOblId === obl.id}
                      className="px-2.5 py-1.5 text-red-600 hover:bg-red-50 rounded text-xs font-medium transition-colors flex items-center gap-1"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Escalate Default</span>
                    </button>
                  )}

                  {isEscalated && (
                    <span className="text-red-700 font-semibold font-mono text-xs flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Default Notice Issued under Sec 28
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. MARK DONE MODAL */}
      {activeMarkDoneObl && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Confirm Performance of Obligation
              </h3>
              <button
                type="button"
                onClick={() => setActiveMarkDoneObl(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-mono"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-sans">
              Enter verifiable proof of transaction or physical fulfillment (e.g. Bank UTR / IMPS Ref ID, Courier Tracking AWB number, or Service Report code).
            </p>

            <form onSubmit={handleMarkDoneSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Verifiable Proof Reference ID / UTR / AWB <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={proofRef}
                  onChange={(e) => setProofRef(e.target.value)}
                  placeholder="e.g. UTR-HDFC00012398745 or AWB-98234123"
                  className="w-full p-2 border border-slate-200 rounded font-mono text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Optional Note / Confirmation Details
                </label>
                <textarea
                  value={proofNote}
                  onChange={(e) => setProofNote(e.target.value)}
                  placeholder="e.g. Transferred ₹35,000 via IMPS from HDFC account. Expected to reflect immediately."
                  rows={2}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveMarkDoneObl(null)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMarkDone || !proofRef.trim()}
                  className="px-4 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded font-medium shadow-xs disabled:opacity-50"
                >
                  {submittingMarkDone ? 'Submitting...' : 'Record Proof & Notify'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
