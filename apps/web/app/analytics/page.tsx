'use client';

import React, { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { translateCategory, translateTier } from '@/lib/bilingual';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Scale,
  Download,
  CheckCircle2,
  AlertCircle,
  FileText,
  Filter,
  Layers,
  ArrowRight,
  ShieldCheck,
  Check
} from 'lucide-react';

export default function AnalyticsPage() {
  const { user, language } = useAuth();
  const isHi = language === 'hi';
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [pilotFilter, setPilotFilter] = useState<'all' | 'pilot' | 'demo'>('all');

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const isPilotParam = pilotFilter === 'pilot' ? true : pilotFilter === 'demo' ? false : undefined;
      const res = await api.getAnalyticsSummary(isPilotParam);
      setData(res);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [pilotFilter]);

  const handleExportCsv = () => {
    if (!data) return;
    const csvContent =
`SettleIt Real Analytics Report (${pilotFilter.toUpperCase()} Mode)
Generated: ${new Date().toISOString()}

Metric,Value,Unit
Total Disputes Recorded,${data.total_disputes},cases
Resolved Disputes,${data.resolved_disputes},cases
Active Proceedings,${data.active_disputes},cases
No Response Cases,${data.no_response_disputes},cases
Resolution Rate,${data.resolution_rate_percent},%
Median Resolution Time,${data.median_resolution_days},days
Average Resolution Time,${data.average_resolution_days},days
Total Claimed Value,₹${data.total_claim_value},INR
Total Settled Value,₹${data.total_settled_value},INR
Offer Acceptance Rate,${data.offer_acceptance_rate_percent},%
Total Structured Offers,${data.total_offers_recorded},offers
Accepted Offers,${data.accepted_offers_count},offers
Classroom Pilot Count,${data.pilot_count},cases
Demo Sandbox Count,${data.demo_count},cases
`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `settleit_analytics_${pilotFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6 font-sans">
      {/* Top Header & Pilot Filter Controls */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] px-2.5 py-0.5 rounded font-semibold uppercase bg-teal-50 text-[#0E6B5C] border border-teal-200">
              {isHi ? 'लाइव डेटाबेस टेलीमेट्री' : 'Live Database Telemetry'}
            </span>
            <span className="text-xs font-mono text-slate-400">
              {isHi ? 'शून्य काल्पनिक आँकड़े • वास्तविक SQLite रिकॉर्ड' : 'Zero synthetic statistics • Real SQLite records'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            {isHi ? 'प्लेटफ़ॉर्म प्रदर्शन एवं समाधान विश्लेषण' : 'Platform Performance & Resolution Analytics'}
          </h1>
          <p className="text-xs text-slate-500">
            {isHi
              ? 'विवाद श्रेणियों, समाधान गति और संरचित प्रस्ताव सहमति के वास्तविक मापे गए परिणाम।'
              : 'Real measured results across dispute categories, resolution speed, and structured offer consensus.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Pilot vs Demo Toggle */}
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-mono">
            <button
              type="button"
              onClick={() => setPilotFilter('all')}
              className={`px-2.5 py-1 rounded transition-colors ${
                pilotFilter === 'all'
                  ? 'bg-white font-bold text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {isHi ? 'सभी रिकॉर्ड' : 'All Records'}
            </button>
            <button
              type="button"
              onClick={() => setPilotFilter('pilot')}
              className={`px-2.5 py-1 rounded transition-colors ${
                pilotFilter === 'pilot'
                  ? 'bg-white font-bold text-[#0E6B5C] shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {isHi ? 'क्लासरूम पायलट' : 'Classroom Pilot'}
            </button>
            <button
              type="button"
              onClick={() => setPilotFilter('demo')}
              className={`px-2.5 py-1 rounded transition-colors ${
                pilotFilter === 'demo'
                  ? 'bg-white font-bold text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {isHi ? 'डेमो प्रकरण' : 'Demo Fixtures'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white rounded text-xs font-medium shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isHi ? 'CSV निर्यात करें' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {loading || !data ? (
        <div className="min-h-[40vh] flex flex-col items-center justify-center gap-2 text-slate-500 font-mono text-xs">
          <div className="w-5 h-5 border-2 border-[#0E6B5C] border-t-transparent rounded-full animate-spin" />
          <span>Aggregating real database metrics...</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. TOP METRIC TILES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">{isHi ? 'कुल विवाद' : 'Total Disputes'}</span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono text-slate-900">{data.total_disputes}</span>
                <span className="text-[11px] font-mono text-slate-500">
                  {data.active_disputes} {isHi ? 'सक्रिय' : 'active'}
                </span>
              </div>
              <p className="text-[10px] font-mono text-slate-400 pt-1">
                {data.pilot_count} {isHi ? 'पायलट' : 'pilot'} • {data.demo_count} {isHi ? 'डेमो' : 'demo'}
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">{isHi ? 'समाधान दर' : 'Resolution Rate'}</span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono text-green-700">
                  {data.resolution_rate_percent}%
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {data.resolved_disputes} {isHi ? 'निस्तारित' : 'resolved'}
                </span>
              </div>
              <p className="text-[10px] font-mono text-slate-400 pt-1">
                {isHi ? 'समझौता या आपसी सहमति से हल' : 'Settled or mutually agreed'}
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">{isHi ? 'माध्यिका समाधान समय' : 'Median Resolution Time'}</span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono text-[#0E6B5C]">
                  {data.median_resolution_days} {isHi ? 'दिन' : 'Days'}
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {isHi ? 'औसत:' : 'Avg:'} {data.average_resolution_days}d
                </span>
              </div>
              <p className="text-[10px] font-mono text-slate-400 pt-1">
                {isHi ? 'दायर करने से हस्ताक्षरित समझौते तक' : 'Filing to signed settlement'}
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase block">{isHi ? 'प्रस्ताव स्वीकृति दर' : 'Offer Acceptance Rate'}</span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono text-slate-900">
                  {data.offer_acceptance_rate_percent}%
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {data.accepted_offers_count}/{data.total_offers_recorded}
                </span>
              </div>
              <p className="text-[10px] font-mono text-slate-400 pt-1">
                {isHi ? 'वार्ता सीढ़ी सहमति दक्षता' : 'Ladder consensus efficiency'}
              </p>
            </div>
          </div>

          {/* 2. FINANCIAL DISPUTE CONSIDERATION CARD */}
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              {isHi ? 'वित्तीय विवाद मूल्यांकन एवं समाधान राशि' : 'Financial Dispute Valuation & Resolution Quantum'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
              <div className="p-3 bg-slate-50 rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase block">{isHi ? 'कुल दावा राशि' : 'Total Claimed Value'}</span>
                <strong className="text-base text-slate-900">
                  ₹{data.total_claim_value?.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="p-3 bg-slate-50 rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 uppercase block">{isHi ? 'औसत दावा राशि' : 'Average Claim Value'}</span>
                <strong className="text-base text-slate-900">
                  ₹{data.average_claim_value?.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="p-3 bg-teal-50/60 rounded border border-teal-200">
                <span className="text-[10px] text-teal-800 uppercase block font-semibold">{isHi ? 'कुल समझौता राशि' : 'Total Settled Quantum'}</span>
                <strong className="text-base text-[#0E6B5C]">
                  ₹{data.total_settled_value?.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="p-3 bg-teal-50/60 rounded border border-teal-200">
                <span className="text-[10px] text-teal-800 uppercase block font-semibold">{isHi ? 'औसत समझौता मूल्य' : 'Average Settlement Value'}</span>
                <strong className="text-base text-[#0E6B5C]">
                  ₹{data.average_settled_value?.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>
          </div>

          {/* 3. CATEGORY & TIER BREAKDOWN TABLES */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                {isHi ? 'विधिक श्रेणी के अनुसार विवाद वितरण' : 'Dispute Distribution by Legal Category'}
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {Object.entries(data.category_distribution || {}).map(([cat, count]: [string, any]) => {
                  const pct = data.total_disputes > 0 ? Math.round((count / data.total_disputes) * 100) : 0;
                  return (
                    <div key={cat} className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-slate-800 capitalize font-sans">
                        {translateCategory(cat, language)}
                      </span>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="text-slate-400">{pct}%</span>
                        <span className="font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                          {count} {isHi ? 'प्रकरण' : (count === 1 ? 'case' : 'cases')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Resolution Tier Distribution */}
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                {isHi ? 'समाधान चरण प्रगति (Tiers)' : 'Resolution Stage Progression (Tiers)'}
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {Object.entries(data.tier_distribution || {}).map(([tier, count]: [string, any]) => {
                  const pct = data.total_disputes > 0 ? Math.round((count / data.total_disputes) * 100) : 0;
                  return (
                    <div key={tier} className="py-2.5 flex items-center justify-between">
                      <span className="font-medium text-slate-800 capitalize font-sans">
                        {translateTier(tier, language)} {isHi ? 'चरण' : 'Stage'}
                      </span>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="text-slate-400">{pct}%</span>
                        <span className="font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                          {count} {isHi ? 'प्रकरण' : (count === 1 ? 'case' : 'cases')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
