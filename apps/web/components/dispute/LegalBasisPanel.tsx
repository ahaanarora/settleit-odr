'use client';

import React, { useState, useEffect } from 'react';
import {
  Scale,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Flag,
  CheckCircle2,
  BookOpen,
  Info,
  Clock,
  FileCheck
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

interface LegalBasisPanelProps {
  caseId: string;
  disputeType: string;
  claimAmount?: number;
  initialQuery?: string;
}

export default function LegalBasisPanel({
  caseId,
  disputeType,
  claimAmount,
  initialQuery = 'refund delay deficiency'
}: LegalBasisPanelProps) {
  const { language } = useAuth();
  const isHi = language === 'hi';
  const [provisions, setProvisions] = useState<any[]>([]);
  const [playbook, setPlaybook] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportingProvId, setReportingProvId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportingLoading, setReportingLoading] = useState(false);
  const [reportSuccess, setReportSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadLegalContext();
  }, [caseId, disputeType]);

  const loadLegalContext = async () => {
    setLoading(true);
    try {
      const [provData, pbData] = await Promise.all([
        api.searchLegalProvisions(initialQuery, disputeType, caseId, 5).catch(() => []),
        api.getDisputePlaybook(disputeType).catch(() => null)
      ]);
      setProvisions(provData);
      setPlaybook(pbData);
    } catch (err) {
      console.error('Failed to load legal basis:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReportCitation = async (provId: string) => {
    if (!reportReason.trim()) return;
    setReportingLoading(true);
    try {
      const res = await api.reportIncorrectCitation({
        provision_id: provId,
        case_id: caseId,
        reason: reportReason.trim()
      });
      setReportSuccess(`Report ${res.report_id} recorded. Our legal governance cell will audit this citation.`);
      setReportingProvId(null);
      setReportReason('');
    } catch (err: any) {
      alert(err.message || 'Failed to submit citation report.');
    } finally {
      setReportingLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-[#0E6B5C]/10 text-[#0E6B5C] flex items-center justify-center">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <span>{isHi ? 'विधिक आधार एवं प्रमाणित वैधानिक धाराएँ' : 'Legal Basis & Grounded Statutory Citations'}</span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">
                {isHi ? 'प्रमाणित RAG' : 'Grounded RAG'}
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              {isHi
                ? 'AI उत्तर केवल आधिकारिक भारतीय विधिक संहिता (India Code) से प्राप्त सत्यापित धाराओं तक सीमित हैं।'
                : 'AI outputs are strictly constrained to cite only retrieved provisions from the official legislative corpus.'}
            </p>
          </div>
        </div>
      </div>

      {/* Mandatory Statutory Disclaimer */}
      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded text-xs text-amber-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <span className="font-semibold block">{isHi ? 'निर्णय सहायता, विधिक सलाह नहीं।' : 'Decision support, not legal advice.'}</span>
          <p className="text-amber-800 text-[11px] leading-relaxed">
            {isHi
              ? 'तटस्थ मूल्यांकन और आपसी समझौते में सहायता हेतु वैधानिक धाराएँ व प्लेबुक मानदंड प्रस्तुत किए गए हैं।'
              : 'Statutory provisions and playbook parameters are retrieved to assist neutral evaluation and mutual settlement. Parties should consult an independent legal professional before waiving rights or formal adjudication.'}
          </p>
        </div>
      </div>

      {/* Success Notification for Citation Reports */}
      {reportSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{reportSuccess}</span>
          </div>
          <button
            onClick={() => setReportSuccess(null)}
            className="text-[11px] font-medium text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-400 font-mono">
          Retrieving grounded provisions from official legislative repository...
        </div>
      ) : (
        <div className="space-y-5">
          {/* Dispute Playbook Summary */}
          {playbook && (
            <div className="bg-slate-50 border border-slate-200 rounded p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#0E6B5C]" />
                  <span>Statutory Playbook: {playbook.display_name}</span>
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Limitation: {playbook.limitation_and_notice_periods?.statutory_limitation || '2 Years'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1">
                <div>
                  <span className="font-medium text-slate-700 block">Typical Remedies:</span>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-600 pl-1">
                    {playbook.typical_remedies?.slice(0, 3).map((r: string, idx: number) => (
                      <li key={idx} className="truncate">{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <span className="font-medium text-slate-700 block">Notice Window:</span>
                  <p className="text-slate-600">
                    {playbook.limitation_and_notice_periods?.statutory_notice_period || '15-30 days formal demand notice'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Retrieved Grounded Provisions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>{isHi ? `उद्धृत वैधानिक प्रावधान (${provisions.length})` : `Cited Statutory Provisions (${provisions.length})`}</span>
              <span className="text-[11px] text-slate-400 font-normal">{isHi ? 'तथ्य प्रासंगिकता के अनुसार क्रमबद्ध' : 'Ranked by factual relevance'}</span>
            </div>

            {provisions.length === 0 ? (
              <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded text-center text-xs text-slate-500">
                {isHi ? 'इस क्वेरी के लिए कोई लागू वैधानिक प्रावधान नहीं मिला।' : 'No applicable provision found in the retrieved statutory index for this specific query.'}
              </div>
            ) : (
              provisions.map((prov) => (
                <div
                  key={prov.id}
                  className="p-3.5 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-xs text-slate-900">
                          {prov.act}, {prov.year}
                        </span>
                        <span className="px-1.5 py-0.5 bg-slate-100 font-mono text-[11px] font-medium text-slate-700 rounded">
                          {prov.section_number}
                        </span>
                        {prov.verification_status === 'verified' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Verified by {prov.verified_by || 'Legal Team'}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            Official Text Pending Verification
                          </span>
                        )}
                        {prov.playbook_match && (
                          <span className="text-[10px] text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 font-medium">
                            Playbook Provision
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-medium text-slate-800 mt-1">{prov.heading}</h4>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={prov.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#0E6B5C] hover:underline"
                        title="View official statute on India Code"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>India Code</span>
                      </a>
                      <button
                        onClick={() => {
                          setReportingProvId(prov.id);
                          setReportReason('');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600 transition-colors"
                        title="Report incorrect citation or erroneous excerpt"
                      >
                        <Flag className="w-3 h-3" />
                        <span>Report Citation</span>
                      </button>
                    </div>
                  </div>

                  {/* Statutory Excerpt */}
                  <div className="p-2.5 bg-slate-50 rounded border border-slate-100 text-[11px] text-slate-700 font-mono leading-relaxed line-clamp-3 hover:line-clamp-none transition-all">
                    {prov.text}
                  </div>

                  {/* Inline Citation Report Form */}
                  {reportingProvId === prov.id && (
                    <div className="p-3 bg-rose-50/60 border border-rose-200 rounded space-y-2 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-rose-900 flex items-center gap-1.5">
                          <Flag className="w-3.5 h-3.5 text-rose-600" />
                          <span>Report Citation: {prov.act} {prov.section_number}</span>
                        </span>
                        <button
                          onClick={() => setReportingProvId(null)}
                          className="text-[11px] text-slate-500 hover:text-slate-800"
                        >
                          Cancel
                        </button>
                      </div>
                      <textarea
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="State why this citation is inaccurate or inapplicable (e.g. repealed amendment, does not cover digital services, inaccurate subsection)..."
                        className="w-full text-xs p-2 border border-rose-300 rounded focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
                        rows={2}
                      />
                      <div className="flex justify-end">
                        <button
                          onClick={() => handleReportCitation(prov.id)}
                          disabled={reportingLoading || !reportReason.trim()}
                          className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-medium transition-colors disabled:opacity-50"
                        >
                          {reportingLoading ? 'Submitting Report...' : 'Submit Citation Audit Request'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
