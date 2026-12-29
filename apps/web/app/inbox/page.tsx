'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  Inbox,
  ArrowRight,
  Clock,
  Gavel,
  FileCheck2,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export default function NeedsActionInboxPage() {
  const { user, language } = useAuth();
  const isHi = language === 'hi';
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getCases()
      .then((data) => {
        if (!active) return;
        const actionable = (Array.isArray(data) ? data : []).filter(
          (c) => !['settled', 'closed', 'withdrawn'].includes((c.status || '').toLowerCase())
        );
        setCases(actionable);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load pending action items.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, user?.role]);

  const getActionPrompt = (c: any) => {
    const tier = (c.current_tier || c.tier || 'negotiation').toLowerCase();
    const role = user?.role || 'consumer';
    if (tier === 'mediation' || role === 'mediator') {
      return 'Mediator review / settlement guidance pending';
    }
    if (role === 'business') {
      return 'Respondent counter-offer or evidence response needed';
    }
    if (role === 'admin') {
      return 'Registrar oversight & audit verification';
    }
    return 'Review AI settlement ladder or upload supporting exhibits';
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-[#2B323B] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-300">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isHi ? 'लंबित कार्रवाई कतार' : 'Needs Action Queue'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isHi
                ? `समीक्षा, प्रस्ताव या मध्यस्थता के लिए लंबित मामले (${user?.role || 'consumer'})।`
                : `Open disputes requiring your review, offer response, or mediation step (${user?.role || 'consumer'}).`}
            </p>
          </div>
        </div>
        <Link
          href="/dashboard"
          className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
        >
          {isHi ? 'सभी मामले देखें →' : 'View All Disputes →'}
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500 text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading action queue...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : cases.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B] text-center space-y-2">
          <FileCheck2 className="w-8 h-8 text-teal-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            All caught up!
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No pending disputes require immediate action for your current role.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {cases.map((c) => {
            const tier = (c.current_tier || c.tier || 'negotiation').toUpperCase();
            return (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B] hover:border-teal-500/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {c.case_number || c.id.slice(0, 8)}
                    </span>
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                      {tier}
                    </span>
                    <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                      &#8377;{Number(c.claim_amount || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {c.title || 'Untitled Dispute'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    {tier === 'MEDIATION' ? (
                      <Gavel className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    )}
                    <span>{getActionPrompt(c)}</span>
                  </p>
                </div>

                <Link
                  href={`/disputes/${c.id}`}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors"
                >
                  <span>Open Case</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
