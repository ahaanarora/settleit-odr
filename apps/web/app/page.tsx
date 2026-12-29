'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  ArrowRight,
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
  const { language } = useAuth();
  const isHi = language === 'hi';
  const [verifyCode, setVerifyCode] = useState('');

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    router.push(`/verify?code=${encodeURIComponent(verifyCode.trim())}`);
  };

  const faqs = isHi
    ? [
        {
          q: 'SettleIt किस प्रकार के विवादों का समाधान करता है?',
          a: 'SettleIt ₹5,00,000 तक के उपभोक्ता और वाणिज्यिक दावों का समाधान करता है, जिनमें ई-कॉमर्स रिफंड अस्वीकृति, सामान की गैर-डिलीवरी, खराब उत्पाद और लंबित MSME बिल शामिल हैं।'
        },
        {
          q: 'एआई मानव मध्यस्थ को प्रतिस्थापित किए बिना कैसे मदद करता है?',
          a: 'एआई केवल निर्णय-सहायता प्रदान करता है। यह तथ्यों को निकालता है, लागू भारतीय कानून दिखाता है, साक्ष्य स्कोर गिनता है और पारदर्शी नैश समझौता विकल्प सुझाता है—अंतिम निर्णय हमेशा पक्षों और मानव मध्यस्थ का होता है।'
        },
        {
          q: 'क्या SettleIt पर हुआ समझौता कानूनी रूप से बाध्यकारी है?',
          a: 'हाँ। दोनों पक्षों की सहमति पर मध्यस्थता अधिनियम 2023 (धारा 27) के तहत OTP हस्ताक्षरित समझौता बनता है जिसे सार्वजनिक रूप से सत्यापित किया जा सकता है।'
        },
        {
          q: 'क्रिप्टोग्राफिक ऑडिट बहीखाता छेड़छाड़ कैसे रोकता है?',
          a: 'प्रत्येक प्रक्रियात्मक चरण (फ़ाइलिंग, साक्ष्य, प्रस्ताव, हस्ताक्षर) SHA-256 हैश चेन में दर्ज होता है। बाद में किसी भी बदलाव पर हैश चेन तुरंत टूट जाती है।'
        }
      ]
    : [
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
            <span>
              {isHi
                ? 'मध्यस्थता अधिनियम 2023 · उपभोक्ता संरक्षण अधिनियम 2019 · BSA धारा 63'
                : 'MEDIATION ACT 2023 · CONSUMER PROTECTION ACT 2019 · BSA SEC 63'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.18]">
            {isHi
              ? 'SettleIt: भारतीय वैधानिक कानून पर आधारित पारदर्शी ऑनलाइन विवाद समाधान।'
              : 'SettleIt: Online dispute resolution grounded in Indian statutory law.'}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {isHi
              ? '₹5,00,000 तक के उपभोक्ता, ई-कॉमर्स और MSME वाणिज्यिक विवादों को निर्देशित फ़ाइलिंग या कोर्ट याचिका PDF अपलोड, इंडिया कोड सत्यापन, नैश सौदेबाज़ी प्रस्तावों और मानव-पर्यवेक्षित मध्यस्थता से सुलझाएं।'
              : 'Resolve consumer, e-commerce, and MSME commercial claims up to ₹5,00,000 through guided intake or full court petition upload, statutory India Code verification, Nash bargaining proposals, and human-supervised mediation.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/disputes/new"
              className="px-5 py-2.5 rounded-[6px] text-xs font-semibold bg-[#0E6B5C] hover:bg-[#0A5246] text-white transition-colors shadow-xs inline-flex items-center gap-2"
            >
              <span>{isHi ? 'विवाद दर्ज करें' : 'File a Dispute'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/disputes/ingest-docket"
              className="px-5 py-2.5 rounded-[6px] text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white transition-colors shadow-xs inline-flex items-center gap-2"
            >
              <FileUp className="w-3.5 h-3.5 text-teal-300" />
              <span>{isHi ? 'केस दस्तावेज़ अपलोड करें (.pdf / .txt)' : 'Upload Case Document (.pdf / .txt)'}</span>
            </Link>

            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-[6px] text-xs font-semibold bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <span>{isHi ? 'सक्रिय मामले देखें' : 'Browse Active Cases'}</span>
            </Link>
          </div>
        </div>

        {/* Right: Governing Indian Legal Framework Panel */}
        <div className="lg:col-span-5 bg-slate-50 dark:bg-[#12161C] border border-slate-200 dark:border-[#2B323B] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#2B323B] pb-2.5">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#0E6B5C]" />
              <span>{isHi ? 'प्रमुख भारतीय कानूनी स्तंभ' : 'Governing Legal Pillars'}</span>
            </span>
            <span className="text-[10px] font-mono text-[#0E6B5C] bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
              India Code
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 rounded bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {isHi ? 'उपभोक्ता संरक्षण अधिनियम, 2019 एवं ई-कॉमर्स नियम' : 'Consumer Protection Act, 2019 & E-Commerce Rules'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isHi
                  ? 'धारा 2(47), 35, 39, 84 और नियम 7: अनिवार्य रिफंड व उत्पाद दायित्व सुरक्षा।'
                  : 'Sections 2(47), 35, 39, 84 & Rule 7 mandatory refund & product liability protection.'}
              </p>
            </div>
            <div className="p-2.5 rounded bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {isHi ? 'मध्यस्थता अधिनियम, 2023 (धारा 27)' : 'The Mediation Act, 2023 (Section 27)'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isHi
                  ? 'दोनों पक्षों के OTP सत्यापन द्वारा हस्ताक्षरित बाध्यकारी समझौते।'
                  : 'Enforceable mediated settlement agreements signed via dual-party OTP verification.'}
              </p>
            </div>
            <div className="p-2.5 rounded bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B]">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {isHi ? 'भारतीय साक्ष्य अधिनियम धारा 63 व DPDPA 2023' : 'Bharatiya Sakshya Adhiniyam, Sec 63 & DPDPA 2023'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isHi
                  ? 'SHA-256 छेड़छाड़-रोधी साक्ष्य सील और सार्वजनिक गोपनीयता सुरक्षा।'
                  : 'SHA-256 tamper-evident exhibit sealing with initial-masked public verification.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PUBLIC CERTIFICATE & SETTLEMENT VERIFICATION */}
      <section className="p-6 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase text-teal-700 dark:text-teal-400">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {isHi ? 'सार्वजनिक प्रमाणपत्र एवं समझौता सत्यापन' : 'Public Certificate & Settlement Verification'}
            </span>
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {isHi
              ? 'SettleIt द्वारा जारी किसी भी समझौता प्रमाणपत्र को सत्यापित करें।'
              : 'Verify any issued SettleIt settlement certificate or consent award.'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {isHi
              ? 'प्रत्येक हस्ताक्षरित समझौते में SHA-256 ऑडिट सील और सत्यापन कोड होता है। प्रामाणिकता जांचने के लिए कोड या केस नंबर दर्ज करें।'
              : 'Every signed agreement carries an immutable SHA-256 audit seal and a verification code. Enter the verification code or case number to inspect authenticity.'}
          </p>
        </div>

        <div className="md:col-span-5 space-y-2">
          <form onSubmit={handleVerifySubmit} className="flex items-center gap-2">
            <input
              type="text"
              placeholder="e.g. SET-VERIFY-C7F03B5409 or SET-2026-1001"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              className="flex-1 px-3 py-2 rounded-[6px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-slate-100 outline-none focus:border-teal-700"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-[6px] bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-semibold shrink-0 transition-colors"
            >
              {isHi ? 'सत्यापित करें' : 'Verify'}
            </button>
          </form>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500">
            <span>{isHi ? 'नमूना:' : 'Demo sample:'}</span>
            <button
              type="button"
              onClick={() => router.push('/verify?code=SET-VERIFY-C7F03B5409')}
              className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-[#0E6B5C] dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-colors font-semibold"
            >
              {isHi ? 'सत्यापित नमूना आज़माएं: SET-VERIFY-C7F03B5409' : 'Try verified sample: SET-VERIFY-C7F03B5409'}
            </button>
          </div>
        </div>
      </section>

      {/* 3. FOUR-STEP HOW IT WORKS */}
      <section className="space-y-6">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
            {isHi ? 'समाधान प्रक्रिया' : 'Resolution Methodology'}
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            {isHi
              ? 'शिकायत से लेकर पुष्ट समाधान तक विवाद कैसे आगे बढ़ता है'
              : 'How a dispute progresses from complaint to confirmed performance'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              tag: isHi ? '01 / निर्देशित फ़ाइलिंग' : '01 / Guided Filing',
              title: isHi ? 'तथ्य और साक्ष्य' : 'Intake & Evidence',
              desc: isHi
                ? 'शिकायतकर्ता तिथि, राशि और समस्या दर्ज करता है तथा प्रमाण अपलोड करता है।'
                : 'Complainant completes dispute-specific questions (dates, amounts paid, contractual promise, what failed) and uploads proof.'
            },
            {
              tag: isHi ? '02 / सुरक्षित सूचना' : '02 / Secure Notice',
              title: isHi ? 'प्रतिवादी आमंत्रण' : 'Respondent Invitation',
              desc: isHi
                ? 'प्रतिवादी को 7-दिन की समय-सीमा के साथ सुरक्षित टोकन लिंक प्राप्त होता है।'
                : 'Respondent receives a secure token-based invitation with a 7-day response window to accept, propose terms, or dispute facts.'
            },
            {
              tag: isHi ? '03 / संरचित प्रस्ताव' : '03 / Structured Offers',
              title: isHi ? 'बातचीत सीढ़ी' : 'Negotiation Ladder',
              desc: isHi
                ? 'दोनों पक्ष नैश संदर्भ सीमा के आधार पर बाध्यकारी समाधान प्रस्ताव साझा करते हैं।'
                : 'Parties exchange settlement offers (refund, replacement, repair, credit note) guided by transparent statutory reference ranges.'
            },
            {
              tag: isHi ? '04 / बाध्यकारी समझौता' : '04 / Binding Settlement',
              title: isHi ? 'समझौता और दायित्व' : 'Agreement & Obligations',
              desc: isHi
                ? 'सहमति पर OTP हस्ताक्षरित समझौता PDF तैयार होता है और भुगतान ट्रैक किया जाता है।'
                : 'Consensus terms generate an enforceable settlement agreement signed via OTP e-signature with tracked closure.'
            }
          ].map((item) => (
            <div key={item.tag} className="p-4 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
              <div className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{item.tag}</div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. WHO IT IS FOR */}
      <section className="space-y-6">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
            {isHi ? 'प्रमुख उपयोगकर्ता' : 'Applicable Stakeholders'}
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            {isHi ? 'उपभोक्ताओं, व्यवसायों और मध्यस्थों के लिए निर्मित' : 'Designed for commercial participants and individual consumers'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <UserCheck className="w-4 h-4 text-teal-700" />
              <span>{isHi ? 'उपभोक्ता एवं खरीदार' : 'Consumers & Buyers'}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isHi
                ? 'अटके रिफंड, नकली सामान या खराब सेवाओं के लिए बिना महंगे वकील और कोर्ट चक्कर के त्वरित समाधान।'
                : 'Fast, free recourse for delayed refunds, counterfeit goods, or deficient services without retaining legal counsel or travelling to consumer commissions.'}
            </p>
          </div>

          <div className="p-5 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Building2 className="w-4 h-4 text-teal-700" />
              <span>{isHi ? 'MSME और ई-कॉमर्स विक्रेता' : 'MSMEs & E-Commerce Merchants'}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isHi
                ? 'वारंटी और B2B चालान विवादों को व्यवस्थित रूप से सुलझाकर व्यवसाय की साख और नकदी सुरक्षित रखें।'
                : 'Resolve customer warranty disputes and B2B invoice milestones systematically while protecting business reputation and eliminating court expenses.'}
            </p>
          </div>

          <div className="p-5 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <Gavel className="w-4 h-4 text-teal-700" />
              <span>{isHi ? 'मध्यस्थ एवं केस प्रबंधक' : 'Mediators & Case Managers'}</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isHi
                ? 'कालानुक्रमिक साक्ष्य सूचकांक के साथ केस की समीक्षा करें और सत्यापित समझौते दर्ज करें।'
                : 'Manage dispute workloads, review structured case files with chronological exhibit indexes, schedule virtual sessions, and record verified accords.'}
            </p>
          </div>
        </div>
      </section>

      {/* 5. PLAIN FAQ */}
      <section className="space-y-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
            {isHi ? 'अक्सर पूछे जाने वाले प्रश्न' : 'Frequently Asked Questions'}
          </span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            {isHi ? 'संचालन और कानूनी ढांचे का विवरण' : 'Operational and legal framework details'}
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {faqs.map((faq, idx) => (
            <div key={idx} className="py-4 space-y-1">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{faq.q}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-4xl">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
