'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { setStoredToken } from '@/lib/api';
import {
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  DollarSign,
  ArrowRight,
  ExternalLink,
  Lock,
  XCircle,
  Upload,
  Layers,
  Scale,
  Send,
  Building2,
  Calendar
} from 'lucide-react';

export default function RespondentPortalPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  // OTP Verification Gate
  const [isVerified, setIsVerified] = useState(false);
  const [otp, setOtp] = useState('123456');
  const [verifying, setVerifying] = useState(false);

  // Active Response Action Tab: 'view' | 'accept' | 'offer' | 'dispute' | 'decline'
  const [actionTab, setActionTab] = useState<'view' | 'accept' | 'offer' | 'dispute' | 'decline'>('view');
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);

  // Form State for Actions
  const [counterType, setCounterType] = useState('partial_refund');
  const [counterAmount, setCounterAmount] = useState<number | ''>('');
  const [counterTerms, setCounterTerms] = useState('');
  const [defenseStatement, setDefenseStatement] = useState('');
  const [declineReason, setDeclineReason] = useState('');

  // 7-day countdown calculation
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; mins: number } | null>(null);

  useEffect(() => {
    if (!token) return;
    const fetchInvite = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getInviteDetails(token);
        setInvite(data);
        if (data.claim_amount) {
          setCounterAmount(Math.round(data.claim_amount * 0.75));
        }
        if (data.respondent_status && data.respondent_status !== 'pending_invite') {
          setIsVerified(true);
        }

        // Calculate countdown
        if (data.response_deadline) {
          const deadline = new Date(data.response_deadline).getTime();
          const now = Date.now();
          const diff = deadline - now;
          if (diff > 0) {
            setTimeLeft({
              days: Math.floor(diff / (1000 * 60 * 60 * 24)),
              hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
              mins: Math.floor((diff / 1000 / 60) % 60),
            });
          } else {
            setTimeLeft({ days: 0, hours: 0, mins: 0 });
          }
        }
      } catch (err: any) {
        setError(err.message || 'Unable to load invitation details');
      } finally {
        setLoading(false);
      }
    };
    fetchInvite();
  }, [token]);

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setError(null);
    try {
      const res = await api.verifyInviteOtp(token, otp);
      setStoredToken(res.access_token);
      setIsVerified(true);
    } catch (err: any) {
      setError(err.message || 'OTP verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmitResponse = async (action: 'accept_in_full' | 'make_offer' | 'dispute' | 'decline') => {
    setIsSubmittingAction(true);
    setError(null);
    try {
      const payload: any = { action };
      if (action === 'accept_in_full') {
        // Full acceptance
      } else if (action === 'make_offer') {
        payload.offer_type = counterType;
        payload.offer_amount = Number(counterAmount) || 0;
        payload.offer_terms = counterTerms || 'Proposed settlement terms submitted by respondent.';
      } else if (action === 'dispute') {
        payload.what_happened_respondent = defenseStatement || 'Respondent counter-statement submitted.';
      } else if (action === 'decline') {
        payload.decline_reason = declineReason || 'Declined to participate in online resolution.';
      }

      const res = await api.submitRespondentAction(token, payload);
      setSubmissionSuccess(action);
    } catch (err: any) {
      setError(err.message || 'Failed to submit response');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center font-mono text-xs text-slate-500">
        Authenticating secure token and retrieving case dossier...
      </div>
    );
  }

  if (error && !invite) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-4">
        <XCircle className="w-10 h-10 text-red-500 mx-auto" />
        <h1 className="text-lg font-bold text-slate-900">Invalid or Expired Invitation</h1>
        <p className="text-xs text-slate-600">{error}</p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-medium rounded-md"
        >
          Return to Platform Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Statutory Header */}
      <div className="bg-slate-900 text-white p-5 rounded-lg border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 uppercase tracking-wider mb-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Official Legal Notice • Mediation Act 2023</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Dispute Response Portal: Case #{invite?.case_number}
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Respondent Party: <span className="font-semibold text-white">{invite?.respondent_name}</span>
          </p>
        </div>

        {/* 7-Day Countdown Timer */}
        {timeLeft && (
          <div className="bg-slate-800/90 border border-slate-700 px-4 py-2.5 rounded-md text-right shrink-0 font-mono">
            <span className="text-[10px] text-amber-400 block uppercase tracking-wider flex items-center justify-end gap-1">
              <Clock className="w-3 h-3 text-amber-400" /> Response Deadline
            </span>
            <span className="text-base font-bold text-white">
              {timeLeft.days}d {timeLeft.hours}h {timeLeft.mins}m
            </span>
            <span className="text-[10px] text-slate-400 block">7-day window</span>
          </div>
        )}
      </div>

      {/* OTP AUTHENTICATION GATE (If not verified) */}
      {!isVerified ? (
        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm max-w-lg mx-auto space-y-5">
          <div className="text-center space-y-1">
            <div className="w-10 h-10 bg-teal-50 text-[#0E6B5C] rounded-full flex items-center justify-center mx-auto mb-2 border border-teal-200">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Verify Identity to Inspect Dossier</h2>
            <p className="text-xs text-slate-500">
              Enter the single-use OTP sent to <span className="font-mono text-slate-800">{invite?.respondent_email}</span>.
            </p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1 font-mono">
                One-Time Access Code (OTP)
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit code e.g. 123456"
                className="w-full text-center tracking-widest text-lg font-mono px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0E6B5C]"
              />
              <p className="text-[11px] text-slate-400 mt-1.5 text-center">
                In local university dev mode, the mock code is <span className="font-mono font-bold text-slate-700">123456</span> or viewable in{' '}
                <Link href="/dev/outbox" target="_blank" className="text-[#0E6B5C] underline font-medium">
                  /dev/outbox
                </Link>.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded border border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="w-full py-2.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-bold uppercase tracking-wider rounded-md shadow-sm transition-colors"
            >
              {verifying ? 'Verifying...' : 'Access Dispute Docket'}
            </button>
          </form>
        </div>
      ) : submissionSuccess ? (
        /* CONFIRMATION OF SUBMISSION */
        <div className="bg-white p-8 rounded-lg border border-slate-200 shadow-sm space-y-6 text-center">
          <div className="w-12 h-12 bg-green-50 text-green-700 rounded-full flex items-center justify-center mx-auto border border-green-200">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Response Recorded in Case #{invite?.case_number}
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto">
              Your response has been sealed into the SHA-256 audit ledger. Both parties and the case manager have been notified.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono max-w-sm mx-auto text-left space-y-1">
            <div><span className="text-slate-400">Action:</span> <span className="font-bold text-slate-900 uppercase">{submissionSuccess}</span></div>
            <div><span className="text-slate-400">Timestamp:</span> <span className="text-slate-700">{new Date().toISOString()}</span></div>
            <div><span className="text-slate-400">Audit Status:</span> <span className="text-green-700 font-bold">VERIFIED</span></div>
          </div>

          <div className="pt-2">
            <Link
              href={`/disputes/${invite?.case_id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0E6B5C] text-white text-xs font-medium rounded-md hover:bg-[#0A5246]"
            >
              Proceed to Joint Case Room <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        /* VERIFIED DOSSIER & ACTIONS VIEW */
        <div className="space-y-6">
          {/* Dispute Summary Card */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                  Category: {invite?.dispute_type?.replace('_', ' ').toUpperCase()}
                </span>
                <h2 className="text-base font-bold text-slate-900">{invite?.title}</h2>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block font-mono">Claim Amount</span>
                <span className="text-lg font-bold font-mono text-slate-900">
                  ₹{invite?.claim_amount?.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded border border-slate-100 space-y-1">
                <span className="font-semibold text-slate-700 block">Complainant&apos;s Account</span>
                <p className="text-slate-800 leading-relaxed">{invite?.what_happened}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded border border-slate-100 space-y-1">
                <span className="font-semibold text-slate-700 block">Relief Sought by Complainant</span>
                <p className="text-slate-800 leading-relaxed">{invite?.desired_outcome}</p>
                {invite?.what_was_promised && (
                  <p className="text-slate-500 text-[11px] pt-1">
                    <span className="font-medium text-slate-600">Promised:</span> {invite.what_was_promised}
                  </p>
                )}
              </div>
            </div>

            {/* Exhibits Table */}
            {invite?.exhibits && invite.exhibits.length > 0 && (
              <div className="pt-2">
                <span className="text-xs font-semibold text-slate-700 block mb-2">
                  Numbered Complainant Exhibits ({invite.exhibits.length})
                </span>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md text-xs font-mono">
                  {invite.exhibits.map((ex: any) => (
                    <div key={ex.id} className="p-2.5 flex items-center justify-between bg-white">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0E6B5C] bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 text-[11px]">
                          {ex.exhibit_number}
                        </span>
                        <span className="text-slate-800 font-medium">{ex.file_name}</span>
                        <span className="text-slate-400 text-[10px]">({(ex.file_size / 1024).toFixed(0)} KB)</span>
                      </div>
                      <span className="text-[10px] text-slate-400 truncate max-w-xs">
                        SHA-256: {ex.sha256_hash?.slice(0, 20)}...
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Action Selector */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Select Your Formal Response</h3>
              <p className="text-xs text-slate-500">
                You may accept the claim in full satisfaction, make a structured counter-offer, submit defense statements & evidence, or decline.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActionTab('accept')}
                className={`p-3 rounded-md border text-center transition-all ${
                  actionTab === 'accept'
                    ? 'border-green-600 bg-green-50 text-green-900 ring-1 ring-green-600'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 mx-auto mb-1 text-green-600" />
                <span>Accept in Full</span>
              </button>

              <button
                type="button"
                onClick={() => setActionTab('offer')}
                className={`p-3 rounded-md border text-center transition-all ${
                  actionTab === 'offer'
                    ? 'border-[#0E6B5C] bg-teal-50 text-teal-900 ring-1 ring-[#0E6B5C]'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <DollarSign className="w-4 h-4 mx-auto mb-1 text-[#0E6B5C]" />
                <span>Make Counter-Offer</span>
              </button>

              <button
                type="button"
                onClick={() => setActionTab('dispute')}
                className={`p-3 rounded-md border text-center transition-all ${
                  actionTab === 'dispute'
                    ? 'border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-600'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <Scale className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                <span>Dispute & Evidence</span>
              </button>

              <button
                type="button"
                onClick={() => setActionTab('decline')}
                className={`p-3 rounded-md border text-center transition-all ${
                  actionTab === 'decline'
                    ? 'border-red-600 bg-red-50 text-red-900 ring-1 ring-red-600'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <XCircle className="w-4 h-4 mx-auto mb-1 text-red-600" />
                <span>Decline to Mediate</span>
              </button>
            </div>

            {/* ACTION FORMS */}
            {actionTab === 'accept' && (
              <div className="p-4 bg-green-50/60 border border-green-200 rounded-md space-y-3 text-xs">
                <span className="font-bold text-green-900 block">Accept Claim in Full Satisfaction</span>
                <p className="text-green-800">
                  By accepting in full, you agree to remit <span className="font-mono font-bold">₹{invite?.claim_amount?.toLocaleString('en-IN')}</span> to the complainant in full and final settlement. A legally binding settlement agreement will be immediately drafted for digital signing.
                </p>
                <button
                  type="button"
                  disabled={isSubmittingAction}
                  onClick={() => handleSubmitResponse('accept_in_full')}
                  className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white font-medium rounded-md shadow-sm transition-colors"
                >
                  {isSubmittingAction ? 'Recording...' : `Confirm Full Acceptance of ₹${invite?.claim_amount?.toLocaleString('en-IN')}`}
                </button>
              </div>
            )}

            {actionTab === 'offer' && (
              <div className="p-4 bg-teal-50/50 border border-teal-200 rounded-md space-y-4 text-xs">
                <span className="font-bold text-slate-900 block">Structure a Reasonable Counter-Offer</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Offer Remedy Type
                    </label>
                    <select
                      value={counterType}
                      onChange={(e) => setCounterType(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                    >
                      <option value="partial_refund">Partial Monetary Refund</option>
                      <option value="replacement">Direct Replacement Unit</option>
                      <option value="repair">Free Manufacturer Repair</option>
                      <option value="credit_note">Store Credit / Platform Voucher</option>
                      <option value="payment_plan">Instalment Payment Plan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Offer Amount (₹)
                    </label>
                    <input
                      type="number"
                      value={counterAmount}
                      onChange={(e) => setCounterAmount(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-md font-mono focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Specific Settlement Terms & Conditions
                  </label>
                  <textarea
                    rows={3}
                    value={counterTerms}
                    onChange={(e) => setCounterTerms(e.target.value)}
                    placeholder="e.g. Refund of ₹18,000 processed within 3 business days upon claimant returning the unboxed unit with courier pickup arranged at merchant cost."
                    className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#0E6B5C]"
                  />
                </div>

                <button
                  type="button"
                  disabled={isSubmittingAction || !counterAmount}
                  onClick={() => handleSubmitResponse('make_offer')}
                  className="px-4 py-2 bg-[#0E6B5C] hover:bg-[#0A5246] text-white font-medium rounded-md shadow-sm transition-colors"
                >
                  {isSubmittingAction ? 'Submitting...' : 'Transmit Structured Counter-Offer'}
                </button>
              </div>
            )}

            {actionTab === 'dispute' && (
              <div className="p-4 bg-amber-50/50 border border-amber-200 rounded-md space-y-4 text-xs">
                <span className="font-bold text-slate-900 block">Submit Defense Statement & Counter-Facts</span>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Respondent Narrative of Events
                  </label>
                  <textarea
                    rows={4}
                    value={defenseStatement}
                    onChange={(e) => setDefenseStatement(e.target.value)}
                    placeholder="Provide your business/merchant account of the transaction, warranty compliance checks, courier delivery run sheets, or customer communication logs."
                    className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-amber-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  This statement will be compiled into the Agreed vs. Disputed Facts case table for mediator review.
                </p>
                <button
                  type="button"
                  disabled={isSubmittingAction || !defenseStatement.trim()}
                  onClick={() => handleSubmitResponse('dispute')}
                  className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white font-medium rounded-md shadow-sm transition-colors"
                >
                  {isSubmittingAction ? 'Recording...' : 'Record Defense Statement'}
                </button>
              </div>
            )}

            {actionTab === 'decline' && (
              <div className="p-4 bg-red-50/60 border border-red-200 rounded-md space-y-4 text-xs">
                <span className="font-bold text-red-900 block">Decline Participation in Online Resolution</span>
                <p className="text-red-800">
                  Declining will close the amicable negotiation phase. A formal non-participation notice will be recorded, and the complainant will be provided an arbitration referral case bundle for consumer court or tribunal submission.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Formal Reason for Declining *
                  </label>
                  <textarea
                    rows={2}
                    value={declineReason}
                    onChange={(e) => setDeclineReason(e.target.value)}
                    placeholder="State reason (e.g. Transaction already settled via chargeback, jurisdiction dispute, or outside warranty terms)."
                    className="w-full px-3 py-2 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-red-600"
                  />
                </div>
                <button
                  type="button"
                  disabled={isSubmittingAction || !declineReason.trim()}
                  onClick={() => handleSubmitResponse('decline')}
                  className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white font-medium rounded-md shadow-sm transition-colors"
                >
                  {isSubmittingAction ? 'Recording...' : 'Confirm Non-Participation Notice'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
