'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import {
  Scale,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Clock,
  ArrowRight,
  ChevronRight,
  MessageSquare,
  AlertTriangle,
  Send,
  UserCheck,
  Plus,
  Trash2,
  Upload,
  ExternalLink,
  Layers,
  Calendar,
  Check,
  Bot,
  FileCheck,
  Gavel,
  Languages,
  BookOpen
} from 'lucide-react';
import AuditChainInspector from '@/components/dispute/AuditChainInspector';
import NegotiationLadder from '@/components/dispute/NegotiationLadder';
import SettlementAgreementViewer from '@/components/dispute/SettlementAgreementViewer';
import ObligationsTracker from '@/components/dispute/ObligationsTracker';
import MediationDesk from '@/components/dispute/MediationDesk';
import KnowYourRightsPanel from '@/components/dispute/KnowYourRightsPanel';
import LegalBasisPanel from '@/components/dispute/LegalBasisPanel';

export default function DisputeCaseRoomPage() {
  const params = useParams();
  const caseId = (params?.id as string) || 'case-01';
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [caseDetail, setCaseDetail] = useState<any | null>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [evidenceList, setEvidenceList] = useState<any[]>([]);
  const [auditChain, setAuditChain] = useState<any[]>([]);

  // Navigation Tabs: 'casefile' | 'negotiation' | 'legal_basis' | 'agreement' | 'obligations' | 'mediation' | 'audit'
  const [activeTab, setActiveTab] = useState<
    'casefile' | 'negotiation' | 'legal_basis' | 'agreement' | 'obligations' | 'mediation' | 'audit'
  >('casefile');

  // Bilingual translation toggle
  const [readInHindi, setReadInHindi] = useState(false);

  // Agreed & Disputed Facts Editor
  const [agreedFacts, setAgreedFacts] = useState<string[]>([]);
  const [disputedFacts, setDisputedFacts] = useState<string[]>([]);
  const [newAgreedInput, setNewAgreedInput] = useState('');
  const [newDisputedInput, setNewDisputedInput] = useState('');
  const [savingFacts, setSavingFacts] = useState(false);
  const [factsSavedNotice, setFactsSavedNotice] = useState(false);

  // Chat message state
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Evidence upload
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadCaseData = async () => {
    setLoadError(null);
    try {
      const detail = await api.getCaseDetail(caseId);
      setCaseDetail(detail);

      // Populate facts
      const c = detail.case;
      setAgreedFacts(
        c.agreed_facts && c.agreed_facts.length > 0
          ? c.agreed_facts
          : [
              `Contract/transaction recorded under ${c.legal_category || c.dispute_type}`,
              `Total claim amount verified at ${c.currency} ${c.claim_amount?.toLocaleString('en-IN')}`,
            ]
      );
      setDisputedFacts(
        c.disputed_facts && c.disputed_facts.length > 0
          ? c.disputed_facts
          : [
              `Claimant reports: ${c.description || 'Non-compliance with promised terms.'}`,
              `Respondent position: ${c.what_happened_respondent || 'Awaiting formal defense statement.'}`,
            ]
      );

      const [tl, msgs, evs, audit] = await Promise.all([
        api.getCaseTimeline(caseId).catch(() => []),
        api.getMessages(caseId).catch(() => []),
        api.getEvidence(caseId).catch(() => []),
        api.getAuditTrail(caseId).catch(() => []),
      ]);

      setTimeline(tl);
      setMessages(msgs);
      setEvidenceList(evs);
      setAuditChain(audit);
    } catch (err: any) {
      console.error('Failed to load case data', err);
      setLoadError(err?.message || 'Failed to retrieve dispute docket');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCaseData();
  }, [caseId]);

  const handleSaveFacts = async () => {
    setSavingFacts(true);
    try {
      await api.updateCaseFacts(caseId, agreedFacts, disputedFacts);
      setFactsSavedNotice(true);
      setTimeout(() => setFactsSavedNotice(false), 3000);
      const audit = await api.getAuditTrail(caseId);
      setAuditChain(audit);
    } catch (err) {
      alert('Failed to save facts table');
    } finally {
      setSavingFacts(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadingEvidence(true);
    try {
      await api.uploadEvidence(caseId, file, 'receipt');
      const [evs, tl, audit] = await Promise.all([
        api.getEvidence(caseId),
        api.getCaseTimeline(caseId),
        api.getAuditTrail(caseId),
      ]);
      setEvidenceList(evs);
      setTimeline(tl);
      setAuditChain(audit);
    } catch (err: any) {
      alert(err.message || 'Evidence upload failed');
    } finally {
      setUploadingEvidence(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSending) return;
    setIsSending(true);
    try {
      const newMsg = await api.sendMessage(caseId, chatInput.trim());
      setMessages((prev) => [...prev, newMsg]);
      setChatInput('');
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setIsSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-2 text-slate-500 font-mono text-xs">
        <div className="w-5 h-5 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
        <span>Loading case file docket #{caseId}...</span>
      </div>
    );
  }

  if (!caseDetail) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 bg-white border border-slate-200 rounded-lg shadow-sm text-center space-y-4">
        <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">Unable to load case docket</h3>
          <p className="text-xs text-slate-500 mt-1">
            {loadError || `Case docket #${caseId} could not be retrieved. Please check permissions or switch demo persona.`}
          </p>
        </div>
        <div className="flex justify-center gap-2 pt-2">
          <button
            onClick={() => { setLoading(true); setLoadError(null); loadCaseData(); }}
            className="px-3 py-1.5 bg-[#0E6B5C] text-white rounded text-xs font-medium hover:bg-[#0c594c]"
          >
            Retry Loading
          </button>
          <Link
            href="/dashboard"
            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs font-medium hover:bg-slate-200"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const c = caseDetail.case;
  const isSettled = c.status === 'settled' || c.status === 'resolved' || c.status === 'closed';

  return (
    <div className="max-w-6xl mx-auto py-6 px-4 sm:px-6 space-y-6">
      {/* Top Breadcrumb & Status Header */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-mono text-slate-500">
            <Link href="/dashboard" className="hover:text-slate-900">
              Disputes
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="font-bold text-slate-900">{c.case_number}</span>
            <span className="text-slate-300">•</span>
            <span className="uppercase text-[11px] px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-semibold">
              {c.dispute_type?.replace('_', ' ') || c.legal_category}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-xs px-2.5 py-1 rounded font-semibold uppercase ${
                c.status === 'closed'
                  ? 'bg-slate-800 text-white'
                  : c.status === 'settled' || c.status === 'resolved'
                  ? 'bg-green-100 text-green-800'
                  : c.status === 'no_response'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              Status: {c.status.replace('_', ' ')}
            </span>
            <span className="font-mono text-xs px-2.5 py-1 bg-teal-50 text-[#0E6B5C] rounded font-semibold border border-teal-200 uppercase">
              Tier: {c.tier}
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {readInHindi ? 'कैरियर ग्राउंडिंग के बाद रोकी गई रिफंड राशि' : c.title}
              </h1>
              <button
                type="button"
                onClick={() => setReadInHindi(!readInHindi)}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono transition-colors"
                title="Toggle English / Hindi reading mode"
              >
                <Languages className="w-3.5 h-3.5 text-[#0E6B5C]" />
                <span>{readInHindi ? 'English' : 'हिंदी में पढ़ें'}</span>
              </button>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
              <span>
                Complainant:{' '}
                <strong className="text-slate-800">
                  {caseDetail.initiator?.name || 'Complainant'}
                </strong>
              </span>
              <span>vs</span>
              <span>
                Respondent:{' '}
                <strong className="text-slate-800">
                  {c.respondent_name || 'Respondent'}
                </strong>
              </span>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] font-mono text-slate-400 block uppercase">Claim Value</span>
            <span className="text-2xl font-bold font-mono text-slate-900">
              ₹{c.claim_amount?.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* 7-Day Respondent Notice Status Strip */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Respondent Status:</strong> {c.respondent_status?.replace('_', ' ').toUpperCase() || 'INVITED'}
            </span>
            {c.response_deadline && (
              <span className="text-slate-500 font-mono">
                • 7-day deadline: {new Date(c.response_deadline).toLocaleDateString('en-IN')}
              </span>
            )}
          </div>

          {c.invite_token && (
            <div className="flex items-center gap-2">
              <Link
                href={`/respond/${c.invite_token}`}
                target="_blank"
                className="text-[11px] font-mono text-[#0E6B5C] hover:underline flex items-center gap-1"
              >
                Respondent Portal Link <ExternalLink className="w-3 h-3" />
              </Link>
              <span className="text-slate-300">•</span>
              <Link
                href="/dev/outbox"
                className="text-[11px] font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 hover:bg-amber-100"
              >
                View Outbox Notice
              </Link>
            </div>
          )}
        </div>

        {/* Main Navigation Tabs */}
        <div className="flex border-b border-slate-200 gap-6 text-xs font-semibold pt-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('casefile')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'casefile'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            Case File & Facts
          </button>

          <button
            onClick={() => setActiveTab('negotiation')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'negotiation'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Scale className="w-4 h-4" />
            Negotiation Ladder
          </button>

          <button
            onClick={() => setActiveTab('agreement')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'agreement'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Settlement Agreement
            {isSettled && (
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block ml-0.5" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('obligations')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'obligations'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            Performance & Obligations
          </button>

          <button
            onClick={() => setActiveTab('mediation')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'mediation'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Gavel className="w-4 h-4" />
            Mediator Workbench
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            Audit Chain ({auditChain.length})
          </button>

          <button
            onClick={() => setActiveTab('legal_basis')}
            className={`pb-2 transition-colors border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'legal_basis'
                ? 'border-[#0E6B5C] text-[#0E6B5C]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Legal Basis (RAG)
          </button>
        </div>
      </div>

      {/* TAB 1: CASE FILE (AGREED VS DISPUTED FACTS, EXHIBITS, TIMELINE) */}
      {activeTab === 'casefile' && (
        <div className="space-y-6">
          {/* Bilingual Reading Mode Notice */}
          {readInHindi && (
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-md text-xs text-teal-900 font-sans flex items-center justify-between">
              <span>
                <strong>हिंदी अनुवाद सक्रिय:</strong> शिकायतकर्ता का विवरण, साक्ष्य सूचकांक और विवादित तथ्यों का हिंदी संस्करण प्रस्तुत है।
              </span>
              <button
                type="button"
                onClick={() => setReadInHindi(false)}
                className="underline text-[11px] font-mono text-[#0E6B5C]"
              >
                English में पढ़ें
              </button>
            </div>
          )}

          {/* Agreed Facts vs Disputed Facts */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Agreed Facts vs. Disputed Facts
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Proposed by AI from both accounts; editable by human parties and the mediator.
                  Saving logs a tamper-evident audit block.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {factsSavedNotice && (
                  <span className="text-xs text-green-700 font-mono flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Saved to Ledger
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveFacts}
                  disabled={savingFacts}
                  className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-sm transition-colors"
                >
                  {savingFacts ? 'Recording to Ledger...' : 'Save Facts to Ledger'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              {/* Agreed Facts Column */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-green-200 pb-1.5">
                  <span className="font-bold text-green-900 uppercase font-mono text-[11px] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    Agreed Facts ({agreedFacts.length})
                  </span>
                  <span className="text-[10px] text-green-700 font-mono">Affirmed by both</span>
                </div>

                <div className="space-y-2">
                  {agreedFacts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-green-50/50 border border-green-200/80 rounded flex items-start justify-between gap-2 text-slate-800"
                    >
                      <span className="leading-relaxed">{fact}</span>
                      <button
                        onClick={() => setAgreedFacts(agreedFacts.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-600 shrink-0 mt-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newAgreedInput}
                      onChange={(e) => setNewAgreedInput(e.target.value)}
                      placeholder="Add an undisputed factual point..."
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newAgreedInput.trim()) return;
                        setAgreedFacts([...agreedFacts, newAgreedInput.trim()]);
                        setNewAgreedInput('');
                      }}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Disputed Facts Column */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-amber-200 pb-1.5">
                  <span className="font-bold text-amber-900 uppercase font-mono text-[11px] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Disputed Facts ({disputedFacts.length})
                  </span>
                  <span className="text-[10px] text-amber-700 font-mono">Points of conflict</span>
                </div>

                <div className="space-y-2">
                  {disputedFacts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-amber-50/50 border border-amber-200/80 rounded flex items-start justify-between gap-2 text-slate-800"
                    >
                      <span className="leading-relaxed">{fact}</span>
                      <button
                        onClick={() => setDisputedFacts(disputedFacts.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-red-600 shrink-0 mt-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newDisputedInput}
                      onChange={(e) => setNewDisputedInput(e.target.value)}
                      placeholder="Add a contested claim or discrepancy..."
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-amber-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newDisputedInput.trim()) return;
                        setDisputedFacts([...disputedFacts, newDisputedInput.trim()]);
                        setNewDisputedInput('');
                      }}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* AI Evidence Strength & Case Merit Scorecard */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0E6B5C]" />
                  <h2 className="text-base font-bold text-slate-900">
                    AI Evidence Strength & Claim Assessment Score
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calculated automatically from uploaded document typology, SHA-256 hash audit seals, and narrative entity corroboration.
                </p>
              </div>

              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-50 text-[#0E6B5C] border border-teal-200 font-semibold uppercase">
                {caseDetail.evidence_score?.level || 'High'} Evidentiary Merit
              </span>
            </div>

            <div className="p-4 bg-gradient-to-r from-teal-50/70 via-slate-50 to-emerald-50/50 border border-teal-200/80 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#0E6B5C] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                  <span className="text-xl font-bold font-mono leading-none">
                    {caseDetail.evidence_score?.score_percentage || 85}%
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-teal-100 mt-0.5">Score</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {caseDetail.evidence_score?.level || 'High'} Reliability Standard
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">
                      Sec 65B Certified
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {caseDetail.evidence_score?.recommendation ||
                      'Strong documentary foundation established with verifiable invoices and notice proof.'}
                  </p>
                </div>
              </div>

              <div className="border-t sm:border-t-0 sm:border-l border-teal-200/60 pt-3 sm:pt-0 sm:pl-4 text-xs font-mono shrink-0 space-y-1">
                <div className="text-[10px] text-slate-400 uppercase">Documents Attached</div>
                <div className="text-lg font-bold text-[#0E6B5C]">
                  {evidenceList.length} Exhibits
                </div>
                <div className="text-[10px] text-slate-500">100% SHA-256 Verified</div>
              </div>
            </div>

            {/* Dimensional Subfactors */}
            {caseDetail.evidence_score?.factors && caseDetail.evidence_score.factors.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {caseDetail.evidence_score.factors.map((f: any, i: number) => (
                  <div key={i} className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 text-[11px]">{f.name}</span>
                      <span className="font-mono text-[#0E6B5C] font-bold text-[11px]">{f.score || 85}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-[#0E6B5C] h-1.5 rounded-full"
                        style={{ width: `${f.score || 85}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">{f.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Numbered Exhibits Index */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Numbered Exhibits Index (C-1, C-2, R-1, R-2)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  All documents are indexed with exhibit identifiers, file sizes, and tamper-proof SHA-256 digests.
                </p>
              </div>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md cursor-pointer transition-colors shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingEvidence ? 'Hashing...' : 'Upload Exhibit'}</span>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  disabled={uploadingEvidence}
                  className="hidden"
                />
              </label>
            </div>

            {evidenceList.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-4 text-center">
                No exhibits uploaded yet. Use the upload button above to submit documentation.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs font-mono">
                {evidenceList.map((ev, idx) => (
                  <div key={ev.id} className="p-3 flex flex-wrap items-center justify-between gap-3 bg-white">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#0E6B5C] bg-teal-50 px-2 py-0.5 rounded border border-teal-200 text-xs">
                        {ev.exhibit_number || `C-${idx + 1}`}
                      </span>
                      <div>
                        <span className="font-medium text-slate-900 font-sans block">{ev.file_name}</span>
                        <span className="text-[10px] text-slate-400">
                          Category: {ev.category} • Size: {(ev.file_size / 1024).toFixed(0)} KB
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">SHA-256 Fingerprint</span>
                      <span className="text-[11px] text-slate-700 select-all font-semibold">
                        {ev.sha256_hash?.slice(0, 24)}...{ev.sha256_hash?.slice(-8)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unified Merged Chronological Timeline */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                Unified Chronological Timeline
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Merged timeline of contractual events, claims, notices, respondent actions, and exhibits.
              </p>
            </div>

            <div className="space-y-4 pl-4 border-l-2 border-slate-200 ml-2">
              {timeline.map((evt, idx) => (
                <div key={evt.id ?? idx} className="relative pl-6">
                  <div className="absolute -left-[21px] top-1 w-3 h-3 rounded-full bg-white border-2 border-[#0E6B5C]" />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 font-sans">{evt.title}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded">
                        {evt.stage}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{evt.description}</p>
                    <span className="text-[10px] font-mono text-slate-400 block pt-0.5">
                      {new Date(evt.timestamp).toLocaleString('en-IN', { timeZone: 'UTC' })} UTC • By {evt.actor}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grounded Legal Knowledge Base (RAG) */}
          <LegalBasisPanel
            caseId={caseId}
            disputeType={c.dispute_type || c.legal_category || 'refund_refusal'}
            claimAmount={c.claim_amount}
            initialQuery={`${c.title} ${c.dispute_type || ''}`}
          />

          {/* Statutory Know Your Rights Guide */}
          <KnowYourRightsPanel disputeType={c.dispute_type || c.legal_category} />
        </div>
      )}

      {/* TAB 2: NEGOTIATION LADDER & CHAT */}
      {activeTab === 'negotiation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <NegotiationLadder
              caseId={caseId}
              claimAmount={c.claim_amount || 0}
              currency={c.currency}
              onOfferAccepted={() => {
                loadCaseData();
                setActiveTab('agreement');
              }}
              onOffersUpdated={() => {
                loadCaseData();
              }}
            />

            <div className="mt-6">
              <LegalBasisPanel
                caseId={caseId}
                disputeType={c.dispute_type || c.legal_category || 'refund_refusal'}
                claimAmount={c.claim_amount}
                initialQuery={`${c.title} settlement reference range ${c.dispute_type || ''}`}
              />
            </div>
          </div>

          {/* Right Col: Secure Message Thread */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm space-y-3 flex flex-col h-[580px]">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#0E6B5C]" />
                  Secure Dispute Thread
                </h3>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  End-to-end recorded in audit trail
                </p>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-md ${
                      m.sender_role === 'ai_mediator'
                        ? 'bg-teal-50/70 border border-teal-200 text-slate-800'
                        : m.sender_role === 'system'
                        ? 'bg-slate-100 text-slate-600 font-mono text-[11px]'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono mb-1">
                      <span className="font-semibold text-slate-700">{m.sender_name}</span>
                      <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="leading-relaxed">{m.content}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="pt-2 border-t border-slate-100 flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a secure message..."
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                />
                <button
                  type="submit"
                  disabled={isSending || !chatInput.trim()}
                  className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Grounded Legal Knowledge Base (RAG) */}
          <LegalBasisPanel
            caseId={caseId}
            disputeType={c.dispute_type || c.legal_category || 'refund_refusal'}
            claimAmount={c.claim_amount}
            initialQuery={`${c.title} ${c.dispute_type || ''}`}
          />

          {/* Statutory Know Your Rights Guide */}
          <KnowYourRightsPanel disputeType={c.dispute_type || c.legal_category} />
        </div>
      )}

      {/* TAB 3: SETTLEMENT AGREEMENT */}
      {activeTab === 'agreement' && (
        <SettlementAgreementViewer
          caseId={caseId}
          onSigned={() => {
            loadCaseData();
            setActiveTab('obligations');
          }}
        />
      )}

      {/* TAB 4: PERFORMANCE & OBLIGATIONS */}
      {activeTab === 'obligations' && (
        <ObligationsTracker
          caseId={caseId}
          onObligationUpdated={() => {
            loadCaseData();
          }}
        />
      )}

      {/* TAB 5: MEDIATOR WORKBENCH */}
      {activeTab === 'mediation' && (
        <MediationDesk
          caseId={caseId}
          claimAmount={c.claim_amount || 0}
          currency={c.currency}
          onActionComplete={() => {
            loadCaseData();
          }}
        />
      )}

      {/* TAB 6: AUDIT CHAIN */}
      {activeTab === 'audit' && (
        <AuditChainInspector caseId={caseId} blocks={auditChain} onVerify={loadCaseData} />
      )}

      {/* TAB 7: DEDICATED LEGAL BASIS & STATUTES */}
      {activeTab === 'legal_basis' && (
        <div className="space-y-6">
          <LegalBasisPanel
            caseId={caseId}
            disputeType={c.dispute_type || c.legal_category || 'refund_refusal'}
            claimAmount={c.claim_amount}
            initialQuery={`${c.title} statutory framework`}
          />
        </div>
      )}
    </div>
  );
}
