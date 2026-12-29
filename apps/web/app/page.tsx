'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ArrowRight, 
  FileText, 
  ShieldCheck, 
  Scale, 
  Gavel, 
  FileUp,
  UserCheck,
  Building2,
  BookOpen
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const [verifyCode, setVerifyCode] = useState('');

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    router.push(`/verify?code=${encodeURIComponent(verifyCode.trim())}`);
  };

  const faqs = [
    {
      q: 'What types of disputes does SettleIt handle?',
      a: 'SettleIt resolves small-to-medium consumer and commercial claims up to ₹5,00,000, including e-commerce refund refusals, non-delivery of merchandise, defective products under warranty, service deficiency, and unpaid B2B milestone invoices.'
    },
    {
      q: 'How does AI assist without replacing human mediators?',
      a: 'The AI provides decision support only. It extracts relevant facts from claim narratives, compiles agreed versus disputed facts, checks evidence sufficiency, and suggests transparent reference settlement ranges. Every proposal can be edited, rejected, or overridden by the parties and the assigned human mediator.'
    },
    {
      q: 'Is a settlement agreement reached on SettleIt legally binding?',
      a: 'Yes. When both parties accept identical terms, the system drafts a formal Settlement Agreement under the Mediation Act 2023 and the Consumer Protection Act 2019. Once executed via two-party OTP electronic verification, it forms an enforceable contract with trackable obligations.'
    },
    {
      q: 'What happens if the respondent does not respond to the invitation?',
      a: 'Respondents receive a secure invitation link with a 7-day response window. If no response is recorded after scheduled reminders, the case status transitions to "No response" with a recorded notice in the cryptographic audit ledger, and the complainant is provided a referral bundle for formal arbitration or consumer forum filing.'
    },
    {
      q: 'How does the cryptographic audit ledger prevent tampering?',
      a: 'Every procedural action (case filing, evidence upload, offer counter, mediator note, settlement signature) is recorded as a sequential block with a SHA-256 payload hash and a pointer to the previous block hash. Any post-hoc database alteration breaks the hash chain and is immediately flagged.'
    }
  ];

  return (
    <div className="space-y-12 py-4">
      
      {/* 1. CLEAN LAW-FOCUSED HERO & STATUTORY FRAMEWORK */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B] rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[4px] bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[11px] font-mono text-[#0E6B5C] dark:text-teal-300 font-semibold">
            <Scale className="w-3.5 h-3.5" />
            <span>MEDIATION ACT 2023 · CONSUMER PROTECTION ACT 2019 · BSA SEC 63</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.18]">
            SettleIt: Online dispute resolution grounded in Indian statutory law.
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Resolve consumer, e-commerce, and MSME commercial claims up to ₹5,00,000 through guided intake or full court petition upload, statutory India Code verification, Nash bargaining proposals, and human-supervised mediation.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/disputes/new"
              className="px-5 py-2.5 rounded-[6px] text-xs font-semibold bg-[#0E6B5C] hover:bg-[#0A5246] text-white transition-colors shadow-xs inline-flex items-center gap-2"
            >
              <span>File a Dispute</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/disputes/ingest-docket"
              className="px-5 py-2.5 rounded-[6px] text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors shadow-xs inline-flex items-center gap-2"
            >
              <FileUp className="w-3.5 h-3.5 text-teal-300" />
              <span>Upload Case Document (.pdf / .txt)</span>
            </Link>

            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-[6px] text-xs font-semibold bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <span>Browse Active Cases</span>
            </Link>
          </div>
        </div>

        {/* Right: Governing Indian Legal Framework Panel */}
        <div className="lg:col-span-5 bg-slate-50 dark:bg-[#12161C] border border-slate-200 dark:border-[#2B323B] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2B323B] pb-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#0E6B5C]" />
              <span>Governing Legal Pillars</span>
            </span>
            <span className="text-[10px] font-mono text-[#0E6B5C] bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
              India Code
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Consumer Protection Act, 2019 &amp; E-Commerce Rules</div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Sections 2(47), 35, 39, 84 &amp; Rule 7 mandatory refund &amp; product liability protection.</p>
            </div>
            <div className="p-2.5 rounded bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">The Mediation Act, 2023 (Section 27)</div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Enforceable mediated settlement agreements signed via dual-party OTP verification.</p>
            </div>
            <div className="p-2.5 rounded bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Bharatiya Sakshya Adhiniyam, Sec 63 &amp; DPDPA 2023</div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">SHA-256 tamper-evident exhibit sealing with initial-masked public verification.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. REAL APPOINTMENT & VERIFICATION BOX */}
      <section className="p-6 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase text-teal-700 dark:text-teal-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Public Certificate & Settlement Verification</span>
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Verify any issued SettleIt settlement certificate or consent award.
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Every signed agreement carries an immutable SHA-256 audit seal and a verification code. Enter the verification code or case number to inspect authenticity.
          </p>
        </div>

        <form onSubmit={handleVerifySubmit} className="md:col-span-5 flex items-center gap-2">
          <input
            type="text"
            placeholder="e.g. SET-VERIFY-78214 or SET-2026-1002"
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value)}
            className="flex-1 px-3 py-2 rounded-[6px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-slate-100 outline-none focus:border-teal-700"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-[6px] bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-semibold shrink-0 transition-colors"
          >
            Verify
          </button>
        </form>
      </section>

      {/* 3. FOUR-STEP HOW IT WORKS (Structured, Linear, Serious) */}
      <section className="space-y-6">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
            Resolution Methodology
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            How a dispute progresses from complaint to confirmed performance
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
              01 / Guided Filing
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Intake & Evidence
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Complainant completes dispute-specific questions (dates, amounts paid, contractual promise, what failed) and uploads proof. No legal jargon required.
            </p>
          </div>

          <div className="p-4 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
              02 / Secure Notice
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Respondent Invitation
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Respondent receives a secure token-based invitation with a 7-day response window. Can accept, propose terms, dispute facts, or decline.
            </p>
          </div>

          <div className="p-4 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
              03 / Structured Offers
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Negotiation Ladder
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Parties exchange binding settlement offers (refund, replacement, repair, credit note) with expiry deadlines. A reference range indicates fair precedent.
            </p>
          </div>

          <div className="p-4 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">
              04 / Binding Settlement
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Agreement & Obligations
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Consensus terms generate an enforceable settlement PDF signed via OTP e-signature. Post-settlement payment or replacement obligations are tracked to close.
            </p>
          </div>
        </div>
      </section>

      {/* 4. WHO IT IS FOR */}
      <section className="space-y-6">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
            Applicable Stakeholders
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            Designed for commercial participants and individual consumers
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <UserCheck className="w-4 h-4 text-teal-700" />
              <span>Consumers & Buyers</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Fast, free recourse for delayed refunds, counterfeit goods, or deficient services without retaining legal counsel or travelling to consumer commissions.
            </p>
          </div>

          <div className="p-5 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Building2 className="w-4 h-4 text-teal-700" />
              <span>MSMEs & E-Commerce Merchants</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Resolve customer warranty disputes and B2B invoice milestones systematically while protecting business reputation and eliminating court expenses.
            </p>
          </div>

          <div className="p-5 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Gavel className="w-4 h-4 text-teal-700" />
              <span>Mediators & Case Managers</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Manage dispute workloads, review structured case files with chronological exhibit indexes, schedule virtual sessions, and record verified accords.
            </p>
          </div>
        </div>
      </section>

      {/* 5. PLAIN FAQ */}
      <section className="space-y-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
            Frequently Asked Questions
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            Operational and legal framework details
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {faqs.map((faq, idx) => (
            <div key={idx} className="py-4 space-y-1">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {faq.q}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}