'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  Gavel,
  Calendar,
  Lock,
  Send,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Video,
  FileEdit,
  ShieldCheck,
  Save,
  HelpCircle
} from 'lucide-react';

interface MediationDeskProps {
  caseId: string;
  claimAmount: number;
  currency?: string;
  onActionComplete?: () => void;
}

export default function MediationDesk({
  caseId,
  claimAmount,
  currency = 'INR',
  onActionComplete,
}: MediationDeskProps) {
  const { user, language } = useAuth();
  const isHi = language === 'hi';

  // Private Notes State
  const [privateNotes, setPrivateNotes] = useState('');
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSavedNotice, setNotesSavedNotice] = useState(false);

  // Session Scheduling State
  const [sessionDate, setSessionDate] = useState('');
  const [sessionTime, setSessionTime] = useState('14:00');
  const [meetingLink, setMeetingLink] = useState('https://meet.google.com/set-sett-tle');
  const [sessionInstructions, setSessionInstructions] = useState('Please have your transaction receipts and invoices ready.');
  const [scheduling, setScheduling] = useState(false);
  const [sessionScheduledNotice, setSessionScheduledNotice] = useState(false);

  // Mediator's Proposal State
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [proposalAmount, setProposalAmount] = useState<number>(Math.round(claimAmount * 0.75));
  const [proposalTerms, setProposalTerms] = useState('');
  const [submittingProposal, setSubmittingProposal] = useState(false);

  // AI Override State
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideTitle, setOverrideTitle] = useState('Mediator Equitable Adjustment');
  const [overrideAmount, setOverrideAmount] = useState<number>(Math.round(claimAmount * 0.8));
  const [overrideTerms, setOverrideTerms] = useState('Adjusted based on joint documentary evidence.');
  const [overrideReason, setOverrideReason] = useState('');
  const [submittingOverride, setSubmittingOverride] = useState(false);
  const [overrideError, setOverrideError] = useState<string | null>(null);

  useEffect(() => {
    const loadNotes = async () => {
      try {
        const res = await api.getPrivateNotes(caseId);
        if (res && res.private_notes) {
          setPrivateNotes(res.private_notes);
        }
      } catch (err) {
        console.error('Failed to load private notes', err);
      } finally {
        setLoadingNotes(false);
      }
    };
    loadNotes();
  }, [caseId]);

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      await api.updatePrivateNotes(caseId, privateNotes);
      setNotesSavedNotice(true);
      setTimeout(() => setNotesSavedNotice(false), 3000);
      if (onActionComplete) onActionComplete();
    } catch (err: any) {
      alert(err.message || 'Failed to save private notes');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionDate) {
      alert('Please choose a date for the mediation session');
      return;
    }
    setScheduling(true);
    try {
      const sessionAt = `${sessionDate}T${sessionTime}:00Z`;
      await api.scheduleMediationSession(caseId, {
        session_at: sessionAt,
        meeting_link: meetingLink.trim(),
        instructions: sessionInstructions.trim(),
      });
      setSessionScheduledNotice(true);
      setTimeout(() => setSessionScheduledNotice(false), 4000);
      if (onActionComplete) onActionComplete();
    } catch (err: any) {
      alert(err.message || 'Failed to schedule session');
    } finally {
      setScheduling(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposalAmount || !proposalTerms.trim()) {
      alert('Please fill in both the proposal amount and binding terms');
      return;
    }
    setSubmittingProposal(true);
    try {
      await api.submitMediatorProposal(caseId, {
        offer_type: 'partial_refund',
        amount: Number(proposalAmount),
        terms: proposalTerms.trim(),
        currency,
        expires_in_days: 5,
      });
      setShowProposalModal(false);
      setProposalTerms('');
      if (onActionComplete) onActionComplete();
    } catch (err: any) {
      alert(err.message || 'Failed to submit mediator proposal');
    } finally {
      setSubmittingProposal(false);
    }
  };

  const handleSubmitOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    setOverrideError(null);
    if (!overrideReason.trim() || overrideReason.trim().length < 10) {
      setOverrideError('A mandatory written justification (minimum 10 characters) is required to override AI recommendation under platform rules.');
      return;
    }
    setSubmittingOverride(true);
    try {
      await api.submitMediatorOverride({
        case_id: caseId,
        title: overrideTitle.trim(),
        amount: Number(overrideAmount),
        currency,
        terms: overrideTerms.trim(),
        fairness_score: 92,
        justification: overrideReason.trim(),
      });
      setShowOverrideModal(false);
      setOverrideReason('');
      if (onActionComplete) onActionComplete();
    } catch (err: any) {
      setOverrideError(err.message || 'Failed to record AI override');
    } finally {
      setSubmittingOverride(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP BANNER */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2.5 py-0.5 rounded font-semibold uppercase bg-teal-100 text-teal-800 border border-teal-200">
              {isHi ? 'मध्यस्थ कार्यक्षेत्र' : 'Mediator Workbench'}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {isHi ? 'मध्यस्थता अधिनियम, 2023 के तहत सशक्त' : 'Empowered under Mediation Act, 2023'}
            </span>
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-1">
            {isHi ? 'प्रमाणित मध्यस्थ सुलह नियंत्रण' : 'Certified Mediator Conciliation Controls'}
          </h2>
          <p className="text-xs text-slate-500">
            {isHi
              ? 'स्वतंत्र मध्यस्थ उपकरण: गोपनीय कॉकस नोट्स, संयुक्त वीडियो सत्र, मध्यस्थ प्रस्ताव और ऑडिट योग्य AI ओवरराइड।'
              : 'Independent mediator intervention tools: confidential caucuses, joint video sessions, mediator proposals, and auditable AI overrides.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowProposalModal(true)}
            className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>{isHi ? 'मध्यस्थ प्रस्ताव जारी करें' : "Issue Mediator's Proposal"}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowOverrideModal(true)}
            className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5"
          >
            <Scale className="w-3.5 h-3.5 text-[#0E6B5C]" />
            <span>{isHi ? 'AI सुझाव ओवरराइड करें' : 'Override AI Suggestion'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 2. PRIVATE MEDIATOR NOTES (STRICTLY CONFIDENTIAL) */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                {isHi ? 'गोपनीय मध्यस्थ नोट्स (कॉकस)' : 'Confidential Mediator Notes (Caucus)'}
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-50 text-amber-800 rounded border border-amber-200">
              {isHi ? 'दोनों पक्षों से गुप्त' : 'Hidden from both parties'}
            </span>
          </div>

          <p className="text-xs text-slate-500">
            {isHi
              ? 'निजी चर्चाओं के अवलोकन दर्ज करें। ये नोट्स केवल नियुक्त मध्यस्थ और प्रशासक के लिए हैं।'
              : 'Record observations from private caucus discussions. These notes are encrypted and accessible exclusively to appointed mediators and the case administrator.'}
          </p>

          <div className="space-y-3">
            <textarea
              value={privateNotes}
              onChange={(e) => setPrivateNotes(e.target.value)}
              placeholder={isHi ? 'उदा. शिकायतकर्ता देरी से अधिक नाराज़ है...' : 'e.g. Complainant is primarily frustrated with delay rather than financial loss. Respondent is willing to offer ₹35,000 if complainant agrees to delete negative public review...'}
              rows={6}
              className="w-full p-3 border border-slate-200 rounded-md text-xs font-mono focus:ring-1 focus:ring-[#0E6B5C] bg-slate-50/50"
            />

            <div className="flex items-center justify-between">
              {notesSavedNotice ? (
                <span className="text-xs text-green-700 font-mono flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {isHi ? 'गोपनीय रूप से सहेजा गया' : 'Saved Privately'}
                </span>
              ) : (
                <span className="text-[11px] font-mono text-slate-400">
                  {isHi ? 'मध्यस्थ द्वारा अंतिम अपडेट' : 'Last updated by mediator'}
                </span>
              )}

              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingNotes ? (isHi ? 'सहेजा जा रहा है...' : 'Saving...') : (isHi ? 'निजी नोट्स सहेजें' : 'Save Private Notes')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. SCHEDULE JOINT CONCILIATION SESSION */}
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0E6B5C]" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                {isHi ? 'संयुक्त वर्चुअल सत्र निर्धारित करें' : 'Schedule Joint Virtual Session'}
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {isHi ? 'आउटबॉक्स द्वारा दोनों पक्षों को सूचना' : 'Notifies both parties via Outbox'}
            </span>
          </div>

          <form onSubmit={handleScheduleSession} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Session Date</label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Time (IST)</label>
                <input
                  type="time"
                  value={sessionTime}
                  onChange={(e) => setSessionTime(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Secure Video Link</label>
              <input
                type="url"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full p-2 border border-slate-200 rounded text-xs font-mono focus:ring-1 focus:ring-[#0E6B5C]"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Instructions for Parties</label>
              <textarea
                value={sessionInstructions}
                onChange={(e) => setSessionInstructions(e.target.value)}
                placeholder="Instructions on documents or readiness..."
                rows={2}
                className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {sessionScheduledNotice ? (
                <span className="text-xs text-green-700 font-mono flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Notice Dispatched to Outbox!
                </span>
              ) : (
                <Link
                  href="/dev/outbox"
                  target="_blank"
                  className="text-[11px] font-mono text-[#0E6B5C] hover:underline"
                >
                  Verify Notices in Outbox →
                </Link>
              )}

              <button
                type="submit"
                disabled={scheduling}
                className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Video className="w-3.5 h-3.5" />
                <span>{scheduling ? 'Scheduling...' : 'Dispatch Session Notice'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 4. MODAL: ISSUE MEDIATOR'S PROPOSAL */}
      {showProposalModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Gavel className="w-4 h-4 text-[#0E6B5C]" />
                <h3 className="text-sm font-bold text-slate-900">
                  Issue Neutral Mediator's Proposal
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProposalModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-mono"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Formulate a non-binding equitable recommendation based on both parties' positions, documentary evidence, and statutory standards under the Mediation Act, 2023.
            </p>

            <form onSubmit={handleSubmitProposal} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Recommended Settlement Amount (₹)
                </label>
                <input
                  type="number"
                  value={proposalAmount}
                  onChange={(e) => setProposalAmount(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded font-mono text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Proposed Terms & Balanced Obligations
                </label>
                <textarea
                  value={proposalTerms}
                  onChange={(e) => setProposalTerms(e.target.value)}
                  placeholder="e.g. In full settlement, Respondent shall refund ₹35,000 within 5 business days, and Complainant shall return the delivered hardware at Respondent's logistics expense."
                  rows={4}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProposalModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingProposal}
                  className="px-4 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded font-medium shadow-xs disabled:opacity-50"
                >
                  {submittingProposal ? 'Publishing...' : 'Publish Proposal to Ladder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: AI OVERRIDE TOOL WITH MANDATORY WRITTEN JUSTIFICATION */}
      {showOverrideModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Override AI Recommendation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-mono"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 space-y-1">
              <span className="font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Mandated Platform Governance Rule:
              </span>
              <p>
                The AI strictly assists and never decides. Human mediators may modify or override any AI proposal, provided a written reason is permanently logged to the SHA-256 audit ledger.
              </p>
            </div>

            {overrideError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
                {overrideError}
              </div>
            )}

            <form onSubmit={handleSubmitOverride} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Override Proposal Title</label>
                <input
                  type="text"
                  value={overrideTitle}
                  onChange={(e) => setOverrideTitle(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Equitable Amount (₹)</label>
                <input
                  type="number"
                  value={overrideAmount}
                  onChange={(e) => setOverrideAmount(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded font-mono text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjusted Terms</label>
                <textarea
                  value={overrideTerms}
                  onChange={(e) => setOverrideTerms(e.target.value)}
                  rows={2}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mandatory Written Justification for Override <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="Explain why the automated benchmark was unsuitable (e.g., 'Complainant incurred ancillary storage expenses not captured in the default statutory matrix; adjusted upwards by ₹3,500 after reviewing Exhibit C-2.')"
                  rows={3}
                  className="w-full p-2 border border-slate-200 rounded text-xs font-mono focus:ring-1 focus:ring-[#0E6B5C]"
                  required
                />
                <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                  Minimum 10 characters required. Sealed into SHA-256 ledger block.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="px-3 py-1.5 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingOverride || overrideReason.trim().length < 10}
                  className="px-4 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded font-medium shadow-xs disabled:opacity-50"
                >
                  {submittingOverride ? 'Recording to Ledger...' : 'Seal Override into Ledger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
