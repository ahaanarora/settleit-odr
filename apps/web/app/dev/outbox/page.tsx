'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import {
  Mail,
  MessageSquare,
  Clock,
  ArrowRight,
  RefreshCw,
  Trash2,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
  KeyRound,
  Calendar,
  AlertTriangle,
  Search
} from 'lucide-react';

interface OutboxItem {
  id: string;
  case_id: string | null;
  recipient: string;
  channel: string;
  subject: string;
  body: string;
  metadata_json: {
    invite_token?: string;
    invite_url?: string;
    mock_otp?: string;
    deadline?: string;
    claim_amount?: number;
    action?: string;
    offer_id?: string;
    next_step?: string;
  };
  created_at: string;
}

export default function DevOutboxPage() {
  const { language } = useAuth();
  const isHi = language === 'hi';
  const [messages, setMessages] = useState<OutboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fetchOutbox = async () => {
    setLoading(true);
    try {
      const data = await api.getOutboxMessages();
      setMessages(data);
    } catch (err: any) {
      console.error('Failed to load dev outbox messages', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOutbox();
  }, []);

  const handleClear = async () => {
    if (!confirm('Clear all messages in the developer outbox?')) return;
    try {
      await api.clearOutbox();
      setMessages([]);
      setStatusNotice('Outbox messages cleared.');
      setTimeout(() => setStatusNotice(null), 3000);
    } catch (err) {
      alert('Failed to clear outbox');
    }
  };

  const handleTriggerDeadlineCheck = async (caseId: string) => {
    try {
      const res = await api.checkCaseDeadline(caseId);
      if (res.expired) {
        setStatusNotice(`Deadline check triggered: Case ${caseId} transitioned to 'no_response' due to deadline lapse.`);
      } else {
        setStatusNotice(`Deadline check triggered: Case ${caseId} remains active (deadline has not lapsed).`);
      }
      fetchOutbox();
      setTimeout(() => setStatusNotice(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Deadline check failed');
    }
  };

  const filtered = messages.filter((m) => {
    const matchesChannel = channelFilter === 'all' || m.channel === channelFilter;
    const matchesSearch =
      !search ||
      m.recipient.toLowerCase().includes(search.toLowerCase()) ||
      m.subject.toLowerCase().includes(search.toLowerCase()) ||
      m.body.toLowerCase().includes(search.toLowerCase());
    return matchesChannel && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 uppercase tracking-wider mb-1">
            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-semibold border border-amber-200">
              DEV / SIMULATOR
            </span>
            <span>•</span>
            <span>{isHi ? 'बाह्य संचार आउटबॉक्स' : 'External Communications Outbox'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isHi ? 'सूचना आउटबॉक्स एवं नोटिस ऑडिट' : 'Notification Outbox & Notice Audit'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isHi
              ? 'सभी विधिक नोटिस, SMS प्रेषण, प्रतिवादी पोर्टल टोकन और OTP की वास्तविक समय में जाँच करें।'
              : 'Inspect all simulated legal notices, SMS dispatches, expiring respondent tokens, and mock OTPs in real-time.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchOutbox}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-md transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-red-200 hover:bg-red-50 text-red-700 text-xs font-medium rounded-md transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Outbox
          </button>
        </div>
      </div>

      {statusNotice && (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-md text-xs text-teal-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#0E6B5C] shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-lg border border-slate-200 text-xs">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search recipient, subject, or message body..."
            className="px-2 py-1.5 border border-slate-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-[#0E6B5C] w-full sm:w-64"
          />
        </div>

        <div className="flex items-center gap-1 w-full sm:w-auto justify-end font-mono">
          <button
            onClick={() => setChannelFilter('all')}
            className={`px-3 py-1 rounded text-xs transition-colors ${
              channelFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            ALL ({messages.length})
          </button>
          <button
            onClick={() => setChannelFilter('email')}
            className={`px-3 py-1 rounded text-xs transition-colors ${
              channelFilter === 'email'
                ? 'bg-[#0E6B5C] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            EMAIL ({messages.filter((m) => m.channel === 'email').length})
          </button>
          <button
            onClick={() => setChannelFilter('sms')}
            className={`px-3 py-1 rounded text-xs transition-colors ${
              channelFilter === 'sms'
                ? 'bg-purple-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            SMS ({messages.filter((m) => m.channel === 'sms').length})
          </button>
        </div>
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 font-mono">
          Loading notification logs...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-lg border border-slate-200 space-y-3">
          <Mail className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-700">No Dispatches in Outbox</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            File a new dispute complaint or trigger an offer action to see real-time email and SMS dispatches appear here.
          </p>
          <Link
            href="/disputes/new"
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#0E6B5C] text-white text-xs font-medium rounded-md hover:bg-[#0A5246]"
          >
            File a New Dispute
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((msg) => (
            <div
              key={msg.id}
              className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden hover:border-slate-300 transition-colors"
            >
              {/* Card Header */}
              <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-bold text-[10px] px-2 py-0.5 rounded border uppercase ${
                      msg.channel === 'email'
                        ? 'bg-teal-50 text-[#0E6B5C] border-teal-200'
                        : 'bg-purple-50 text-purple-700 border-purple-200'
                    }`}
                  >
                    {msg.channel === 'email' ? (
                      <Mail className="w-3 h-3" />
                    ) : (
                      <MessageSquare className="w-3 h-3" />
                    )}
                    {msg.channel}
                  </span>
                  <span className="font-semibold text-slate-800 font-mono">{msg.recipient}</span>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
                  {msg.case_id && (
                    <span className="bg-white px-2 py-0.5 border border-slate-200 rounded text-slate-700">
                      Case Ref: {msg.case_id}
                    </span>
                  )}
                  <span>{new Date(msg.created_at).toLocaleString('en-IN', { timeZone: 'UTC' })} UTC</span>
                </div>
              </div>

              {/* Subject & Body */}
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5 font-mono">
                    Subject Line
                  </span>
                  <p className="font-semibold text-slate-900 text-sm">{msg.subject}</p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1 font-mono">
                    Message Body (Dispatched Text)
                  </span>
                  <pre className="p-3 bg-slate-50 border border-slate-200 rounded font-sans text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {msg.body}
                  </pre>
                </div>

                {/* Metadata & Direct Links */}
                {(msg.metadata_json?.invite_token || msg.metadata_json?.mock_otp || msg.metadata_json?.deadline) && (
                  <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-4 font-mono text-[11px]">
                      {msg.metadata_json.mock_otp && (
                        <div className="flex items-center gap-1.5 text-amber-900">
                          <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                          <span>Mock OTP Code: </span>
                          <span className="font-bold bg-white px-2 py-0.5 rounded border border-amber-300">
                            {msg.metadata_json.mock_otp}
                          </span>
                        </div>
                      )}
                      {msg.metadata_json.deadline && (
                        <div className="flex items-center gap-1.5 text-amber-900">
                          <Clock className="w-3.5 h-3.5 text-amber-700" />
                          <span>7-Day Deadline: </span>
                          <span>{new Date(msg.metadata_json.deadline).toLocaleDateString('en-IN')}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {msg.metadata_json.invite_token && (
                        <Link
                          href={`/respond/${msg.metadata_json.invite_token}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-medium rounded shadow-sm transition-colors"
                        >
                          Open Respondent Portal <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      {msg.case_id && (
                        <button
                          type="button"
                          onClick={() => handleTriggerDeadlineCheck(msg.case_id!)}
                          title="Simulate 7-day expiration timeout"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-[11px] font-mono rounded transition-colors"
                        >
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          Simulate Timeout
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
