'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Scale,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Calendar,
  Layers,
  FileCheck,
  ExternalLink,
  BookOpen,
  ArrowLeft,
  Users,
  Download,
  FileUp,
  Printer,
  X
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function IngestDocketPage() {
  const router = useRouter();
  const { language } = useAuth();
  const isHi = language === 'hi';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [inputMode, setInputMode] = useState<'upload' | 'presets' | 'paste'>('upload');
  const [presets, setPresets] = useState<any[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset_indigo_refund');
  const [rawText, setRawText] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<any | null>(null);
  const [instantiating, setInstantiating] = useState<boolean>(false);
  const [isPilot, setIsPilot] = useState<boolean>(true);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  useEffect(() => {
    loadPresets();
  }, []);

  const loadPresets = async () => {
    try {
      const data = await api.getDocketPresets();
      setPresets(data);
      if (data.length > 0) {
        setSelectedPresetId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load presets:', err);
    }
  };

  const handlePresetChange = (presetId: string) => {
    setSelectedPresetId(presetId);
    setRawText('');
    setUploadedFile(null);
    runAnalysis(presetId, '');
  };

  const runAnalysis = async (presetId?: string, text?: string) => {
    setAnalyzing(true);
    try {
      const res = await api.analyzeDocket({
        preset_id: presetId || undefined,
        raw_text: text || undefined
      });
      setAnalysisResult(res);
      if (!rawText && res.docket?.raw_text) {
        setRawText(res.docket.raw_text.trim());
      }
    } catch (err: any) {
      alert(err.message || 'Failed to analyze case file.');
    } finally {
      setAnalyzing(false);
    }
  };

  const processFile = async (file: File) => {
    setUploadedFile(file);
    setAnalyzing(true);
    try {
      const res = await api.uploadDocketFile(file);
      setAnalysisResult(res);
      setSelectedPresetId('custom');
      if (res.docket?.raw_text) {
        setRawText(res.docket.raw_text);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to parse uploaded document.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleDownloadSampleFile = () => {
    const sampleText = `BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION, NEW DELHI
COMPLAINT PETITION NO. CC/312/2023

IN THE MATTER OF:
Dr. V.K. Aggarwal, Resident of Greater Kailash-II, New Delhi ... COMPLAINANT
VERSUS
1. InterGlobe Aviation Ltd. (IndiGo), Central Wing, Gurgaon ... OPPOSITE PARTY NO. 1
2. MakeMyTrip (India) Pvt. Ltd., DLF Cyber City, Gurgaon ... OPPOSITE PARTY NO. 2

PETITION UNDER SECTION 35 OF THE CONSUMER PROTECTION ACT, 2019 FOR DEFICIENCY IN SERVICE AND UNFAIR TRADE PRACTICE.

1. That on 18th December 2023, the Complainant booked four return flight tickets from New Delhi to Kochi for family medical conference under PNR No. 6E-5821 through the online portal of Opposite Party No. 2, remitting consideration of Rs 38,450/- via net banking (Exhibit C-1).
2. That on 14th January 2024, Opposite Party No. 1 unilaterally grounded flight operations due to dense fog and operational constraints, thereby canceling the scheduled transit (Exhibit C-2).
3. That as per the Directorate General of Civil Aviation (DGCA) Civil Aviation Requirements and Rule 7 of the Consumer Protection (E-Commerce) Rules, 2020, upon carrier-initiated flight cancellation, the passenger is entitled to immediate 100% refund of the full consideration to the original payment source.
4. That despite formal written cancellation demand dated 16th January 2024 and legal notice dated 3rd February 2024 (Exhibit C-3), Opposite Party No. 2 issued non-transferable airline credit shell valid only for 6 months, refusing bank refund.
5. That the Opposite Parties have deliberately withheld Rs 38,450/- consideration past 30 days, causing acute mental harassment and financial prejudice.

PRAYER:
(a) Direct Opposite Parties to immediately refund Rs 38,450/- along with 9% interest per annum.
(b) Award compensation of Rs 25,000/- for unfair trade practice under Section 2(47) of CPA 2019.`;

    const blob = new Blob([sampleText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Official_Consumer_Complaint_IndiGo_CC_312.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintAnalysisReport = () => {
    if (!analysisResult) return;
    const esc = (v: any) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const dk = analysisResult.docket || {};
    const sc = analysisResult.ai_scores || {};
    const lr = analysisResult.legal_reasoning || {};
    const nash = analysisResult.nash_proposals || [];
    const laws = (lr.applied_laws || [])
      .map((l: any) => `<li><strong>${esc(l.act)} — Sec ${esc(l.section_number)}</strong>: ${esc(l.heading)}</li>`)
      .join('');
    const nashRows = nash
      .map(
        (p: any) =>
          `<tr><td>${esc(p.title)}</td><td>₹${Number(p.amount || 0).toLocaleString('en-IN')}</td><td>${esc(p.fairness_score)}/100</td><td>${esc(p.terms)}</td></tr>`
      )
      .join('');
    const win = window.open('', '_blank', 'width=900,height=760');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>SettleIt AI Report - ${esc(dk.citation || 'Docket')}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; line-height: 1.5; font-size: 12px; }
        .hdr { border-bottom: 2px solid #0E6B5C; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
        .hdr h1 { margin: 0; font-size: 18px; color: #0E6B5C; }
        .pill { display: inline-block; background: #f0fdfa; border: 1px solid #99f6e4; color: #0E6B5C; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
        .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 12px 0; }
        .card { border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px; background: #f8fafc; }
        .card small { color: #64748b; text-transform: uppercase; font-size: 10px; display: block; }
        .card strong { font-size: 15px; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-size: 11px; }
        th { background: #f1f5f9; }
        h2 { font-size: 13px; text-transform: uppercase; color: #0E6B5C; margin: 16px 0 6px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; }
      </style></head><body>
      <div class="hdr">
        <div>
          <span class="pill">SettleIt AI Legal Evaluation Report</span>
          <h1>${esc(dk.title)}</h1>
          <div>${esc(dk.forum)} • Citation: <strong>${esc(dk.citation)}</strong></div>
        </div>
        <div style="text-align:right">
          <div>Claim Value: <strong>₹${Number(dk.claim_amount || 0).toLocaleString('en-IN')}</strong></div>
          <div style="font-size:10px;color:#64748b">CPU Latency: ${esc(analysisResult.analysis_ms)} ms</div>
        </div>
      </div>
      <div class="grid">
        <div class="card"><small>Evidence Strength</small><strong>${esc(sc.overall_evidence_score)}%</strong></div>
        <div class="card"><small>Statutory Match</small><strong>${esc(sc.statutory_grounding_score)}%</strong></div>
        <div class="card"><small>Classifier Confidence</small><strong>${esc(sc.classification_confidence)}%</strong></div>
        <div class="card"><small>Settlement Index</small><strong>${esc(sc.settlement_likelihood)}%</strong></div>
      </div>
      <h2>Parties & Source File</h2>
      <p><strong>Complainant:</strong> ${esc(dk.complainant?.name)} &nbsp;|&nbsp; <strong>Respondent:</strong> ${esc(dk.respondent?.name)}</p>
      <p style="font-size:11px;color:#475569">Source: ${esc(analysisResult.filename || 'Pasted/Preset Text')} • SHA-256: ${esc(sc.uploaded_file_sha256 || 'N/A')}</p>
      <h2>Grounded India Code Statutes & Reasoning</h2>
      <p>${esc(lr.decision_summary)}</p>
      <ul>${laws}</ul>
      <h2>Nash Bargaining Settlement Proposals</h2>
      <table><thead><tr><th>Option</th><th>Amount</th><th>Fairness</th><th>Terms</th></tr></thead><tbody>${nashRows}</tbody></table>
      <p style="margin-top:16px;font-size:10px;color:#64748b">Decision support, not legal advice. Generated deterministically by SettleIt ODR Engine.</p>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  const handleInstantiate = async () => {
    if (!analysisResult) return;
    setInstantiating(true);
    try {
      const res = await api.instantiateDocket({
        preset_id: selectedPresetId !== 'custom' ? selectedPresetId : undefined,
        custom_analysis: selectedPresetId === 'custom' ? analysisResult.docket : undefined,
        is_pilot: isPilot
      });
      router.push(res.redirect_url);
    } catch (err: any) {
      alert(err.message || 'Failed to instantiate live dispute.');
      setInstantiating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-mono transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Dashboard</span>
        </Link>
        <span className="text-xs font-mono text-slate-400">
          Faculty Evaluation & Public Case Docket Ingestion Module
        </span>
      </div>

      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded bg-[#0E6B5C]/10 text-[#0E6B5C] flex items-center justify-center">
              <FileUp className="w-4.5 h-4.5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {isHi ? 'लाइव कानूनी दस्तावेज़ अपलोड और विश्लेषण' : 'Live Legal Document Upload & Docket Decomposition'}
            </h1>
          </div>
          <p className="text-xs text-slate-500 max-w-3xl leading-relaxed">
            {isHi
              ? 'सार्वजनिक उपभोक्ता आयोग या अदालत से कोई भी केस दस्तावेज़ (.pdf, .txt, .md) अपलोड करें। SettleIt पक्षों, समयरेखा, साक्ष्य सूचकांक और इंडिया कोड कानूनों का त्वरित विश्लेषण करता है।'
              : 'Upload any actual case document (.pdf, .txt, .md) downloaded from public consumer commissions or courts (e.g. e-Daakhil, DCDRC, Confonet). SettleIt reads the document live, extracts parties, reconstructs the timeline, builds numbered exhibits (C-1, C-2), grounds statutes against India Code via RAG, and launches an end-to-end live dispute cockpit.'}
          </p>
        </div>

        {analysisResult && (
          <button
            onClick={handleInstantiate}
            disabled={instantiating}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded-md text-xs font-semibold transition-all shadow-sm shrink-0 disabled:opacity-50"
          >
            {instantiating ? (
              <span>Sealing Cryptographic Chain...</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Instantiate Live Case Cockpit</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Ingestion Mode Tabs & Input */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4 shadow-xs">
            
            {/* Input Mode Switcher */}
            <div className="flex border-b border-slate-200 pb-2 gap-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => setInputMode('upload')}
                className={`pb-1.5 transition-colors border-b-2 flex items-center gap-1.5 ${
                  inputMode === 'upload'
                    ? 'border-[#0E6B5C] text-[#0E6B5C] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>{isHi ? 'दस्तावेज़ अपलोड (.pdf / .txt)' : 'Upload Document (.pdf / .txt)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInputMode('presets')}
                className={`pb-1.5 transition-colors border-b-2 flex items-center gap-1.5 ${
                  inputMode === 'presets'
                    ? 'border-[#0E6B5C] text-[#0E6B5C] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isHi ? 'सार्वजनिक केस नमूने' : 'Public Presets'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInputMode('paste')}
                className={`pb-1.5 transition-colors border-b-2 flex items-center gap-1.5 ${
                  inputMode === 'paste'
                    ? 'border-[#0E6B5C] text-[#0E6B5C] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isHi ? 'पाठ पेस्ट करें' : 'Paste Text'}</span>
              </button>
            </div>

            {/* MODE 1: FILE UPLOAD DROPZONE */}
            {inputMode === 'upload' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Upload Case Document
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href="/sample_case_documents/Real_Case_Harjas_Singh_Sodhi_vs_Amazon_DCDRC_CC74_2024.pdf"
                      download="Real_Case_Harjas_Singh_Sodhi_vs_Amazon_DCDRC_CC74_2024.pdf"
                      className="text-[11px] font-mono text-emerald-700 hover:underline inline-flex items-center gap-1 font-semibold"
                      title="DCDRC East Delhi Amazon Laptop Case PDF (CC/74/2024)"
                    >
                      <Download className="w-3 h-3" />
                      <span>Amazon (.pdf)</span>
                    </a>
                    <a
                      href="/sample_case_documents/Real_Case_Amit_Kumar_vs_Flipkart_DCDRC_CC114_2025.pdf"
                      download="Real_Case_Amit_Kumar_vs_Flipkart_DCDRC_CC114_2025.pdf"
                      className="text-[11px] font-mono text-emerald-700 hover:underline inline-flex items-center gap-1 font-semibold"
                      title="DCDRC Charkhi Dadri Flipkart Order Cancellation Case PDF (CC/114/2025)"
                    >
                      <Download className="w-3 h-3" />
                      <span>Flipkart (.pdf)</span>
                    </a>
                    <a
                      href="/sample_case_documents/Real_Case_J_Srinivas_vs_Sony_India_DCDRC_CC114_2024.pdf"
                      download="Real_Case_J_Srinivas_vs_Sony_India_DCDRC_CC114_2024.pdf"
                      className="text-[11px] font-mono text-emerald-700 hover:underline inline-flex items-center gap-1 font-semibold"
                      title="DCDRC-II Hyderabad Sony TV Defect Case PDF (CC/114/2024)"
                    >
                      <Download className="w-3 h-3" />
                      <span>Sony TV (.pdf)</span>
                    </a>
                    <a
                      href="/sample_case_documents/Real_Case_Rakesh_Kumar_vs_IndiGo_DCDRC_CC74_2025.pdf"
                      download="Real_Case_Rakesh_Kumar_vs_IndiGo_DCDRC_CC74_2025.pdf"
                      className="text-[11px] font-mono text-emerald-700 hover:underline inline-flex items-center gap-1 font-semibold"
                      title="DCDRC Shimla IndiGo Refund Case PDF (CC/74/2025)"
                    >
                      <Download className="w-3 h-3" />
                      <span>IndiGo (.pdf)</span>
                    </a>
                    <a
                      href="/sample_case_documents/Real_Case_Utkarsh_Srivastava_vs_Flipkart_HINDI_CC49_2024.pdf"
                      download="Real_Case_Utkarsh_Srivastava_vs_Flipkart_HINDI_CC49_2024.pdf"
                      className="text-[11px] font-mono text-amber-800 hover:underline inline-flex items-center gap-1 font-semibold"
                      title="DCDRC-II South Delhi Hindi Petition PDF (CC/49/2024)"
                    >
                      <Download className="w-3 h-3" />
                      <span>हिंदी याचिका (.pdf)</span>
                    </a>
                    <a
                      href="/sample_case_documents/Original_SCI_Supertech_vs_Rajni_Goyal_Judgment.pdf"
                      download="Original_SCI_Supertech_vs_Rajni_Goyal_Judgment.pdf"
                      className="text-[11px] font-mono text-purple-800 hover:underline inline-flex items-center gap-1 font-semibold"
                      title="Actual 8-page Supreme Court Judgment PDF (sci.gov.in)"
                    >
                      <Download className="w-3 h-3" />
                      <span>SC 8-Pg Real (.pdf)</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleDownloadSampleFile}
                      className="text-[11px] font-mono text-[#0E6B5C] hover:underline inline-flex items-center gap-1"
                      title="Download IndiGo Consumer Forum complaint petition (.txt)"
                    >
                      <Download className="w-3 h-3" />
                      <span>IndiGo (.txt)</span>
                    </button>
                  </div>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
                    isDragOver
                      ? 'border-[#0E6B5C] bg-teal-50/60'
                      : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center mx-auto mb-2 text-[#0E6B5C] shadow-2xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold text-slate-800">
                    {isHi ? 'फ़ाइल चुनने के लिए क्लिक करें या यहाँ छोड़ें' : 'Click to browse or drag & drop case file'}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isHi
                      ? 'आधिकारिक याचिकाएं, कोर्ट आदेश या शिकायतें (.pdf, .txt, .md)'
                      : 'Supports official petitions, court orders, or complaints (.pdf, .txt, .md)'}
                  </p>
                </div>

                {uploadedFile && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-semibold text-emerald-950 truncate max-w-xs">{uploadedFile.name}</div>
                        <div className="text-[10px] text-emerald-700 font-mono">
                          {(uploadedFile.size / 1024).toFixed(1)} KB • Document text extracted & decomposed
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFile(null);
                        setAnalysisResult(null);
                      }}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* MODE 2: PRESET DOCKETS */}
            {inputMode === 'presets' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500 mb-2">
                  Select a verified real public case file from our indexed legal library:
                </p>

                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePresetChange(p.id)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-all ${
                      selectedPresetId === p.id
                        ? 'border-[#0E6B5C] bg-teal-50/50 shadow-2xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-slate-900 truncate">{p.title}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">
                        ₹{p.claim_amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#0E6B5C] mb-1">{p.citation}</div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{p.summary}</p>
                  </button>
                ))}
              </div>
            )}

            {/* MODE 3: PASTE RAW TEXT */}
            {inputMode === 'paste' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Paste Legal Petition / Docket Text
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    {rawText.length} characters
                  </span>
                </div>
                <textarea
                  rows={9}
                  value={rawText}
                  onChange={(e) => {
                    setRawText(e.target.value);
                    setSelectedPresetId('custom');
                  }}
                  placeholder="Paste verbatim consumer forum petition or legal demand notice..."
                  className="w-full text-xs font-mono p-3 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#0E6B5C] bg-slate-50/50"
                />
                <button
                  type="button"
                  onClick={() => runAnalysis('custom', rawText)}
                  disabled={analyzing || !rawText.trim()}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-medium transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>{analyzing ? 'Decomposing Docket...' : 'Analyze Pasted Text'}</span>
                </button>
              </div>
            )}

            {/* Pilot Checkbox */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={isPilot}
                  onChange={(e) => setIsPilot(e.target.checked)}
                  className="rounded text-[#0E6B5C] focus:ring-[#0E6B5C]"
                />
                <span>Classroom Pilot Evaluation Mode</span>
              </label>

              <span className="text-[10px] font-mono text-slate-400">
                State Machine Enforced
              </span>
            </div>

          </div>
        </div>

        {/* Right Column: AI Extraction & Legal Synthesis Results */}
        <div className="lg:col-span-7 space-y-4">
          {analyzing ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3 shadow-xs">
              <div className="w-8 h-8 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-mono text-slate-600">
                Reading uploaded case document, extracting exhibits, and querying India Code RAG index...
              </div>
            </div>
          ) : !analysisResult ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-lg p-12 text-center text-xs text-slate-400">
              Upload a document or select a preset to preview structured decomposition.
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Card 1: Case Summary Header */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] font-mono text-[#0E6B5C] uppercase tracking-wider block font-bold">
                      {analysisResult.docket?.forum}
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {analysisResult.docket?.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      {analysisResult.filename && (
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block">
                          Source: {analysisResult.filename} ({(analysisResult.file_size / 1024).toFixed(1)} KB)
                        </span>
                      )}
                      {analysisResult.docket?.ai_classification?.category_label && (
                        <span className="text-[10px] font-mono text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 inline-block">
                          AI Class: {analysisResult.docket.ai_classification.category_label}
                        </span>
                      )}
                      {typeof analysisResult.analysis_ms === 'number' && (
                        <span className="text-[10px] font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 inline-block">
                          CPU Time: {analysisResult.analysis_ms} ms
                        </span>
                      )}
                      {analysisResult.docket?.document_metrics?.pages && (
                        <span className="text-[10px] font-mono text-indigo-800 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200 inline-block">
                          {analysisResult.docket.document_metrics.pages} {isHi ? 'पृष्ठ' : (analysisResult.docket.document_metrics.pages === 1 ? 'page' : 'pages')} • {analysisResult.docket.document_metrics.words?.toLocaleString('en-IN')} {isHi ? 'शब्द' : 'words'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                    <div className="sm:text-right">
                      <span className="text-[10px] font-mono text-slate-400 block uppercase">Claim Value</span>
                      <span className="text-lg font-bold text-emerald-700">
                        ₹{analysisResult.docket?.claim_amount?.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handlePrintAnalysisReport}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded text-[11px] font-medium transition-colors"
                    >
                      <Printer className="w-3 h-3 text-[#0E6B5C]" />
                      <span>{isHi ? 'AI रिपोर्ट प्रिंट करें' : 'Print AI Report'}</span>
                    </button>
                  </div>
                </div>

                {/* Guardrail Alerts for > ₹5L claims or unextracted default amount */}
                {(analysisResult.docket?.exceeds_small_claims_cap ||
                  analysisResult.docket?.document_metrics?.amount_detected === false) && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      {analysisResult.docket?.exceeds_small_claims_cap && (
                        <div>
                          <strong>{isHi ? 'उच्च-मूल्य दावा चेतावनी (> ₹5,00,000):' : 'Pecuniary Jurisdiction Alert (> ₹5,00,000):'}</strong>{' '}
                          {isHi
                            ? 'यह दावा सेटलइट के ₹5,00,000 लघु-दावा लक्ष्य से अधिक है — Nash सीमा केवल परामर्श मानक के रूप में दिखाई गई है।'
                            : 'Claim exceeds SettleIt small-claims ODR ceiling (₹5,00,000). Nash benchmarks shown are advisory estimates only.'}
                        </div>
                      )}
                      {analysisResult.docket?.document_metrics?.amount_detected === false && (
                        <div>
                          <strong>{isHi ? 'अनिर्दिष्ट दावा राशि:' : 'Amount Not Stated in Text:'}</strong>{' '}
                          {isHi
                            ? 'दस्तावेज़ में स्पष्ट रुपये मूल्य नहीं मिला; मानक ₹25,000 आधार लागू किया गया है।'
                            : 'No rupee amount appeared verbatim in this order (procedural appeal); ₹25,000 baseline applied.'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Parties Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-3 rounded border border-slate-100">
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono uppercase text-slate-400 block">Complainant / Petitioner</span>
                    <span className="font-semibold text-slate-800 block break-words">{analysisResult.docket?.complainant?.name}</span>
                    <span className="text-[11px] font-mono text-slate-500 block break-all">{analysisResult.docket?.complainant?.email}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono uppercase text-slate-400 block">Opposite Party / Respondent</span>
                    <span className="font-semibold text-slate-800 block break-words">{analysisResult.docket?.respondent?.name}</span>
                    <span className="text-[11px] font-mono text-slate-500 block break-all">{analysisResult.docket?.respondent?.email}</span>
                  </div>
                </div>

                {/* Short Plain-English AI Decision & Applied Law Reasoning */}
                {analysisResult.legal_reasoning && (
                  <div className="p-3.5 rounded-lg bg-teal-50/70 border border-teal-200 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0E6B5C] uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5" />
                        <span>{isHi ? 'एआई कानूनी तर्क एवं लागू धाराएं' : 'AI Legal Reasoning & Applied Statutes'}</span>
                      </span>
                      <span className="text-[10px] font-mono text-teal-800">India Code Grounded</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">
                      {analysisResult.legal_reasoning.decision_summary}
                    </p>
                    {Array.isArray(analysisResult.legal_reasoning.applied_laws) && analysisResult.legal_reasoning.applied_laws.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {analysisResult.legal_reasoning.applied_laws.map((law: any, idx: number) => (
                          <span key={idx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-slate-800 border border-teal-200">
                            {law.act} &bull; Sec {law.section_number}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Card 2: AI Case Assessment & Evidence Strength Scorecard */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0E6B5C]" />
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      AI Evidentiary Strength & Claim Merit Score
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-50 text-[#0E6B5C] border border-teal-200">
                    Classifier Confidence: {analysisResult.ai_scores?.classification_confidence ?? 0}%
                  </span>
                </div>

                {/* Score Hero Summary */}
                <div className="p-4 bg-gradient-to-r from-teal-50/70 via-slate-50 to-emerald-50/50 border border-teal-200/80 rounded-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    <div className="w-16 h-16 rounded-full bg-[#0E6B5C] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                      <span className="text-xl font-bold font-mono leading-none">
                        {analysisResult.ai_scores?.overall_evidence_score ?? 0}%
                      </span>
                      <span className="text-[9px] uppercase tracking-wider text-teal-100 mt-0.5">Strength</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {analysisResult.ai_scores?.evidence_level ?? 'Evaluated'} Evidentiary Merit
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold uppercase">
                          {(analysisResult.ai_scores?.overall_evidence_score ?? 0) >= 65 ? 'Tier 1 Mediation Ready' : 'Upload Supporting Proof'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {analysisResult.ai_scores?.recommendation}
                      </p>
                      {analysisResult.ai_scores?.uploaded_file_sha256 && (
                        <p className="text-[10px] font-mono text-emerald-800 mt-1 break-all">
                          Document SHA-256: {analysisResult.ai_scores.uploaded_file_sha256}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="border-t lg:border-t-0 lg:border-l border-teal-200/60 pt-3 lg:pt-0 lg:pl-4 text-xs font-mono shrink-0 space-y-1">
                    <div className="text-[10px] text-slate-400 uppercase">Settlement Likelihood</div>
                    <div className="text-lg font-bold text-[#0E6B5C]">
                      {analysisResult.ai_scores?.settlement_likelihood ?? 0}%
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Statutory Match: {analysisResult.ai_scores?.statutory_grounding_score ?? 0}%
                    </div>
                  </div>
                </div>

                {/* Real Calculated Breakdown Factors */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {(analysisResult.ai_scores?.factors || []).map((factor: any, idx: number) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 text-[11px]">{factor.name}</span>
                        <span className="font-mono text-[#0E6B5C] font-bold text-[11px]">
                          {typeof factor.score === 'number' ? `${factor.score}%` : (factor.passed ? 'Verified' : 'Pending')}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-[#0E6B5C] h-1.5 rounded-full"
                          style={{ width: `${typeof factor.score === 'number' ? factor.score : (factor.passed ? 100 : 15)}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        {factor.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 3: Grounded Legal Citations & Reference Range */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#0E6B5C]" />
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Grounded Statutory Citations (India Code)
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Decision support, not legal advice
                  </span>
                </div>

                <div className="space-y-2">
                  {analysisResult.grounded_provisions?.slice(0, 3).map((prov: any) => (
                    <div key={prov.id} className="p-3 bg-slate-50 rounded border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800">{prov.act}</span>
                          <span className="font-mono text-[11px] bg-slate-200/80 px-1.5 py-0.2 rounded text-slate-700">
                            {prov.section_number}
                          </span>
                        </div>
                        <a
                          href={prov.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#0E6B5C] inline-flex items-center gap-1 hover:underline font-mono"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Official Text</span>
                        </a>
                      </div>
                      <div className="text-[11px] text-slate-600 font-medium">{prov.heading}</div>
                      <p className="text-[11px] text-slate-500 font-mono line-clamp-2">{prov.text}</p>
                    </div>
                  ))}
                </div>

                {/* AI Reference Range */}
                {analysisResult.reference_range && (
                  <div className="p-3 bg-teal-50/60 border border-teal-200 rounded text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-semibold text-teal-900">
                      <span>Statutory Reference Range for Mediation:</span>
                      <span className="font-mono text-sm text-[#0E6B5C]">
                        ₹{analysisResult.reference_range.min_amount?.toLocaleString('en-IN')} — ₹{analysisResult.reference_range.max_amount?.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="text-[11px] text-teal-800 leading-relaxed">
                      {analysisResult.reference_range.rationale}
                    </p>
                  </div>
                )}

                {/* 3 Synthesized Nash Bargaining Settlement Proposals */}
                {Array.isArray(analysisResult.nash_proposals) && analysisResult.nash_proposals.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">
                      AI-Synthesized Nash Bargaining Settlement Options
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {analysisResult.nash_proposals.map((prop: any, idx: number) => (
                        <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-slate-900 leading-tight">{prop.title}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold shrink-0">
                              {prop.fairness_score}/100
                            </span>
                          </div>
                          <div className="text-base font-bold text-[#0E6B5C] font-mono">
                            ₹{Number(prop.amount || 0).toLocaleString('en-IN')}
                          </div>
                          <p className="text-[10px] text-slate-600 leading-snug line-clamp-3">
                            {prop.summary || prop.legal_basis}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Card 3B: Extracted Chronological Timeline */}
              {Array.isArray(analysisResult.docket?.timeline) && analysisResult.docket.timeline.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#0E6B5C]" />
                      <span>Reconstructed Case Timeline ({analysisResult.docket.timeline.length} Events)</span>
                    </h3>
                    <span className="text-[10px] font-mono text-slate-400">Extracted from Petition Dates</span>
                  </div>
                  <div className="space-y-2">
                    {analysisResult.docket.timeline.map((ev: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded border border-slate-200 bg-slate-50/50 flex items-start gap-3 text-xs">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-teal-50 text-[#0E6B5C] border border-teal-200 shrink-0 mt-0.5">
                          {ev.date}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900">{ev.title}</div>
                          <div className="text-[11px] text-slate-600 leading-relaxed">{ev.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Card 3: Agreed Facts vs Disputed Facts */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-[#0E6B5C]" />
                  <span>Agreed Facts vs Disputed Facts Synthesis</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-emerald-50/50 border border-emerald-200 rounded space-y-1.5">
                    <span className="text-[11px] font-bold text-emerald-900 block">Agreed Transaction Facts:</span>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-emerald-800">
                      {analysisResult.docket?.agreed_facts?.map((f: string, i: number) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3 bg-amber-50/50 border border-amber-200 rounded space-y-1.5">
                    <span className="text-[11px] font-bold text-amber-900 block">Contested Issues:</span>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-800">
                      {analysisResult.docket?.disputed_facts?.map((f: string, i: number) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Card 4: Numbered Exhibits Index */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#0E6B5C]" />
                    <span>Numbered Exhibits Index ({analysisResult.docket?.exhibits?.length})</span>
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">Cryptographically Hashed (SHA-256)</span>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded text-xs font-mono">
                  {analysisResult.docket?.exhibits?.map((ex: any, idx: number) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between bg-white hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0E6B5C] bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 text-[11px]">
                          {ex.exhibit_number}
                        </span>
                        <div>
                          <div className="text-slate-800 font-semibold">{ex.file_name}</div>
                          <div className="text-[10px] text-slate-400 font-sans">{ex.description}</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {(ex.file_size / 1024).toFixed(1)} KB
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Quick Action */}
              <div className="p-4 bg-slate-900 text-white rounded-lg flex items-center justify-between shadow-xs">
                <div>
                  <div className="font-semibold text-xs">Ready to test with teacher / evaluators?</div>
                  <div className="text-[11px] text-slate-400">
                    Instantiates this case in SQLite, seeds the negotiation ladder, and opens the live cockpit.
                  </div>
                </div>

                <button
                  onClick={handleInstantiate}
                  disabled={instantiating}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded text-xs transition-colors shadow-xs shrink-0 disabled:opacity-50"
                >
                  {instantiating ? 'Instantiating...' : 'Launch Live Case Cockpit →'}
                </button>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
