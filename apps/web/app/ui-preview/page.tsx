'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Scale,
  ShieldCheck,
  Sparkles,
  FileCheck2,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Zap,
  Lock,
  ScanLine,
} from 'lucide-react';

export default function NetraStylePreviewPage() {
  const [themeMode, setThemeMode] = useState<'netra' | 'current'>('netra');

  const isNetra = themeMode === 'netra';

  return (
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isNetra ? 'text-[#0F1F17]' : 'bg-slate-50 text-slate-900'
      }`}
      style={
        isNetra
          ? {
              backgroundColor: '#F6F9F7',
              backgroundImage:
                'radial-gradient(ellipse 90% 50% at 50% -5%, #DFECE4 0%, transparent 70%), radial-gradient(ellipse 70% 50% at 90% 15%, #E9F1EC 0%, transparent 60%), radial-gradient(ellipse 80% 60% at 10% 40%, #E3EDE7 0%, transparent 60%)',
            }
          : undefined
      }
    >
      {/* Top Evaluation Banner */}
      <div
        className={`py-2 px-4 text-center text-[11px] font-mono tracking-wider flex flex-wrap items-center justify-center gap-3 ${
          isNetra ? 'bg-[#193B2C] text-[#E8EFEA]' : 'bg-slate-900 text-slate-200'
        }`}
      >
        <span className="font-bold text-white">UI STYLE PREVIEW SANDBOX</span>
        <span className="opacity-80">•</span>
        <span>Your main SettleIt UI is untouched — preview this Netra AI-inspired look below before deciding</span>
      </div>

      {/* Floating Glass Navbar (Netra AI Style) */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b transition-all ${
          isNetra ? 'bg-[#F6F9F7]/90 border-[#D3E0D8]/80' : 'bg-white border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm ${
                isNetra ? 'bg-[#193B2C] text-emerald-300' : 'bg-[#0E6B5C] text-white'
              }`}
            >
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight">
                SETTLE<span className={isNetra ? 'text-[#23533E]' : 'text-[#0E6B5C]'}>IT</span>
              </span>
              <span className="ml-2 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/80 border border-[#D3E0D8] text-[#3E5247]">
                {isNetra ? 'Netra-Inspired Edition' : 'Current Theme'}
              </span>
            </div>
          </div>

          {/* Interactive Style Toggle */}
          <div className="flex items-center gap-2 bg-white/90 p-1 rounded-full border border-[#D3E0D8] shadow-xs">
            <button
              type="button"
              onClick={() => setThemeMode('netra')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                isNetra
                  ? 'bg-[#193B2C] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Netra AI Look (Proposed)
            </button>
            <button
              type="button"
              onClick={() => setThemeMode('current')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                !isNetra
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-[#3E5247] hover:text-[#0F1F17]'
              }`}
            >
              Current SettleIt Look
            </button>
          </div>

          <Link
            href="/disputes/ingest-docket"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23533E] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Live Analyzer</span>
          </Link>
        </div>
      </header>

      {/* Main Showcase */}
      <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-5">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono font-semibold border ${
                isNetra
                  ? 'bg-white/90 border-[#D3E0D8] text-[#23533E]'
                  : 'bg-teal-50 border-teal-200 text-[#0E6B5C]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>EXPLAINABLE ODR + FORENSIC EVIDENCE LEDGER</span>
            </div>

            <h1
              className={`text-4xl sm:text-5xl leading-[1.06] ${
                isNetra ? 'font-serif font-normal tracking-tight text-[#0F1F17]' : 'font-bold text-slate-900'
              }`}
            >
              Resolve consumer disputes with{' '}
              <span className={isNetra ? 'italic text-[#23533E]' : 'text-[#0E6B5C]'}>
                verifiable justice
              </span>
              .
            </h1>

            <p className={`text-sm leading-relaxed max-w-xl ${isNetra ? 'text-[#3E5247]' : 'text-slate-600'}`}>
              Netra AI&apos;s visual style combines a frosted sage-mint backdrop, editorial serif headings paired
              with crisp sans UI cards, pill-shaped navigation controls, and a live 3D forensic dossier card
              with real-time scan feedback.
            </p>

            {/* Key Visual Highlights */}
            <div className="grid grid-cols-3 gap-3 pt-1">
              {[
                { label: 'AI Triage', val: '1.5 ms', icon: Zap },
                { label: 'Evidence Score', val: '90% Sec 65B', icon: ShieldCheck },
                { label: 'Audit Chain', val: 'SHA-256', icon: Lock },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.label}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isNetra
                        ? 'bg-white/85 backdrop-blur-sm border-[#D3E0D8] shadow-xs'
                        : 'bg-white border-slate-200 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono uppercase text-[#6E8478]">{m.label}</span>
                      <Icon className="w-3.5 h-3.5 text-[#23533E]" />
                    </div>
                    <div className="text-sm font-bold">{m.val}</div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/disputes/ingest-docket"
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-bold text-white shadow-sm transition-all ${
                  isNetra ? 'bg-[#193B2C] hover:bg-[#23533E]' : 'bg-[#0E6B5C] hover:bg-[#0A5246]'
                }`}
              >
                <span>Open Upgraded File Analyzer</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard"
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-bold border transition-all ${
                  isNetra
                    ? 'bg-white border-[#D3E0D8] text-[#193B2C] hover:bg-[#EDF3F0]'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span>Keep Current Dashboard</span>
              </Link>
            </div>
          </div>

          {/* Right 3D Tilted Forensic Dispute Dossier Card (Signature Netra AI Element) */}
          <div className="lg:col-span-6" style={{ perspective: isNetra ? '1400px' : undefined }}>
            <div className="relative">
              <div
                className={`relative rounded-3xl p-6 border overflow-hidden transition-all duration-500 ${
                  isNetra
                    ? 'bg-white/95 border-[#D3E0D8] shadow-[-20px_30px_60px_-15px_rgba(20,45,32,0.22)] hover:translate-y-[-4px]'
                    : 'bg-white border-slate-200 shadow-sm rounded-xl'
                }`}
                style={
                  isNetra
                    ? {
                        transform: 'rotateY(-6deg) rotateX(4deg)',
                      }
                    : undefined
                }
              >
                {/* Animated Laser Scanline in Netra Mode */}
                {isNetra && (
                  <div
                    className="pointer-events-none absolute left-0 right-0 h-0.5 z-20 animate-pulse"
                    style={{
                      top: '38%',
                      background: 'linear-gradient(90deg, transparent, #22C55E, #10B981, transparent)',
                      boxShadow: '0 0 14px 2px rgba(34, 197, 94, 0.75)',
                    }}
                  />
                )}

                <div className="flex items-start justify-between gap-4 border-b border-[#E3EDE7] pb-4 mb-4">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-[#23533E] font-bold">
                      DCDRC EAST DELHI • CC/74/2024
                    </div>
                    <h2 className={`text-lg mt-1 leading-snug ${isNetra ? 'font-serif text-xl' : 'font-bold'}`}>
                      Harjas Singh Sodhi vs. Amazon Retail India
                    </h2>
                    <p className="text-xs text-[#6E8478] mt-0.5">
                      Wrong / Obsolete Laptop Delivered • Defective Goods
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-mono uppercase text-[#6E8478] block">Claim</span>
                    <span className="text-xl font-black text-[#193B2C] font-mono">₹61,990</span>
                  </div>
                </div>

                {/* Live Scan Pipeline Pills */}
                <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                  <div className="p-3 rounded-2xl bg-[#F3F7F5] border border-[#D3E0D8]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#6E8478]">
                      <span>AI EVIDENCE SCORE</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-black text-[#193B2C] mt-1">90.0%</div>
                    <div className="text-[10px] text-[#3E5247]">Exhibits C-1, C-2, C-3, R-1 hashed</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#F3F7F5] border border-[#D3E0D8]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#6E8478]">
                      <span>NASH COMPROMISE</span>
                      <ScanLine className="w-3.5 h-3.5 text-[#23533E]" />
                    </div>
                    <div className="text-2xl font-black text-[#23533E] mt-1">₹61,990</div>
                    <div className="text-[10px] text-[#3E5247]">Fairness 94.0/100 • Sec 2(47) CPA</div>
                  </div>
                </div>

                {/* Grounded Legal + Cryptographic Footer */}
                <div className="p-3 rounded-2xl bg-[#193B2C] text-[#E8EFEA] flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-emerald-300" />
                    <span>SHA-256 BLOCK #04 VERIFIED</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[10px]">
                    INDIA CODE GROUNDED
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
