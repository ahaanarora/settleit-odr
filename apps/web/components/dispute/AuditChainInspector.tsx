'use client';

import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, RefreshCw, Hash, ArrowDown } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

interface AuditBlockItem {
  id?: string;
  block_index: number;
  block_hash: string;
  previous_hash: string;
  action: string;
  actor_id?: string;
  actor_role?: string;
  timestamp: string;
  payload_hash: string;
  payload_data?: any;
}

interface AuditChainInspectorProps {
  caseId: string;
  blocks: AuditBlockItem[];
  onVerify?: () => void;
}

export default function AuditChainInspector({
  caseId,
  blocks,
  onVerify,
}: AuditChainInspectorProps) {
  const { language } = useAuth();
  const isHi = language === 'hi';
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<any | null>(null);

  const handleVerify = async () => {
    setIsVerifying(true);
    try {
      const res = await api.verifyAuditTrail(caseId);
      setVerifyResult(res);
      if (onVerify) onVerify();
    } catch (err: any) {
      setVerifyResult({
        valid: false,
        reason: err.message || 'Cryptographic verification call failed',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="p-4 rounded-lg bg-slate-900 border border-slate-800 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              {isHi ? 'SHA-256 क्रिप्टोग्राफिक ऑडिट लेजर' : 'SHA-256 Cryptographic Audit Ledger'}
            </h3>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            {isHi ? `छेड़छाड़-रोधी क्रमिक हैश श्रृंखला • कुल ब्लॉक: ${blocks.length}` : `Tamper-evident sequential hash chain • Total Blocks: ${blocks.length}`}
          </p>
        </div>

        <button
          onClick={handleVerify}
          disabled={isVerifying}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0E6B5C] hover:bg-[#0A5246] text-white text-xs font-mono rounded font-medium disabled:opacity-50 transition-colors shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
          {isVerifying
            ? (isHi ? 'हैश की गणना हो रही है...' : 'Computing Hashes...')
            : (isHi ? 'लेजर अखंडता सत्यापित करें' : 'Verify Ledger Integrity')}
        </button>
      </div>

      {/* Verification Result Banner */}
      {verifyResult && (
        <div
          className={`p-3 rounded-md border text-xs font-mono flex items-start gap-2.5 ${
            verifyResult.valid
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          {verifyResult.valid ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <div>
            <span className="font-bold">
              {verifyResult.valid ? 'LEGAL INTEGRITY CONFIRMED: ' : 'INTEGRITY ALERT: '}
            </span>
            <span>{verifyResult.reason}</span>
            {verifyResult.broken_index !== undefined && verifyResult.broken_index !== null && (
              <span className="block mt-0.5 text-red-700">
                Tampered Block Index: #{verifyResult.broken_index}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Blocks List */}
      <div className="space-y-2">
        {blocks.map((b, idx) => (
          <div key={b.block_index ?? idx} className="space-y-1">
            <div className="p-3.5 bg-white rounded-md border border-slate-200 text-xs font-mono hover:border-slate-300 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="px-1.5 py-0.5 bg-slate-100 font-bold text-slate-800 rounded border border-slate-200">
                    Block #{b.block_index}
                  </span>
                  <span className="font-semibold text-slate-900 font-sans">{b.action}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {b.timestamp}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">PREVIOUS BLOCK HASH</span>
                  <span className="text-slate-600 truncate block select-all">
                    {b.previous_hash}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">BLOCK DIGEST (SHA-256)</span>
                  <span className="text-[#0E6B5C] font-semibold truncate block select-all">
                    {b.block_hash}
                  </span>
                </div>
              </div>
            </div>

            {idx < blocks.length - 1 && (
              <div className="flex justify-center py-0.5">
                <ArrowDown className="w-3.5 h-3.5 text-slate-300" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
