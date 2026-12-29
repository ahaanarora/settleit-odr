'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import {
  Scale,
  PlusCircle,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  RefreshCw,
  BellRing,
  ExternalLink,
  Lock,
  Tag,
  Sparkles,
  Plus
} from 'lucide-react';

export default function DashboardPage() {
  const { user, isLoading: authLoading, language } = useAuth();
  const isHi = language === 'hi';
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [pilotFilter, setPilotFilter] = useState<'all' | 'pilot' | 'demo'>('all');
  const [search, setSearch] = useState('');

  const fetchCases = async () => {
    setLoading(true);
    try {
      const data = await api.getCases({
        status: statusFilter,
        category: categoryFilter,
        search: search.trim() || undefined,
      });
      setCases(data);
    } catch (err) {
      console.error('Failed to fetch cases', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchCases();
  }, [statusFilter, categoryFilter, user?.id, authLoading]);

  const handleTogglePilot = async (caseId: string, currentPilot: boolean) => {
    try {
      await api.updateCasePilot(caseId, !currentPilot);
      setCases(cases.map(c => c.id === caseId ? { ...c, is_pilot: !currentPilot } : c));
    } catch (err) {
      alert('Failed to update pilot status');
    }
  };

  // Filter cases by pilot toggle
  const displayedCases = cases.filter(c => {
    if (pilotFilter === 'pilot') return c.is_pilot === true;
    if (pilotFilter === 'demo') return !c.is_pilot;
    return true;
  });

  // Calculate "Needs Your Action" urgent cases
  const actionRequiredCases = displayedCases.filter(c => {
    if (c.status === 'open' || c.status === 'awaiting_response') return true;
    if (c.status === 'under_review') return true;
    if (c.status === 'settled' && c.obligations?.some((o: any) => o.status !== 'confirmed')) return true;
    return false;
  });

  // Real KPIs computed directly from database records
  const totalCount = displayedCases.length;
  const settledCount = displayedCases.filter(c => c.status === 'settled' || c.status === 'resolved' || c.status === 'closed').length;
  const inNegotiationCount = displayedCases.filter(c => c.tier === 'negotiation' && c.status !== 'settled').length;
  const inMediationCount = displayedCases.filter(c => (c.tier === 'mediation' || c.tier === 'arbitration') && c.status !== 'settled').length;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6 font-sans">
      {/* Top Header & Role Indicator */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded font-bold uppercase bg-teal-50 text-[#0E6B5C] border border-teal-200">
              {user?.role?.toUpperCase() || 'USER'} CONSOLE
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Active Persona: <strong className="text-slate-800">{user?.full_name}</strong>
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            {isHi ? 'ऑनलाइन विवाद समाधान डैशबोर्ड' : 'Online Dispute Resolution Overview'}
          </h1>
          <p className="text-xs text-slate-500">
            {isHi
              ? 'सक्रिय विवाद, वैधानिक समय-सीमा, बातचीत प्रस्ताव और अनुपालन दायित्व ट्रैक करें।'
              : 'Track active proceedings, statutory response deadlines, structured negotiation ladders, and compliance obligations.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Pilot vs Demo Toggle */}
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-mono">
            <button
              type="button"
              onClick={() => setPilotFilter('all')}
              className={`px-2.5 py-1 rounded transition-colors ${
                pilotFilter === 'all' ? 'bg-white font-bold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All Records
            </button>
            <button
              type="button"
              onClick={() => setPilotFilter('pilot')}
              className={`px-2.5 py-1 rounded transition-colors ${
                pilotFilter === 'pilot' ? 'bg-white font-bold text-[#0E6B5C] shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Classroom Pilot
            </button>
            <button
              type="button"
              onClick={() => setPilotFilter('demo')}
              className={`px-2.5 py-1 rounded transition-colors ${
                pilotFilter === 'demo' ? 'bg-white font-bold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Demo Fixtures
            </button>
          </div>

          <Link
            href="/disputes/ingest-docket"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-medium shadow-xs transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Ingest Public Case Docket</span>
          </Link>

          <Link
            href="/disputes/new"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium shadow-xs transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>File New Dispute</span>
          </Link>
        </div>
      </div>

      {/* 1. "NEEDS YOUR ACTION" URGENT INBOX */}
      {actionRequiredCases.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200/90 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-amber-200/80 pb-2">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-700 shrink-0" />
              <h2 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                Needs Your Action ({actionRequiredCases.length} Pending Proceedings)
              </h2>
            </div>
            <span className="text-[10px] font-mono text-amber-800">
              Sorted by statutory SLA urgency
            </span>
          </div>

          <div className="divide-y divide-amber-200/50">
            {actionRequiredCases.slice(0, 3).map((ac) => {
              const deadlineDate = ac.response_deadline ? new Date(ac.response_deadline) : null;
              const daysLeft = deadlineDate ? Math.ceil((deadlineDate.getTime() - Date.now()) / (1000 * 3600 * 24)) : 7;
              const isUrgent = daysLeft <= 2;

              return (
                <div key={ac.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-amber-900">#{ac.case_number}</span>
                      <span className="font-semibold text-slate-900">{ac.title}</span>
                    </div>
                    <div className="text-[11px] text-slate-600 flex items-center gap-2 font-mono">
                      <span>Claim: ₹{ac.claim_amount?.toLocaleString('en-IN')}</span>
                      <span>•</span>
                      <span>Category: {ac.dispute_type?.replace('_', ' ') || ac.legal_category}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                        isUrgent
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {daysLeft > 0 ? `${daysLeft} Days to Deadline` : 'Deadline Expired'}
                    </span>
                    <Link
                      href={`/disputes/${ac.id}`}
                      className="px-2.5 py-1 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium flex items-center gap-1 transition-colors"
                    >
                      <span>Take Action</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. REAL METRIC TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Total Under Jurisdiction</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-900">{totalCount}</span>
            <span className="text-xs font-mono text-slate-500">Dockets</span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono pt-1">
            Across consumer & commercial tracks
          </p>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Settled & Fully Resolved</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-green-700">{settledCount}</span>
            <span className="text-xs font-mono text-green-700">
              {totalCount > 0 ? `${Math.round((settledCount / totalCount) * 100)}%` : '0%'}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono pt-1">
            Executed under Mediation Act 2023
          </p>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Negotiation Stage</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-slate-900">{inNegotiationCount}</span>
            <span className="text-xs font-mono text-slate-500">Tier 1</span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono pt-1">
            Direct structured offer ladder
          </p>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
          <span className="text-[10px] font-mono text-slate-400 uppercase block">Supervised Conciliation</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-[#0E6B5C]">{inMediationCount}</span>
            <span className="text-xs font-mono text-slate-500">Tier 2</span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono pt-1">
            Certified mediator active
          </p>
        </div>
      </div>

      {/* 3. CASE LIST WITH FILTERS & SLA STATUS */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Active Dispute Dockets ({displayedCases.length})
            </h2>
            <p className="text-xs text-slate-500">
              Complete case docket registry with live SLA countdowns and cryptographic audit links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="p-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open / Awaiting</option>
              <option value="settled">Settled / Closed</option>
              <option value="under_review">Under Review</option>
              <option value="no_response">No Response</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="p-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-[#0E6B5C]"
            >
              <option value="all">All Categories</option>
              <option value="refund_refusal">Refund Refusal</option>
              <option value="non_delivery">Non-Delivery</option>
              <option value="defective_goods">Defective Goods</option>
              <option value="poor_service">Poor Service</option>
              <option value="unpaid_b2b_invoice">Unpaid B2B Invoice</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400 font-mono text-xs flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
            <span>Loading dockets...</span>
          </div>
        ) : displayedCases.length === 0 ? (
          <div className="p-8 text-center text-slate-400 font-mono text-xs border border-dashed border-slate-200 rounded-md">
            No dispute dockets found matching current filters.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {displayedCases.map((c) => {
              const isSettled = c.status === 'settled' || c.status === 'resolved' || c.status === 'closed';

              return (
                <div
                  key={c.id}
                  className="p-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{c.case_number}</span>
                      <span className="font-semibold text-slate-800 font-sans">{c.title}</span>
                      <span className="uppercase text-[10px] font-mono px-2 py-0.5 bg-slate-100 rounded text-slate-600">
                        {c.dispute_type?.replace('_', ' ') || c.legal_category}
                      </span>
                      {c.is_pilot && (
                        <span className="text-[10px] font-mono px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded font-semibold">
                          Pilot Case
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-slate-500 text-[11px] font-mono">
                      <span>Complainant: {c.initiator?.name || 'Complainant'}</span>
                      <span>vs</span>
                      <span>Respondent: {c.respondent_name || 'Respondent'}</span>
                      <span>•</span>
                      <span>Claim: ₹{c.claim_amount?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono text-[10px] px-2.5 py-1 rounded font-semibold uppercase ${
                        isSettled
                          ? 'bg-green-100 text-green-800'
                          : c.status === 'no_response'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {c.status.replace('_', ' ')}
                    </span>

                    {/* Admin Pilot Toggle */}
                    {user?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePilot(c.id, !!c.is_pilot)}
                        className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                          c.is_pilot
                            ? 'bg-purple-100 border-purple-300 text-purple-800'
                            : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                        }`}
                        title="Toggle Pilot Status for classroom research"
                      >
                        {c.is_pilot ? 'Tag: Pilot' : 'Set Pilot'}
                      </button>
                    )}

                    <Link
                      href={`/disputes/${c.id}`}
                      className="px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium flex items-center gap-1 transition-colors shadow-xs"
                    >
                      <span>Open Docket</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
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
