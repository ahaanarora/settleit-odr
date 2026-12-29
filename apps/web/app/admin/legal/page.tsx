'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Scale,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Search,
  Plus,
  History,
  ExternalLink,
  BookOpen,
  Filter,
  Check,
  X,
  FileText,
  Clock,
  ArrowLeft
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function AdminLegalKnowledgePage() {
  const { language } = useAuth();
  const isHi = language === 'hi';
  const [provisions, setProvisions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [actFilter, setActFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [verifyingProv, setVerifyingProv] = useState<any | null>(null);
  const [reviewerName, setReviewerName] = useState('Adv. Ananya Iyer (Bar Council No. D/1429/2018)');
  const [verifyNotes, setVerifyNotes] = useState('Cross-referenced with India Code Gazette repository');
  const [submittingVerify, setSubmittingVerify] = useState(false);

  const [historyProv, setHistoryProv] = useState<any | null>(null);
  const [historyData, setHistoryData] = useState<any | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newProv, setNewProv] = useState({
    act: 'Consumer Protection Act',
    year: 2019,
    section_number: '',
    heading: '',
    text: '',
    source_url: 'https://www.indiacode.nic.in'
  });
  const [addingLoading, setAddingLoading] = useState(false);

  useEffect(() => {
    loadProvisions();
  }, [statusFilter, actFilter]);

  const loadProvisions = async () => {
    setLoading(true);
    try {
      const data = await api.listLegalProvisions({
        verification_status: statusFilter !== 'all' ? statusFilter : undefined,
        act: actFilter !== 'all' ? actFilter : undefined,
        q: searchQuery.trim() || undefined
      });
      setProvisions(data);
    } catch (err) {
      console.error('Failed to load provisions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingProv || !reviewerName.trim()) return;
    setSubmittingVerify(true);
    try {
      await api.verifyLegalProvision(verifyingProv.id, reviewerName.trim(), verifyNotes.trim());
      setVerifyingProv(null);
      await loadProvisions();
    } catch (err: any) {
      alert(err.message || 'Failed to verify statutory provision.');
    } finally {
      setSubmittingVerify(false);
    }
  };

  const handleViewHistory = async (prov: any) => {
    setHistoryProv(prov);
    setLoadingHistory(true);
    try {
      const hist = await api.getProvisionHistory(prov.id);
      setHistoryData(hist);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch version history.');
      setHistoryProv(null);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProv.section_number.trim() || !newProv.heading.trim() || !newProv.text.trim()) return;
    setAddingLoading(true);
    try {
      await api.createLegalProvision(newProv);
      setShowAddModal(false);
      setNewProv({
        act: 'Consumer Protection Act',
        year: 2019,
        section_number: '',
        heading: '',
        text: '',
        source_url: 'https://www.indiacode.nic.in'
      });
      await loadProvisions();
    } catch (err: any) {
      alert(err.message || 'Failed to create provision.');
    } finally {
      setAddingLoading(false);
    }
  };

  const verifiedCount = provisions.filter((p) => p.verification_status === 'verified').length;
  const pendingCount = provisions.filter((p) => p.verification_status !== 'verified').length;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-mono transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isHi ? 'डैशबोर्ड पर लौटें' : 'Return to Dashboard'}</span>
        </Link>
        <span className="text-xs font-mono text-slate-400">
          {isHi ? 'प्रशासनिक पोर्टल • विधिक शासन प्रकोष्ठ' : 'Admin Portal • Legal Governance Cell'}
        </span>
      </div>

      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded bg-[#0E6B5C]/10 text-[#0E6B5C] flex items-center justify-center">
              <Scale className="w-4.5 h-4.5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {isHi ? 'वैधानिक ज्ञान आधार एवं सत्यापन रजिस्ट्री' : 'Statutory Knowledge Base & Verification Registry'}
            </h1>
          </div>
          <p className="text-xs text-slate-500 max-w-2xl">
            {isHi
              ? 'विधिक RAG रिट्रीवर हेतु प्रशासनिक निरीक्षण। India Code से लिए गए प्रावधानों को प्रमाणित अधिवक्ताओं द्वारा सत्यापित किया जाता है।'
              : 'Admin oversight for the legal RAG retriever. Provisions ingested from India Code raw statutes are verified by licensed legal professionals with version auditing before AI decision support can cite them.'}
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium transition-colors shrink-0 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>{isHi ? 'नया वैधानिक प्रावधान जोड़ें' : 'Add Statutory Provision'}</span>
        </button>
      </div>

      {/* Stat Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">{isHi ? 'कुल प्रावधान' : 'Total Provisions'}</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block">{provisions.length}</span>
          <span className="text-[10px] text-slate-500 mt-0.5 block">{isHi ? 'सूचकांक में संरचित धाराएँ' : 'Structured sections in index'}</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <span className="text-[11px] font-mono uppercase text-emerald-600 block">{isHi ? 'आधिकारिक रूप से सत्यापित' : 'Officially Verified'}</span>
          <span className="text-2xl font-bold text-emerald-700 mt-1 block">{verifiedCount}</span>
          <span className="text-[10px] text-emerald-600/80 mt-0.5 block">{isHi ? 'विधिक परामर्शदाता द्वारा अनुमोदित' : 'Signed off by legal counsel'}</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <span className="text-[11px] font-mono uppercase text-amber-600 block">{isHi ? 'सत्यापन लंबित' : 'Pending Verification'}</span>
          <span className="text-2xl font-bold text-amber-700 mt-1 block">{pendingCount}</span>
          <span className="text-[10px] text-amber-600/80 mt-0.5 block">{isHi ? 'अधिवक्ता समीक्षा प्रतीक्षारत' : 'Awaiting advocate review'}</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs">
          <span className="text-[11px] font-mono uppercase text-slate-400 block">{isHi ? 'विवाद प्लेबुक' : 'Dispute Playbooks'}</span>
          <span className="text-2xl font-bold text-slate-900 mt-1 block">5</span>
          <span className="text-[10px] text-slate-500 mt-0.5 block">{isHi ? 'सक्रिय वैधानिक मार्गदर्शन शीट' : 'Active statutory guidance sheets'}</span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Act Filter */}
          <select
            value={actFilter}
            onChange={(e) => setActFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
          >
            <option value="all">All Acts & Statutes</option>
            <option value="Consumer Protection Act">Consumer Protection Act, 2019</option>
            <option value="Consumer Protection (E-Commerce) Rules">E-Commerce Rules, 2020</option>
            <option value="Mediation Act">Mediation Act, 2023</option>
          </select>

          {/* Verification Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
          >
            <option value="all">All Verification States</option>
            <option value="verified">Verified Only</option>
            <option value="unverified">Pending Review Only</option>
          </select>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 w-full sm:w-72">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadProvisions()}
              placeholder="Search section or keyword..."
              className="w-full pl-8 pr-2.5 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
            />
          </div>
          <button
            onClick={loadProvisions}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono shrink-0"
          >
            Filter
          </button>
        </div>
      </div>

      {/* Provisions Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Statutory Provisions Register ({provisions.length})
          </h2>
          <span className="text-[11px] text-slate-400 font-mono">
            Grounding rule: LLM restricted to retrieved subset only
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-slate-400 font-mono">
            Loading provisions registry...
          </div>
        ) : provisions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No provisions match the current filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-mono text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Act & Year</th>
                  <th className="py-3 px-4">Section / Rule</th>
                  <th className="py-3 px-4">Heading & Excerpt</th>
                  <th className="py-3 px-4">Status & Reviewer</th>
                  <th className="py-3 px-4">Version</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {provisions.map((prov) => (
                  <tr key={prov.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      <div>{prov.act}</div>
                      <div className="text-[11px] font-mono text-slate-400">{prov.year}</div>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-[#0E6B5C] whitespace-nowrap">
                      {prov.section_number}
                    </td>

                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-slate-800">{prov.heading}</div>
                      <p className="text-[11px] text-slate-500 font-mono line-clamp-2 mt-0.5">
                        {prov.text}
                      </p>
                      <a
                        href={prov.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-[#0E6B5C] mt-1"
                      >
                        <ExternalLink className="w-2.5 h-2.5" />
                        <span>Source: India Code</span>
                      </a>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {prov.verification_status === 'verified' ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Verified</span>
                          </span>
                          <span className="block text-[10px] font-mono text-slate-500">
                            {prov.verified_by || 'Counsel'}
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Pending Review</span>
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      v{prov.version || 1}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {prov.verification_status !== 'verified' && (
                          <button
                            onClick={() => {
                              setVerifyingProv(prov);
                              setReviewerName('Adv. Ananya Iyer (Bar Council No. D/1429/2018)');
                            }}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-medium transition-colors shadow-2xs"
                          >
                            Verify Text
                          </button>
                        )}
                        <button
                          onClick={() => handleViewHistory(prov)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-mono transition-colors"
                          title="View audit & version history"
                        >
                          <History className="w-3 h-3 inline mr-1" />
                          History
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: VERIFY PROVISION */}
      {verifyingProv && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Verify Statutory Text against India Code
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Confirm that the excerpt accurately reflects the official enacted legislation.
                </p>
              </div>
              <button
                onClick={() => setVerifyingProv(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-100 text-xs space-y-1">
              <div className="font-semibold text-slate-800">
                {verifyingProv.act} ({verifyingProv.year}) • {verifyingProv.section_number}
              </div>
              <div className="text-slate-600">{verifyingProv.heading}</div>
            </div>

            <form onSubmit={handleVerifySubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Reviewing Advocate / Counsel Identity
                </label>
                <input
                  type="text"
                  required
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Adv. Rohit Mehra (Enrollment No. MAH/1892/2019)"
                  className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                />
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Verification Notes / Official Gazette Reference
                </label>
                <input
                  type="text"
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Cross-checked with Official Gazette / India Code portal"
                  className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setVerifyingProv(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVerify}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium disabled:opacity-50"
                >
                  {submittingVerify ? 'Certifying...' : 'Attest & Mark Verified'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: VERSION HISTORY */}
      {historyProv && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Version History & Verification Audit
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {historyProv.act} • {historyProv.section_number}
                </p>
              </div>
              <button
                onClick={() => {
                  setHistoryProv(null);
                  setHistoryData(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingHistory ? (
              <div className="py-8 text-center text-xs text-slate-400 font-mono">
                Loading version log...
              </div>
            ) : historyData ? (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded border border-slate-100 font-mono text-[11px]">
                  <span>Current Version: <strong>v{historyData.current_version}</strong></span>
                  <span className="capitalize">Status: <strong>{historyData.verification_status}</strong></span>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {historyData.history?.map((entry: any, idx: number) => (
                    <div key={idx} className="p-2.5 border border-slate-200 rounded bg-white text-[11px] space-y-1">
                      <div className="flex items-center justify-between font-mono text-slate-500">
                        <span className="font-bold text-slate-700">v{entry.version} • {entry.action}</span>
                        <span>{new Date(entry.timestamp).toLocaleString('en-IN', { timeZone: 'UTC' })} UTC</span>
                      </div>
                      {entry.verified_by && (
                        <div className="text-emerald-700 font-medium">Attested by: {entry.verified_by}</div>
                      )}
                      {entry.notes && <div className="text-slate-600 italic">"{entry.notes}"</div>}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setHistoryProv(null);
                  setHistoryData(null);
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD STATUTORY PROVISION */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Add Statutory Provision to Legal Knowledge Base
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Provisions added will be marked as unverified until counsel sign-off.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Act / Statute Name</label>
                  <input
                    type="text"
                    required
                    value={newProv.act}
                    onChange={(e) => setNewProv({ ...newProv, act: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Year of Enactment</label>
                  <input
                    type="number"
                    required
                    value={newProv.year}
                    onChange={(e) => setNewProv({ ...newProv, year: parseInt(e.target.value) || 2023 })}
                    className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Section / Rule Number</label>
                  <input
                    type="text"
                    required
                    value={newProv.section_number}
                    onChange={(e) => setNewProv({ ...newProv, section_number: e.target.value })}
                    placeholder="e.g. 2(47) or Rule 7"
                    className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Section Heading</label>
                  <input
                    type="text"
                    required
                    value={newProv.heading}
                    onChange={(e) => setNewProv({ ...newProv, heading: e.target.value })}
                    placeholder="e.g. Definition of unfair trade practice"
                    className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                  />
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Official Legislative Text Excerpt
                </label>
                <textarea
                  required
                  rows={4}
                  value={newProv.text}
                  onChange={(e) => setNewProv({ ...newProv, text: e.target.value })}
                  placeholder="Paste verbatim section excerpt from India Code..."
                  className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C] font-mono"
                />
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Source URL (India Code)</label>
                <input
                  type="url"
                  required
                  value={newProv.source_url}
                  onChange={(e) => setNewProv({ ...newProv, source_url: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingLoading}
                  className="px-3.5 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium disabled:opacity-50"
                >
                  {addingLoading ? 'Adding...' : 'Add to Knowledge Base'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
