'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  Scale,
  TrendingDown,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  ArrowRight,
  Info,
  ShieldCheck,
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface NegotiationLadderProps {
  caseId: string;
  claimAmount: number;
  currency?: string;
  onOfferAccepted?: () => void;
  onOffersUpdated?: () => void;
}

export default function NegotiationLadder({
  caseId,
  claimAmount,
  currency = 'INR',
  onOfferAccepted,
  onOffersUpdated,
}: NegotiationLadderProps) {
  const { user, language } = useAuth();
  const isHi = language === 'hi';
  const [offers, setOffers] = useState<any[]>([]);
  const [refRange, setRefRange] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // New / Counter Offer Form State
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [counterToId, setCounterToId] = useState<string | null>(null);
  const [offerType, setOfferType] = useState('partial_refund');
  const [offerAmount, setOfferAmount] = useState<number>(Math.round(claimAmount * 0.7));
  const [offerTerms, setOfferTerms] = useState('');
  const [expiryDays, setExpiryDays] = useState(3);
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [offerList, range] = await Promise.all([
        api.getOffers(caseId).catch(() => []),
        api.getReferenceRange(caseId).catch(() => null),
      ]);
      setOffers(offerList);
      const flattenedRange = range ? {
        min_amount: range.min_amount ?? range.reference_range?.min_amount ?? Math.round(claimAmount * 0.75),
        recommended_amount: range.recommended_amount ?? range.reference_range?.recommended_amount ?? Math.round(claimAmount * 0.85),
        max_amount: range.max_amount ?? range.reference_range?.max_amount ?? claimAmount,
        rationale: range.rationale || range.core_tenet || 'Parties are entitled to proportionate restitution based on substantiated performance shortfall.',
        statutory_basis: range.statutory_basis || range.principle_name || 'Consumer Protection Act 2019 · Statutory Restitution',
        evidence_weight: range.evidence_weight ?? range.evidence_factor_applied ?? 0.85
      } : {
        min_amount: Math.round(claimAmount * 0.75),
        recommended_amount: Math.round(claimAmount * 0.85),
        max_amount: claimAmount,
        rationale: 'Parties are entitled to proportionate restitution based on substantiated performance shortfall.',
        statutory_basis: 'Consumer Protection Act 2019 · Statutory Restitution',
        evidence_weight: 0.85
      };
      setRefRange(flattenedRange);
    } catch (err) {
      console.error('Failed to load negotiation ladder data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [caseId]);

  // Derive Ladder positions
  // Latest complainant offer vs latest respondent offer
  const complainantOffers = offers.filter((o) => o.created_by_role === 'complainant');
  const respondentOffers = offers.filter((o) => o.created_by_role === 'respondent');

  const latestComplainantAmount = complainantOffers.length > 0
    ? complainantOffers[complainantOffers.length - 1].amount
    : claimAmount;

  const latestRespondentAmount = respondentOffers.length > 0
    ? respondentOffers[respondentOffers.length - 1].amount
    : 0;

  const currentGap = Math.max(0, latestComplainantAmount - latestRespondentAmount);
  const convergencePct = claimAmount > 0
    ? Math.min(100, Math.max(0, Math.round(((claimAmount - currentGap) / claimAmount) * 100)))
    : 100;

  const handleAccept = async (offerId: string) => {
    if (!confirm('Are you sure you want to accept this offer? This will settle the dispute and draft a binding Settlement Agreement.')) {
      return;
    }
    setActionLoading(offerId);
    try {
      await api.acceptOffer(caseId, offerId);
      await loadData();
      if (onOfferAccepted) onOfferAccepted();
      if (onOffersUpdated) onOffersUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to accept offer');
    } finally {
      setActionLoading(null);
    }
  };

  const handleWithdraw = async (offerId: string) => {
    if (!confirm('Are you sure you want to withdraw this pending offer?')) return;
    setActionLoading(offerId);
    try {
      await api.withdrawOffer(caseId, offerId);
      await loadData();
      if (onOffersUpdated) onOffersUpdated();
    } catch (err: any) {
      alert(err.message || 'Failed to withdraw offer');
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenCounter = (offer: any) => {
    setCounterToId(offer.id);
    setOfferType(offer.offer_type);
    // suggest halfway point or slight adjustment
    const suggested = Math.round((offer.amount + claimAmount) / 2);
    setOfferAmount(suggested);
    setOfferTerms(`Counter-offer in response to offer #${offer.id.slice(0, 8)}. Terms: `);
    setShowOfferForm(true);
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!offerAmount || offerAmount <= 0) {
      setFormError('Please enter a valid amount greater than ₹0');
      return;
    }
    if (!offerTerms.trim()) {
      setFormError('Please specify the terms and obligations for this offer');
      return;
    }

    setSubmittingOffer(true);
    try {
      await api.createOffer(caseId, {
        offer_type: offerType,
        amount: Number(offerAmount),
        terms: offerTerms.trim(),
        expires_in_days: Number(expiryDays),
        currency,
      });
      setShowOfferForm(false);
      setOfferTerms('');
      setCounterToId(null);
      await loadData();
      if (onOffersUpdated) onOffersUpdated();
    } catch (err: any) {
      setFormError(err.message || 'Failed to create offer');
    } finally {
      setSubmittingOffer(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-mono text-xs flex items-center justify-center gap-2">
        <div className="w-4 h-4 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
        <span>{isHi ? 'समझौता सीढ़ी लोड हो रही है...' : 'Loading negotiation ladder...'}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. TOP STATS & GAP VISUALIZATION */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#0E6B5C]" />
              {isHi ? 'संरचित समझौता वार्ता सीढ़ी (Negotiation Ladder)' : 'Structured Negotiation Ladder'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isHi
                ? 'विवाद अंतर को कम करने के लिए संरचित शर्तें और आपसी प्रति-प्रस्ताव।'
                : 'Structured terms and mutual counter-proposals narrowing the dispute gap.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setCounterToId(null);
              setOfferTerms('');
              setOfferAmount(Math.round(claimAmount * 0.7));
              setShowOfferForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded-md shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isHi ? 'नया प्रस्ताव भेजें' : 'Make Structured Offer'}</span>
          </button>
        </div>

        {/* Position Gap Meter */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] uppercase font-mono text-slate-500 block">
                {isHi ? 'शिकायतकर्ता की माँग' : 'Complainant Demand'}
              </span>
              <span className="text-sm font-bold font-mono text-slate-900">
                ₹{latestComplainantAmount.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="text-center">
              <span className="text-[10px] uppercase font-mono text-amber-700 block font-semibold">
                {isHi ? 'वर्तमान अंतर' : 'Current Gap'}
              </span>
              <span className="text-sm font-bold font-mono text-amber-800">
                ₹{currentGap.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">
                {isHi ? 'प्रतिवादी का प्रस्ताव' : 'Respondent Stand'}
              </span>
              <span className="text-sm font-bold font-mono text-slate-900">
                ₹{latestRespondentAmount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Progress bar showing convergence */}
          <div className="space-y-1">
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div
                className="bg-[#0E6B5C] h-full transition-all duration-500 rounded-full"
                style={{ width: `${convergencePct}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>Separation: {100 - convergencePct}%</span>
              <span className="font-semibold text-[#0E6B5C]">Convergence: {convergencePct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. AI REFERENCE RANGE CARD (DECISION SUPPORT ONLY) */}
      {refRange && (
        <div className="bg-teal-50/60 border border-teal-200/80 p-5 rounded-lg space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0E6B5C] shrink-0" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                {isHi ? 'वैधानिक संदर्भ सीमा (Nash Reference)' : 'Statutory Reference Range'}
              </h3>
            </div>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-mono rounded font-semibold border border-amber-200">
              {isHi ? 'निर्णय सहायता, विधिक सलाह नहीं' : 'Decision support, not legal advice'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="bg-white p-3 rounded border border-teal-200/60">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">
                {isHi ? 'न्यूनतम उचित मानक' : 'Min Fair Benchmark'}
              </span>
              <span className="text-base font-bold font-mono text-slate-800">
                ₹{refRange.min_amount?.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="bg-white p-3 rounded border border-[#0E6B5C]/30 shadow-xs">
              <span className="text-[10px] font-mono text-[#0E6B5C] uppercase block font-semibold">
                {isHi ? 'अनुशंसित माध्यिका (Nash)' : 'Recommended Median'}
              </span>
              <span className="text-lg font-bold font-mono text-[#0E6B5C]">
                ₹{refRange.recommended_amount?.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="bg-white p-3 rounded border border-teal-200/60">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">
                {isHi ? 'अधिकतम वैधानिक सीमा' : 'Max Statutory Cap'}
              </span>
              <span className="text-base font-bold font-mono text-slate-800">
                ₹{refRange.max_amount?.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="text-xs text-slate-700 space-y-1 pt-1 font-sans">
            <p className="leading-relaxed">
              <strong className="text-slate-900">Statutory Rationale:</strong> {refRange.rationale}
            </p>
            <p className="text-[11px] font-mono text-slate-500">
              <strong>Governing Basis:</strong> {refRange.statutory_basis} (Evidence weight: {(refRange.evidence_weight * 100).toFixed(0)}%)
            </p>
          </div>
        </div>
      )}

      {/* 3. MODAL / FORM TO CREATE OR COUNTER AN OFFER */}
      {showOfferForm && (
        <div className="bg-white p-5 rounded-lg border-2 border-[#0E6B5C]/40 shadow-md space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-900">
              {counterToId ? `Submit Counter-Offer (Response to #${counterToId.slice(0, 8)})` : 'Propose Structured Settlement Offer'}
            </h3>
            <button
              type="button"
              onClick={() => setShowOfferForm(false)}
              className="text-slate-400 hover:text-slate-600 text-xs font-mono"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitOffer} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Offer Remedy Type</label>
                <select
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                >
                  <option value="full_refund">Full Refund (100%)</option>
                  <option value="partial_refund">Partial Refund (Negotiated)</option>
                  <option value="replacement">Free Replacement with Warranty</option>
                  <option value="repair">Free Repair & Defect Rectification</option>
                  <option value="credit_note">Store Credit / Future Voucher</option>
                  <option value="payment_plan">Instalment Payment Plan</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Settlement Amount (₹)</label>
                <input
                  type="number"
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(Number(e.target.value))}
                  placeholder="e.g. 25000"
                  className="w-full p-2 border border-slate-200 rounded text-xs font-mono focus:ring-1 focus:ring-[#0E6B5C]"
                  min="0"
                  max="1000000"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Offer Validity (Days)</label>
                <select
                  value={expiryDays}
                  onChange={(e) => setExpiryDays(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
                >
                  <option value={1}>1 Day (Express)</option>
                  <option value={3}>3 Days (Standard)</option>
                  <option value={5}>5 Days</option>
                  <option value={7}>7 Days (Full Window)</option>
                  <option value={14}>14 Days</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Settlement Terms & Actionable Obligations
              </label>
              <textarea
                value={offerTerms}
                onChange={(e) => setOfferTerms(e.target.value)}
                placeholder="Specify execution details (e.g., 'Respondent to transfer ₹25,000 via NEFT within 5 business days upon receipt of returned goods in original packaging. Complainant agrees to close all claims upon credit confirmation.')"
                rows={3}
                className="w-full p-2 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowOfferForm(false)}
                className="px-3 py-1.5 border border-slate-200 text-slate-700 rounded hover:bg-slate-50 font-medium"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={submittingOffer}
                className="px-4 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded font-medium shadow-sm flex items-center gap-1.5"
              >
                {submittingOffer ? 'Submitting to Ladder...' : 'Record Binding Offer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4. CHRONOLOGICAL OFFERS LIST */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
          {isHi ? `प्रस्ताव इतिहास (${offers.length} प्रविष्टियाँ)` : `Offer History (${offers.length} entries)`}
        </h3>

        {offers.length === 0 ? (
          <div className="p-8 text-center text-slate-400 font-mono text-xs border border-dashed border-slate-200 rounded-md">
            No structured offers have been recorded yet. Click "Make Structured Offer" to initiate negotiations.
          </div>
        ) : (
          <div className="space-y-3">
            {offers.map((offer) => {
              const isPending = offer.status === 'pending';
              const isAccepted = offer.status === 'accepted';
              const isCountered = offer.status === 'countered';
              const isWithdrawn = offer.status === 'withdrawn';
              const isExpired = offer.status === 'expired';

              return (
                <div
                  key={offer.id}
                  className={`p-4 rounded-lg border text-xs transition-colors space-y-3 ${
                    isAccepted
                      ? 'border-green-300 bg-green-50/40'
                      : isPending
                      ? 'border-slate-300 bg-white hover:border-slate-400 shadow-xs'
                      : 'border-slate-200 bg-slate-50/60 opacity-80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                          offer.created_by_role === 'complainant'
                            ? 'bg-blue-100 text-blue-800'
                            : offer.created_by_role === 'respondent'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {offer.created_by_role}
                      </span>
                      <span className="font-bold text-slate-900 font-sans">
                        {offer.offer_type.replace('_', ' ').toUpperCase()}
                      </span>
                      <span className="text-slate-400 font-mono text-[10px]">
                        #{offer.id.slice(0, 8)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        ₹{offer.amount?.toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`font-mono text-[10px] px-2 py-0.5 rounded font-semibold uppercase ${
                          isAccepted
                            ? 'bg-green-100 text-green-800'
                            : isPending
                            ? 'bg-amber-100 text-amber-900'
                            : isCountered
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {offer.status}
                      </span>
                    </div>
                  </div>

                  <p className="text-slate-700 leading-relaxed font-sans">{offer.terms}</p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] font-mono text-slate-500">
                    <div className="flex items-center gap-3">
                      <span>Created: {new Date(offer.created_at).toLocaleDateString('en-IN')}</span>
                      {offer.expires_at && (
                        <span className="flex items-center gap-1 text-slate-600">
                          <Clock className="w-3 h-3 text-slate-400" />
                          Expires: {new Date(offer.expires_at).toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>

                    {/* Offer Actions */}
                    {isPending && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAccept(offer.id)}
                          disabled={actionLoading === offer.id}
                          className="px-2.5 py-1 bg-green-700 hover:bg-green-800 text-white rounded font-medium shadow-xs transition-colors flex items-center gap-1 text-[11px]"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{actionLoading === offer.id ? 'Accepting...' : 'Accept Offer'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenCounter(offer)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-medium transition-colors flex items-center gap-1 text-[11px]"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Counter</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleWithdraw(offer.id)}
                          disabled={actionLoading === offer.id}
                          className="px-2 py-1 text-slate-400 hover:text-red-600 transition-colors text-[11px]"
                        >
                          Withdraw
                        </button>
                      </div>
                    )}

                    {isAccepted && (
                      <span className="text-green-800 font-semibold flex items-center gap-1 font-sans">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                        Offer Accepted & Formed Agreement
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
