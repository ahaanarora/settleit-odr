'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { 
  ShieldCheck, 
  Download, 
  Trash2, 
  Languages, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  UserX,
  FileJson,
  Cpu
} from 'lucide-react';

export default function SettingsPrivacyPage() {
  const { user, language, setLanguage, t, logout } = useAuth();

  const [dataConsent, setDataConsent] = useState(user?.consent_data_processing ?? true);
  const [aiConsent, setAiConsent] = useState(user?.consent_ai_assistance ?? true);
  const [isUpdatingConsent, setIsUpdatingConsent] = useState(false);
  const [consentSavedMsg, setConsentSavedMsg] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSaveConsent = async () => {
    setIsUpdatingConsent(true);
    setConsentSavedMsg(false);
    try {
      await api.updateConsent(dataConsent, aiConsent);
      setConsentSavedMsg(true);
      setTimeout(() => setConsentSavedMsg(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdatingConsent(false);
    }
  };

  const handleDownloadDataExport = async () => {
    setIsExporting(true);
    try {
      const data = await api.exportData();
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `settleit_gdpr_data_export_${user?.id || 'archive'}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      alert("Failed to export data: " + err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await api.deleteAccount();
      alert("Account PII anonymized and erased under Right to Erasure.");
      logout();
      window.location.href = '/';
    } catch (err) {
      alert("Deletion failed: " + err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="pb-6 border-b border-peach-200 dark:border-charcoal-800">
        <h1 className="font-serif text-3xl font-bold text-maroon-900 dark:text-cream-100">
          {t.privacy.title}
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          {t.privacy.subtitle}
        </p>
      </div>

      {consentSavedMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Consent preferences updated and synchronized successfully.</span>
        </div>
      )}

      {/* 1. Language & Accessibility Switch */}
      <div className="p-6 rounded-3xl bg-white dark:bg-charcoal-800 border border-peach-200 dark:border-charcoal-700 shadow-soft space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-maroon-900 dark:text-cream-100">
          <Languages className="w-4 h-4 text-orange-500" />
          <span>Platform Language / भाषा चयन</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Switch interface language across all pages, case rooms, and reports.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setLanguage('en')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              language === 'en'
                ? 'bg-orange-500 text-white border-orange-500 shadow-soft'
                : 'border-peach-200 dark:border-charcoal-700 text-maroon-900 dark:text-cream-100 hover:bg-peach-50'
            }`}
          >
            English (EN)
          </button>
          <button
            onClick={() => setLanguage('hi')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              language === 'hi'
                ? 'bg-orange-500 text-white border-orange-500 shadow-soft'
                : 'border-peach-200 dark:border-charcoal-700 text-maroon-900 dark:text-cream-100 hover:bg-peach-50'
            }`}
          >
            हिन्दी (Hindi)
          </button>
        </div>
      </div>

      {/* 2. Consent Controls (GDPR / DPDPA) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-charcoal-800 border border-peach-200 dark:border-charcoal-700 shadow-soft space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-maroon-900 dark:text-cream-100">
          <ShieldCheck className="w-4 h-4 text-orange-500" />
          <span>Statutory Consent Management</span>
        </div>

        <div className="space-y-4 text-xs">
          
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={dataConsent}
              onChange={(e) => setDataConsent(e.target.checked)}
              className="mt-0.5 rounded text-orange-500 focus:ring-orange-500 w-4 h-4"
            />
            <div>
              <span className="font-semibold text-maroon-900 dark:text-cream-100 block">
                {t.privacy.dataProcessingConsent}
              </span>
              <span className="text-muted-foreground text-[11px] leading-relaxed">
                Permits SettleIt to process dispute submissions, uploaded evidence, and case metadata strictly for online resolution proceedings.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setAiConsent(e.target.checked)}
              className="mt-0.5 rounded text-orange-500 focus:ring-orange-500 w-4 h-4"
            />
            <div>
              <span className="font-semibold text-maroon-900 dark:text-cream-100 block">
                {t.privacy.aiAssistanceConsent}
              </span>
              <span className="text-muted-foreground text-[11px] leading-relaxed">
                Permits offline NLP entity extraction, claim categorization, and algorithmic Nash bargaining proposal generation under human supervision.
              </span>
            </div>
          </label>

        </div>

        <div className="pt-2">
          <button
            onClick={handleSaveConsent}
            disabled={isUpdatingConsent}
            className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-xs shadow-soft transition"
          >
            {isUpdatingConsent ? 'Updating...' : 'Save Consent Preferences'}
          </button>
        </div>
      </div>

      {/* 3. Data Portability (Export JSON) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-charcoal-800 border border-peach-200 dark:border-charcoal-700 shadow-soft space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-maroon-900 dark:text-cream-100">
          <FileJson className="w-4 h-4 text-orange-500" />
          <span>Data Portability & Export (GDPR Art. 20)</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Download a complete portable machine-readable archive containing your user profile, all initiated dispute records, submitted narratives, and evidence file references.
        </p>
        <button
          onClick={handleDownloadDataExport}
          disabled={isExporting}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-peach-300 dark:border-charcoal-600 text-maroon-900 dark:text-cream-100 font-semibold text-xs hover:bg-peach-100 dark:hover:bg-charcoal-700 transition"
        >
          <Download className="w-4 h-4 text-orange-500" />
          <span>{isExporting ? 'Generating JSON...' : t.privacy.exportData}</span>
        </button>
      </div>

      {/* 4. Security & Cryptographic Ledger Status */}
      <div className="p-6 rounded-3xl bg-cream-50/70 dark:bg-charcoal-900 border border-peach-200 dark:border-charcoal-700 space-y-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-maroon-900 dark:text-cream-100">
          <Lock className="w-4 h-4 text-emerald-600" />
          <span>Cryptographic Security & Audit Integrity</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[11px]">
          <div className="p-3 rounded-xl bg-white dark:bg-charcoal-800 border border-peach-100 dark:border-charcoal-700">
            <span className="font-semibold text-maroon-900 dark:text-cream-100 block">Ledger Hashing:</span>
            <span className="text-muted-foreground">SHA-256 Block-Chained (Genesis to Leaf)</span>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-charcoal-800 border border-peach-100 dark:border-charcoal-700">
            <span className="font-semibold text-maroon-900 dark:text-cream-100 block">Evidence Integrity:</span>
            <span className="text-muted-foreground">SHA-256 Per-File Digital Fingerprints</span>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-charcoal-800 border border-peach-100 dark:border-charcoal-700">
            <span className="font-semibold text-maroon-900 dark:text-cream-100 block">AI Offline Mode:</span>
            <span className="text-muted-foreground">Zero External Cloud Data Transmission</span>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-charcoal-800 border border-peach-100 dark:border-charcoal-700">
            <span className="font-semibold text-maroon-900 dark:text-cream-100 block">Authentication:</span>
            <span className="text-muted-foreground">Bcrypt Hashing + HS256 JWT RBAC</span>
          </div>
        </div>
      </div>

      {/* 5. Right to Erasure / Account Deletion */}
      <div className="p-6 rounded-3xl bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-rose-800 dark:text-rose-200">
          <Trash2 className="w-4 h-4 text-rose-600" />
          <span>Right to Erasure / Data Anonymization</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t.privacy.auditContinuity}
        </p>

        {!deleteConfirmOpen ? (
          <button
            onClick={() => setDeleteConfirmOpen(true)}
            className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs font-semibold transition"
          >
            {t.privacy.deleteAccount}
          </button>
        ) : (
          <div className="p-4 rounded-2xl bg-white dark:bg-charcoal-900 border border-rose-300 dark:border-rose-800 space-y-3">
            <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
              Confirm permanent account data erasure?
            </p>
            <p className="text-[11px] text-muted-foreground">
              All personal names, email addresses, and phone numbers will be permanently overwritten with anonymous hashes. This action cannot be reversed.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteConfirmOpen(false)}
                className="px-3 py-1.5 rounded-xl border text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-soft transition"
              >
                {isDeleting ? 'Erasing...' : 'Confirm Permanent Erasure'}
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
