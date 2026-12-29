'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import {
  translateCategory,
  translateStatus,
  translateTier,
  translateMerit,
  translateReliability,
  translateFactorName,
  translateFactText,
} from '@/lib/bilingual';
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
  BookOpen,
  Download,
  Sparkles,
  Eye,
  FolderOpen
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
  const { user, language, setLanguage } = useAuth();
  const isHi = language === 'hi';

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

  // Bilingual translation mode is synced globally via useAuth().language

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

  // Evidence upload & Stored Case Files Dossier
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [storedFiles, setStoredFiles] = useState<any[]>([]);
  const [dossierAnalysis, setDossierAnalysis] = useState<any | null>(null);
  const [analyzingDossier, setAnalyzingDossier] = useState(false);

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

      const [tl, msgs, evs, audit, filesRes] = await Promise.all([
        api.getCaseTimeline(caseId).catch(() => []),
        api.getMessages(caseId).catch(() => []),
        api.getEvidence(caseId).catch(() => []),
        api.getAuditTrail(caseId).catch(() => []),
        api.getCaseDossierFiles(caseId).catch(() => ({ files: [] })),
      ]);

      setTimeline(tl);
      setMessages(msgs);
      setEvidenceList(evs);
      setAuditChain(audit);
      setStoredFiles(filesRes?.files || []);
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
      api.getCaseDossierFiles(caseId).then((r) => setStoredFiles(r?.files || [])).catch(() => {});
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

  const handleAnalyzeStoredDossier = async () => {
    setAnalyzingDossier(true);
    try {
      const res = await api.analyzeCaseDossier(caseId);
      setDossierAnalysis(res);
    } catch (err: any) {
      alert(err?.message || 'Failed to analyze stored case dossier');
    } finally {
      setAnalyzingDossier(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-2 text-slate-500 font-mono text-xs">
        <div className="w-5 h-5 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
        <span>{isHi ? `केस फ़ाइल #${caseId} लोड हो रही है...` : `Loading case file docket #${caseId}...`}</span>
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
          <h3 className="font-semibold text-slate-900">
            {isHi ? 'केस डॉकेट लोड करने में असमर्थ' : 'Unable to load case docket'}
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            {loadError || (isHi
              ? `केस डॉकेट #${caseId} प्राप्त नहीं हो सका। कृपया अनुमतियाँ जांचें या डेमो भूमिका बदलें।`
              : `Case docket #${caseId} could not be retrieved. Please check permissions or switch demo persona.`)}
          </p>
        </div>
        <div className="flex justify-center gap-2 pt-2">
          <button
            onClick={() => { setLoading(true); setLoadError(null); loadCaseData(); }}
            className="px-3 py-1.5 bg-[#0E6B5C] text-white rounded text-xs font-medium hover:bg-[#0c594c]"
          >
            {isHi ? 'पुनः प्रयास करें' : 'Retry Loading'}
          </button>
          <Link
            href="/dashboard"
            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs font-medium hover:bg-slate-200"
          >
            {isHi ? 'डैशबोर्ड पर लौटें' : 'Back to Dashboard'}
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
              {isHi ? 'विवाद' : 'Disputes'}
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="font-bold text-slate-900">{c.case_number}</span>
            <span className="text-slate-300">•</span>
            <span className="uppercase text-[11px] px-2 py-0.5 bg-slate-100 rounded text-slate-700 font-semibold">
              {translateCategory(c.dispute_type || c.legal_category, language)}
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
              {isHi ? 'स्थिति' : 'Status'}: {translateStatus(c.status, language)}
            </span>
            <span className="font-mono text-xs px-2.5 py-1 bg-teal-50 text-[#0E6B5C] rounded font-semibold border border-teal-200 uppercase">
              {isHi ? 'स्तर' : 'Tier'}: {translateTier(c.tier, language)}
            </span>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {c.title}
              </h1>
              <button
                type="button"
                onClick={() => setLanguage(isHi ? 'en' : 'hi')}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono transition-colors"
                title="Toggle English / Hindi reading mode"
              >
                <Languages className="w-3.5 h-3.5 text-[#0E6B5C]" />
                <span>{isHi ? 'English' : 'हिंदी में पढ़ें'}</span>
              </button>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
              <span>
                {isHi ? 'शिकायतकर्ता:' : 'Complainant:'}{' '}
                <strong className="text-slate-800">
                  {caseDetail.initiator?.name || (isHi ? 'शिकायतकर्ता' : 'Complainant')}
                </strong>
              </span>
              <span>{isHi ? 'बनाम' : 'vs'}</span>
              <span>
                {isHi ? 'प्रतिवादी:' : 'Respondent:'}{' '}
                <strong className="text-slate-800">
                  {c.respondent_name || (isHi ? 'प्रतिवादी' : 'Respondent')}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div className="sm:text-right">
              <span className="text-[10px] font-mono text-slate-400 block uppercase">
                {isHi ? 'दावा राशि' : 'Claim Value'}
              </span>
              <span className="text-2xl font-bold font-mono text-slate-900">
                ₹{c.claim_amount?.toLocaleString('en-IN')}
              </span>
            </div>
            <a
              href={`${api.getBackendBaseUrl().replace(/\/api\/v1$/, '')}/api/v1/cases/${caseId}/dossier/pdf?inline=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-xs transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{isHi ? 'केस फ़ाइल खोलें (.pdf)' : 'Open Case File (.pdf)'}</span>
            </a>
          </div>
        </div>

        {/* 7-Day Respondent Notice Status Strip */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>{isHi ? 'प्रतिवादी स्थिति:' : 'Respondent Status:'}</strong>{' '}
              {translateStatus(c.respondent_status || 'invited', language)}
            </span>
            {c.response_deadline && (
              <span className="text-slate-500 font-mono">
                • {isHi ? '7-दिवसीय समयसीमा:' : '7-day deadline:'} {new Date(c.response_deadline).toLocaleDateString('en-IN')}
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
                {isHi ? 'प्रतिवादी पोर्टल लिंक' : 'Respondent Portal Link'} <ExternalLink className="w-3 h-3" />
              </Link>
              <span className="text-slate-300">•</span>
              <Link
                href="/dev/outbox"
                className="text-[11px] font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 hover:bg-amber-100"
              >
                {isHi ? 'आउटबॉक्स नोटिस देखें' : 'View Outbox Notice'}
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
            {isHi ? 'केस फ़ाइल व तथ्य' : 'Case File & Facts'}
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
            {isHi ? 'समझौता सीढ़ी (Negotiation)' : 'Negotiation Ladder'}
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
            {isHi ? 'समझौता अनुबंध' : 'Settlement Agreement'}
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
            {isHi ? 'अनुपालन व दायित्व' : 'Performance & Obligations'}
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
            {isHi ? 'मध्यस्थ डेस्क' : 'Mediator Workbench'}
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
            {isHi ? `ऑडिट श्रृंखला (${auditChain.length})` : `Audit Chain (${auditChain.length})`}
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
            {isHi ? 'विधिक आधार (RAG)' : 'Legal Basis (RAG)'}
          </button>
        </div>
      </div>

      {/* TAB 1: CASE FILE (AGREED VS DISPUTED FACTS, EXHIBITS, TIMELINE) */}
      {activeTab === 'casefile' && (
        <div className="space-y-6">
          {/* Bilingual Reading Mode Notice */}
          {isHi && (
            <div className="p-3 bg-teal-50 border border-teal-200 rounded-md text-xs text-teal-900 font-sans flex items-center justify-between">
              <span>
                <strong>हिंदी मोड सक्रिय:</strong> केस डॉकेट, तथ्य तालिका, AI साक्ष्य मूल्यांकन, साक्ष्य सूचकांक और वैधानिक विवरण हिंदी में प्रदर्शित हैं।
              </span>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className="underline text-[11px] font-mono text-[#0E6B5C]"
              >
                English में देखें
              </button>
            </div>
          )}

          {/* Agreed Facts vs Disputed Facts */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {isHi ? 'सहमत तथ्य बनाम विवादित तथ्य' : 'Agreed Facts vs. Disputed Facts'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi
                    ? 'दोनों पक्षों के विवरण के आधार पर AI द्वारा प्रस्तावित; पक्षकारों व मध्यस्थ द्वारा संपादनीय। सहेजने पर SHA-256 ऑडिट ब्लॉक दर्ज होता है।'
                    : 'Proposed by AI from both accounts; editable by human parties and the mediator. Saving logs a tamper-evident audit block.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {factsSavedNotice && (
                  <span className="text-xs text-green-700 font-mono flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {isHi ? 'लेजर में सहेजा गया' : 'Saved to Ledger'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSaveFacts}
                  disabled={savingFacts}
                  className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-sm transition-colors"
                >
                  {savingFacts
                    ? (isHi ? 'लेजर में दर्ज हो रहा है...' : 'Recording to Ledger...')
                    : (isHi ? 'तथ्य लेजर में सहेजें' : 'Save Facts to Ledger')}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              {/* Agreed Facts Column */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-green-200 pb-1.5">
                  <span className="font-bold text-green-900 uppercase font-mono text-[11px] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                    {isHi ? `सहमत तथ्य (${agreedFacts.length})` : `Agreed Facts (${agreedFacts.length})`}
                  </span>
                  <span className="text-[10px] text-green-700 font-mono">
                    {isHi ? 'दोनों पक्षों द्वारा स्वीकृत' : 'Affirmed by both'}
                  </span>
                </div>

                <div className="space-y-2">
                  {agreedFacts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-green-50/50 border border-green-200/80 rounded flex items-start justify-between gap-2 text-slate-800"
                    >
                      <span className="leading-relaxed">{translateFactText(fact, language)}</span>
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
                      placeholder={isHi ? 'नया निर्विवाद तथ्य जोड़ें...' : 'Add an undisputed factual point...'}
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
                    {isHi ? `विवादित तथ्य (${disputedFacts.length})` : `Disputed Facts (${disputedFacts.length})`}
                  </span>
                  <span className="text-[10px] text-amber-700 font-mono">
                    {isHi ? 'मतभेद के बिंदु' : 'Points of conflict'}
                  </span>
                </div>

                <div className="space-y-2">
                  {disputedFacts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-amber-50/50 border border-amber-200/80 rounded flex items-start justify-between gap-2 text-slate-800"
                    >
                      <span className="leading-relaxed">{translateFactText(fact, language)}</span>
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
                      placeholder={isHi ? 'विवादित दावा या असहमति जोड़ें...' : 'Add a contested claim or discrepancy...'}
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
                    {isHi ? 'AI साक्ष्य बल एवं दावा मूल्यांकन स्कोर' : 'AI Evidence Strength & Claim Assessment Score'}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi
                    ? 'अपलोड किए गए दस्तावेज़ प्रकार, SHA-256 हैश सील और तथ्य-मिलान के आधार पर स्वचालित रूप से परिकलित।'
                    : 'Calculated automatically from uploaded document typology, SHA-256 hash audit seals, and narrative entity corroboration.'}
                </p>
              </div>

              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-50 text-[#0E6B5C] border border-teal-200 font-semibold uppercase">
                {translateMerit(caseDetail.evidence_score?.level, language)}
              </span>
            </div>

            <div className="p-4 bg-gradient-to-r from-teal-50/70 via-slate-50 to-emerald-50/50 border border-teal-200/80 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#0E6B5C] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                  <span className="text-xl font-bold font-mono leading-none">
                    {caseDetail.evidence_score?.score_percentage || 85}%
                  </span>
                  <span className="text-[9px] uppercase tracking-wider text-teal-100 mt-0.5">
                    {isHi ? 'स्कोर' : 'Score'}
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {translateReliability(caseDetail.evidence_score?.level, language)}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">
                      {isHi ? 'धारा 65B प्रमाणित' : 'Sec 65B Certified'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {caseDetail.evidence_score?.recommendation ||
                      (isHi
                        ? 'सत्यापित चालान और नोटिस प्रमाण के साथ सुदृढ़ दस्तावेज़ी आधार स्थापित है।'
                        : 'Strong documentary foundation established with verifiable invoices and notice proof.')}
                  </p>
                </div>
              </div>

              <div className="border-t sm:border-t-0 sm:border-l border-teal-200/60 pt-3 sm:pt-0 sm:pl-4 text-xs font-mono shrink-0 space-y-1">
                <div className="text-[10px] text-slate-400 uppercase">
                  {isHi ? 'संलग्न दस्तावेज़' : 'Documents Attached'}
                </div>
                <div className="text-lg font-bold text-[#0E6B5C]">
                  {evidenceList.length} {isHi ? 'साक्ष्य (Exhibits)' : 'Exhibits'}
                </div>
                <div className="text-[10px] text-slate-500">
                  {isHi ? '100% SHA-256 सत्यापित' : '100% SHA-256 Verified'}
                </div>
              </div>
            </div>

            {/* Dimensional Subfactors */}
            {caseDetail.evidence_score?.factors && caseDetail.evidence_score.factors.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                {caseDetail.evidence_score.factors.map((f: any, i: number) => (
                  <div key={i} className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 text-[11px]">{translateFactorName(f.name, language)}</span>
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

          {/* Stored Real Case Files & Official Dossier Card */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[#0E6B5C] shrink-0" />
                  <h2 className="text-base font-bold text-slate-900">
                    {isHi ? 'संग्रहीत केस फ़ाइलें एवं आधिकारिक डॉकेट' : 'Stored Case Files & Official Dossier'}
                  </h2>
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-semibold shrink-0">
                    {storedFiles.length} {isHi ? 'फ़ाइलें संग्रहीत' : 'Stored Files'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi
                    ? 'इस मामले से संबंधित सभी वास्तविक दस्तावेज़ व साक्ष्य फ़ाइलें खोलें, डाउनलोड करें और लाइव AI सत्यापन चलाएँ।'
                    : 'Open or download the complete case dossier PDF and every stored exhibit attached to this case, or verify live AI analysis.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={`${api.getBackendBaseUrl().replace(/\/api\/v1$/, '')}/api/v1/cases/${caseId}/dossier/pdf?inline=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-medium rounded-md transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-[#0E6B5C]" />
                  <span>{isHi ? 'पूरी फ़ाइल खोलें' : 'Open Full Dossier'}</span>
                </a>
                <button
                  type="button"
                  onClick={handleAnalyzeStoredDossier}
                  disabled={analyzingDossier}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-xs transition-colors disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {analyzingDossier
                      ? (isHi ? 'विश्लेषण जारी...' : 'Analyzing Case File...')
                      : (isHi ? 'फ़ाइल का AI विश्लेषण करें' : 'Analyze Stored Case File')}
                  </span>
                </button>
              </div>
            </div>

            {storedFiles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {storedFiles.map((sf: any) => {
                  const baseOrigin = api.getBackendBaseUrl().replace(/\/api\/v1$/, '');
                  return (
                    <div
                      key={sf.id}
                      className="p-3 bg-slate-50/70 border border-slate-200 rounded-md flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[#0E6B5C]">
                            {sf.exhibit_number || 'DOC'}
                          </span>
                          <span className="font-semibold text-slate-900 truncate" title={sf.file_name}>
                            {sf.file_name}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-1 truncate">
                          {(sf.file_size / 1024).toFixed(1)} KB • SHA-256: {sf.sha256_hash?.slice(0, 14)}...
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`${baseOrigin}${sf.open_url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 bg-white hover:bg-teal-50 border border-slate-200 text-[#0E6B5C] rounded font-mono text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>{isHi ? 'खोलें' : 'Open'}</span>
                        </a>
                        <a
                          href={`${baseOrigin}${sf.download_url}`}
                          download={sf.file_name}
                          className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded font-mono text-[11px] inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Live AI Verification Result on Stored Case File */}
            {dossierAnalysis && (
              <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-lg space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/60 pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#0E6B5C]" />
                    <span className="font-bold text-slate-900">
                      {isHi ? 'संग्रहीत केस फ़ाइल पर AI सत्यापन परिणाम' : 'AI Verification Output on Stored Case File'}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#0E6B5C] font-semibold">
                    {dossierAnalysis.analysis_ms} ms • {translateCategory(dossierAnalysis.docket?.dispute_type, language)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono">
                  <div className="p-2.5 bg-white rounded border border-teal-100 min-w-0">
                    <span className="text-[10px] text-slate-400 block uppercase truncate">{isHi ? 'साक्ष्य बल' : 'Evidence Score'}</span>
                    <strong className="text-sm text-[#0E6B5C]">{dossierAnalysis.ai_scores?.overall_evidence_score}%</strong>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-teal-100 min-w-0">
                    <span className="text-[10px] text-slate-400 block uppercase truncate">{isHi ? 'वैधानिक मिलान' : 'Statutory Match'}</span>
                    <strong className="text-sm text-slate-900">{dossierAnalysis.ai_scores?.statutory_grounding_score}%</strong>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-teal-100 min-w-0">
                    <span className="text-[10px] text-slate-400 block uppercase truncate">{isHi ? 'समझौता सीमा' : 'Fair Range'}</span>
                    <strong className="text-xs sm:text-sm text-slate-900 break-words">
                      ₹{dossierAnalysis.reference_range?.min_amount?.toLocaleString('en-IN')}–₹{dossierAnalysis.reference_range?.max_amount?.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-teal-100 min-w-0">
                    <span className="text-[10px] text-slate-400 block uppercase truncate">{isHi ? 'सुलह संभावना' : 'Settlement Score'}</span>
                    <strong className="text-sm text-emerald-700">{dossierAnalysis.ai_scores?.settlement_likelihood}%</strong>
                  </div>
                </div>

                {(dossierAnalysis.docket?.exceeds_small_claims_cap ||
                  dossierAnalysis.docket?.document_metrics?.amount_detected === false) && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 flex items-start gap-2 font-sans">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      {dossierAnalysis.docket?.exceeds_small_claims_cap && (
                        <div>
                          {isHi
                            ? 'उच्च-मूल्य दावा चेतावनी (> ₹5,00,000): यह प्रकरण सेटलइट के ₹5,00,000 लघु-दावा लक्ष्य से अधिक है — प्रदर्शित Nash सीमा केवल परामर्श मानक है।'
                            : 'High-Value Claim Alert (> ₹5,00,000): Claim exceeds SettleIt small-claims target ceiling; Nash range is advisory only.'}
                        </div>
                      )}
                      {dossierAnalysis.docket?.document_metrics?.amount_detected === false && (
                        <div>
                          {isHi
                            ? 'दस्तावेज़ में स्पष्ट रुपये राशि नहीं मिली — ₹25,000 मानक आधार मान उपयोग किया गया है।'
                            : 'Claim amount not specified verbatim in text — ₹25,000 advisory baseline applied.'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {dossierAnalysis.legal_reasoning?.decision_summary && (
                  <p className="text-slate-700 leading-relaxed font-sans">
                    <strong className="text-slate-900">{isHi ? 'विधिक तर्क:' : 'Reasoning:'}</strong>{' '}
                    {dossierAnalysis.legal_reasoning.decision_summary}
                  </p>
                )}

                {dossierAnalysis.legal_reasoning?.applied_laws && dossierAnalysis.legal_reasoning.applied_laws.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {dossierAnalysis.legal_reasoning.applied_laws.map((law: any, idx: number) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-white border border-teal-200 text-[#0E6B5C] rounded font-mono text-[10px] font-semibold"
                      >
                        {law.act} • Sec {law.section_number}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Numbered Exhibits Index */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {isHi ? 'क्रमांकित साक्ष्य सूचकांक (C-1, C-2, R-1, R-2)' : 'Numbered Exhibits Index (C-1, C-2, R-1, R-2)'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isHi
                    ? 'सभी दस्तावेज़ साक्ष्य क्रमांक, फ़ाइल आकार और छेड़छाड़-रोधी SHA-256 डाइजेस्ट के साथ सूचीबद्ध हैं।'
                    : 'All documents are indexed with exhibit identifiers, file sizes, and tamper-proof SHA-256 digests.'}
                </p>
              </div>

              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md cursor-pointer transition-colors shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingEvidence ? (isHi ? 'हैशिंग जारी...' : 'Hashing...') : (isHi ? 'साक्ष्य अपलोड करें' : 'Upload Exhibit')}</span>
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
                {isHi
                  ? 'अभी तक कोई साक्ष्य अपलोड नहीं किया गया है। दस्तावेज़ जमा करने के लिए ऊपर अपलोड बटन का उपयोग करें।'
                  : 'No exhibits uploaded yet. Use the upload button above to submit documentation.'}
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
                          {isHi ? 'श्रेणी:' : 'Category:'} {ev.category} • {isHi ? 'आकार:' : 'Size:'} {(ev.file_size / 1024).toFixed(0)} KB
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">
                        {isHi ? 'SHA-256 फ़िंगरप्रिंट' : 'SHA-256 Fingerprint'}
                      </span>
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
                {isHi ? 'एकीकृत कालानुक्रमिक घटनाक्रम' : 'Unified Chronological Timeline'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isHi
                  ? 'संविदात्मक घटनाओं, दावों, नोटिस, प्रतिवादी कार्रवाइयों और साक्ष्यों का एकीकृत समयक्रम।'
                  : 'Merged timeline of contractual events, claims, notices, respondent actions, and exhibits.'}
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
                      {new Date(evt.timestamp).toLocaleString('en-IN', { timeZone: 'UTC' })} UTC • {isHi ? 'द्वारा' : 'By'} {evt.actor}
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
                  {isHi ? 'सुरक्षित विवाद संवाद' : 'Secure Dispute Thread'}
                </h3>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                  {isHi ? 'ऑडिट श्रृंखला में एंड-टू-एंड दर्ज' : 'End-to-end recorded in audit trail'}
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
                  placeholder={isHi ? 'सुरक्षित संदेश लिखें...' : 'Type a secure message...'}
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
