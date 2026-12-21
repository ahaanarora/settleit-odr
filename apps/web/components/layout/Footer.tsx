'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, ShieldCheck, Cpu, BookOpen, Building2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export default function Footer() {
  const { t } = useAuth();

  return (
    <footer className="border-t border-peach-200 dark:border-charcoal-800 bg-cream-100/60 dark:bg-charcoal-950 transition-colors mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Col 1: Platform Info */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center text-white">
                <Scale className="w-4 h-4 text-cream-100" />
              </div>
              <span className="font-serif text-xl font-bold text-maroon-900 dark:text-cream-100">
                SettleIt
              </span>
              <span className="text-xs px-2 py-0.5 rounded bg-peach-200 text-maroon-900 dark:bg-charcoal-800 dark:text-orange-400 font-semibold border border-peach-300 dark:border-charcoal-700">
                ODR Platform
              </span>
            </div>
            
            <p className="text-xs text-muted-foreground leading-relaxed max-w-md">
              A university interdisciplinary Online Dispute Resolution platform bridging 
              <span className="font-semibold text-maroon-900 dark:text-cream-200"> Computer Science</span>, 
              <span className="font-semibold text-maroon-900 dark:text-cream-200"> Law</span>, and 
              <span className="font-semibold text-maroon-900 dark:text-cream-200"> Business</span>. Designed to provide transparent, explainable, and human-supervised resolution for commercial and consumer conflicts.
            </p>

            <div className="pt-2 text-[11px] text-muted-foreground/90 border-t border-peach-200 dark:border-charcoal-800 max-w-md">
              <span className="font-bold">Faculty Mentor:</span> Dr. Arushi Malik &nbsp;·&nbsp; 
              <span className="font-bold">Research Team:</span> Shorya Gupta (CS), Ahaan Arora (AI/ML), Ujjwal Sejwal (UX) | AIML 5A
            </div>
          </div>

          {/* Col 2: Interdisciplinary Pillars */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-maroon-900 dark:text-cream-100 mb-3">
              Interdisciplinary Pillars
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-orange-500" />
                <span>Computer Science (Offline NLP & Ledger)</span>
              </li>
              <li className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-orange-500" />
                <span>Law (Consumer Rights & Restitution)</span>
              </li>
              <li className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-orange-500" />
                <span>Business (B2B Accord & Satisfaction)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-orange-500" />
                <span>Cryptographic SHA-256 Audit Trail</span>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal & Ethics Disclaimer */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-maroon-900 dark:text-cream-100 mb-3">
              Ethics & Legal Disclaimer
            </h4>
            <div className="p-3 rounded-xl bg-peach-100/70 dark:bg-charcoal-900 border border-peach-200 dark:border-charcoal-800 text-[11px] text-maroon-900/80 dark:text-cream-200/80 leading-relaxed">
              <p className="font-semibold text-orange-600 dark:text-orange-400 mb-1 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Decision Support Only
              </p>
              AI recommendations are decision-support scaffolds. They do not constitute formal legal advice. Human mediators and participating parties retain full autonomous authority.
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-6 border-t border-peach-200 dark:border-charcoal-800 flex flex-col sm:flex-row items-center justify-between text-[11px] text-muted-foreground gap-4">
          <p>© 2026 SettleIt ODR Research Platform. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/analytics" className="hover:text-orange-500 transition">Simulation Metrics</Link>
            <Link href="/settings" className="hover:text-orange-500 transition">GDPR / DPDPA Consent</Link>
            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-semibold text-[10px]">
              Offline AI Operational
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
