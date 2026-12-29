'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { 
  Gavel, 
  ShieldCheck, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight, 
  Scale, 
  FileText, 
  RefreshCw,
  Edit3
} from 'lucide-react';

export default function MediatorConsolePage() {
  const { user, t, language, switchDemoRole } = useAuth();
  const isHi = language === 'hi';
  const [flaggedCases, setFlaggedCases] = useState<any[]>([]);
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Override Form State
  const [overrideTitle, setOverrideTitle] = useState('Certified Mediator Supervised Compromise');
  const [overrideAmount, setOverrideAmount] = useState<number | ''>(25000);
  const [overrideTerms, setOverrideTerms] = useState(
    'Vendor provides 60% direct bank refund within 48 hours, while claimant agrees to return the unit at vendor expense with mutual release of statutory penalties.'
  );
  const [overrideJustification, setOverrideJustification] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const queue = await api.getMediatorQueue();
      setFlaggedCases(queue);
      if (queue.length > 0 && !selectedCase) {
        // Load details for first flagged case
        loadSelectedCase(queue[0].id);
      }
    } catch (err) {
      console.error("Failed to load mediator queue", err);
    } finally {
      setLoading(false);
    }
  };

  const loadSelectedCase = async (id: string) => {
    try {
      const detail = await api.getCaseDetail(id);
      setSelectedCase(detail);
      setOverrideAmount(Math.round(detail.case.claim_amount * 0.70));
      setOverrideJustification(
        `Technical evidence and unboxing records justify a balanced 70% refund while avoiding extended arbitration overhead.`
      );
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, [user]);

  const handleSubmitOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !overrideAmount || overrideJustification.length < 15) return;
    setIsSubmitting(true);
    setSuccessMsg(null);
    try {
      await api.submitMediatorOverride({
        case_id: selectedCase.case.id,
        title: overrideTitle,
        amount: Number(overrideAmount),
        currency: selectedCase.case.currency || 'INR',
        terms: overrideTerms,
        fairness_score: 93.5,
        justification: overrideJustification
      });
      setSuccessMsg("Mediator Override successfully committed to Cryptographic Audit Ledger!");
      // Refresh case details
      await loadSelectedCase(selectedCase.case.id);
      fetchQueue();
    } catch (err: any) {
      alert("Override submission failed: " + (err.message || 'Error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isMediatorOrAdmin = user?.role === 'mediator' || user?.role === 'admin';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-peach-200 dark:border-charcoal-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-3xl font-bold text-maroon-900 dark:text-cream-100">
              {t.mediator.title}
            </h1>
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-xs flex items-center gap-1.5 border border-emerald-300 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.mediator.badge}</span>
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {isHi
              ? 'AI प्रस्तावों की निगरानी करें, विवादित मामलों की समीक्षा करें और अनिवार्य लिखित कारण के साथ विधिक रूप से बाध्यकारी मध्यस्थता निर्णय जारी करें।'
              : 'Supervise algorithmic proposals, review contested disputes, and issue legally binding mediated determinations with mandatory written justifications.'}
          </p>
        </div>

        {/* Switch to Dr. Arushi Malik if not in mediator mode */}
        {!isMediatorOrAdmin && (
          <button
            onClick={() => switchDemoRole('mediator')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-soft transition"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>Switch to Mediator (Dr. Arushi Malik)</span>
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Grid: Queue on Left, Side-by-Side Review on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Flagged Queue (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-bold text-maroon-900 dark:text-cream-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>Flagged Queue ({flaggedCases.length})</span>
            </h2>
            <button onClick={fetchQueue} className="p-1 rounded-lg text-muted-foreground hover:bg-peach-100">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
            {flaggedCases.map((c) => {
              const isSelected = selectedCase?.case?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => loadSelectedCase(c.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition text-xs space-y-2 ${
                    isSelected
                      ? 'border-orange-500 bg-peach-50 dark:bg-charcoal-800 shadow-soft'
                      : 'border-peach-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:bg-peach-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                      {c.case_number}
                    </span>
                    <span className="capitalize px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      {c.tier}
                    </span>
                  </div>

                  <h3 className="font-semibold text-maroon-900 dark:text-cream-100 line-clamp-2">
                    {c.title}
                  </h3>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-peach-100 dark:border-charcoal-700">
                    <span>Claim: {c.currency} {c.claim_amount?.toLocaleString()}</span>
                    <span className="text-orange-600 dark:text-orange-400 font-semibold flex items-center gap-0.5">
                      Review <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Side-by-Side AI Suggestion vs Mediator Override (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          {selectedCase ? (
            <div className="p-6 rounded-3xl bg-white dark:bg-charcoal-850 border border-peach-200 dark:border-charcoal-700 shadow-soft space-y-6 animate-fade-in">
              
              {/* Case Header in Console */}
              <div className="flex items-start justify-between border-b border-peach-200 dark:border-charcoal-700 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400">
                      {selectedCase.case.case_number}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-peach-100 dark:bg-charcoal-750 font-medium capitalize">
                      {selectedCase.case.legal_category?.replace('_', ' ')}
                    </span>
                  </div>
                  <h2 className="font-serif text-xl font-bold text-maroon-900 dark:text-cream-100 mt-1">
                    {selectedCase.case.title}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Initiator: {selectedCase.initiator?.name} · Respondent: {selectedCase.respondent?.name}
                  </p>
                </div>
                <Link
                  href={`/disputes/${selectedCase.case.id}`}
                  className="px-3.5 py-1.5 rounded-xl border border-peach-300 dark:border-charcoal-600 text-xs font-semibold hover:bg-peach-100 dark:hover:bg-charcoal-750 transition"
                >
                  Open Live Case Room
                </Link>
              </div>

              {/* Side-by-Side Comparison Container */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Column A: Primary Algorithmic AI Suggestion */}
                <div className="p-4 rounded-2xl bg-cream-50 dark:bg-charcoal-900 border border-peach-200 dark:border-charcoal-700 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Algorithmic Proposal (Option 1)
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600">
                      {selectedCase.proposals?.[0]?.fairness_score || 88}% Fair
                    </span>
                  </div>

                  <p className="font-serif font-bold text-base text-maroon-900 dark:text-cream-100">
                    {selectedCase.proposals?.[0]?.title || 'Standard Commercial Remedy'}
                  </p>

                  <p className="font-serif text-xl font-bold text-orange-600 dark:text-orange-400">
                    {selectedCase.case.currency} {selectedCase.proposals?.[0]?.amount?.toLocaleString()}
                  </p>

                  <p className="text-muted-foreground leading-relaxed text-[11px]">
                    {selectedCase.proposals?.[0]?.terms}
                  </p>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-charcoal-800 border border-peach-100 dark:border-charcoal-700 text-[10px] text-muted-foreground space-y-1">
                    <span className="font-semibold text-maroon-900 dark:text-cream-200 block">Algorithmic Basis:</span>
                    <p>{selectedCase.proposals?.[0]?.legal_basis}</p>
                  </div>
                </div>

                {/* Column B: Human Mediator Override Editor */}
                <form onSubmit={handleSubmitOverride} className="p-4 rounded-2xl bg-peach-50/70 dark:bg-charcoal-800 border-2 border-orange-400 dark:border-orange-500 shadow-soft space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                      <Edit3 className="w-3 h-3" /> Mediator Supervised Override
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-200 text-maroon-900 dark:bg-charcoal-700 dark:text-orange-300">
                      Human Authority
                    </span>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Override Proposal Title</label>
                    <input
                      type="text"
                      required
                      value={overrideTitle}
                      onChange={(e) => setOverrideTitle(e.target.value)}
                      className="w-full p-2 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-900 text-xs font-medium outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">
                      Adjusted Consideration Amount ({selectedCase.case.currency})
                    </label>
                    <input
                      type="number"
                      required
                      value={overrideAmount}
                      onChange={(e) => setOverrideAmount(Number(e.target.value))}
                      className="w-full p-2 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-900 text-xs font-serif font-bold text-base outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Refined Terms & Timeline</label>
                    <textarea
                      rows={2}
                      required
                      value={overrideTerms}
                      onChange={(e) => setOverrideTerms(e.target.value)}
                      className="w-full p-2 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-orange-600 dark:text-orange-400">
                      * Mandatory Written Justification (Min 15 chars)
                    </label>
                    <textarea
                      rows={3}
                      required
                      minLength={15}
                      value={overrideJustification}
                      onChange={(e) => setOverrideJustification(e.target.value)}
                      placeholder={t.mediator.justificationPlaceholder}
                      className="w-full p-2 rounded-xl border border-peach-300 dark:border-charcoal-600 bg-white dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                    />
                    <span className="text-[10px] text-muted-foreground block text-right">
                      {overrideJustification.length} / 15 chars min
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || overrideJustification.length < 15}
                    className="w-full py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-bold text-xs shadow-soft transition"
                  >
                    {isSubmitting ? 'Committing to Ledger...' : t.mediator.submitOverride}
                  </button>
                </form>

              </div>

            </div>
          ) : (
            <div className="p-12 text-center text-muted-foreground text-xs rounded-3xl border border-peach-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850">
              <Scale className="w-10 h-10 text-peach-300 mx-auto mb-2" />
              <p className="font-semibold text-sm text-maroon-900 dark:text-cream-100">Select a flagged case from the left queue</p>
              <p className="mt-1">Review evidence, assess AI utility matrices, and issue an official supervisory determination.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
