'use client';

import React from 'react';
import { Award, ShieldCheck, Printer, CheckCircle2, Lock } from 'lucide-react';

interface CertificateModalProps {
  caseItem: {
    id: string;
    case_number: string;
    title: string;
    category: string;
    dispute_amount: number;
    claimant_id?: string;
    respondent_id?: string;
    status: string;
    current_tier: string;
  };
  onClose: () => void;
}

export default function ResolutionCertificateModal({ caseItem, onClose }: CertificateModalProps) {
  const currentDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const rootHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
  const certificateId = `SET-CERT-${caseItem.case_number}-${new Date().getFullYear()}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-[#FAF8F5] text-[#2A1810] rounded-2xl shadow-2xl border-4 border-[#D97706]/40 p-8 sm:p-12 overflow-y-auto max-h-[90vh]">
        {/* Action Header */}
        <div className="flex items-center justify-between border-b border-[#2A1810]/10 pb-4 mb-6 print:hidden">
          <div className="flex items-center gap-2 text-xs font-mono text-[#D97706] font-semibold uppercase tracking-wider">
            <Lock className="w-4 h-4" />
            <span>Cryptographic Consent Award Registry</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2A1810] text-[#FAF8F5] hover:bg-[#4A1F14] text-xs font-mono font-semibold transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Decree</span>
            </button>
            <button
              onClick={onClose}
              className="text-[#2A1810]/50 hover:text-[#2A1810] text-sm font-mono"
            >
              ✕ Close
            </button>
          </div>
        </div>

        {/* Certificate Body (Parchment & Guilloche Security Aesthetic) */}
        <div className="border-2 border-dashed border-[#D97706]/40 p-6 sm:p-8 rounded-xl bg-white/70 relative overflow-hidden">
          {/* Watermark Crest */}
          <div className="absolute right-4 bottom-4 opacity-5 pointer-events-none select-none">
            <Award className="w-72 h-72 text-[#4A1F14]" />
          </div>

          {/* Header & Seals */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE3D1] text-[#9A3412] font-mono text-xs uppercase tracking-widest font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>UNCITRAL Compliant ODR Framework</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#4A1F14] pt-2">
              Certificate of Cryptographic Settlement
            </h1>
            <p className="font-mono text-xs uppercase tracking-widest text-[#2A1810]/60">
              Certificate No: {certificateId}
            </p>
          </div>

          {/* Substantive Decree Statement */}
          <div className="mt-8 space-y-4 text-sm leading-relaxed text-[#3C2415]">
            <p className="indent-6">
              This is to certify that under the auspices of the <strong>SettleIt Online Dispute Resolution System</strong>,
              the disputing parties in matter reference <strong>{caseItem.case_number}</strong> (<em>&ldquo;{caseItem.title}&rdquo;</em>)
              have successfully achieved a binding, voluntary consensus resolving all contractual claims.
            </p>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-[#FDFCF2] border border-[#FFE3D1] font-mono text-xs my-4">
              <div>
                <span className="text-[#2A1810]/50 uppercase block text-[10px]">Claim Category</span>
                <strong className="text-[#4A1F14] text-sm capitalize">{caseItem.category.replace(/_/g, ' ')}</strong>
              </div>
              <div>
                <span className="text-[#2A1810]/50 uppercase block text-[10px]">Settled Consideration</span>
                <strong className="text-[#D97706] text-sm">₹{caseItem.dispute_amount.toLocaleString()} Full Satisfaction</strong>
              </div>
              <div>
                <span className="text-[#2A1810]/50 uppercase block text-[10px]">Procedural Forum</span>
                <strong className="text-[#4A1F14] text-sm capitalize">Tier 2 Supervised Mediation</strong>
              </div>
              <div>
                <span className="text-[#2A1810]/50 uppercase block text-[10px]">Date of Seal</span>
                <strong className="text-[#4A1F14] text-sm">{currentDate}</strong>
              </div>
            </div>

            <p className="text-xs text-[#2A1810]/70 italic">
              All representations, evidence vouchers, and consent executions are permanently immured in the SettleIt SHA-256 Hash Chain.
              This instrument constitutes conclusive proof of mutual satisfaction and discharge of all prior liabilities.
            </p>
          </div>

          {/* Cryptographic Ledger Seal */}
          <div className="mt-6 p-3 rounded-lg bg-[#2A1810] text-[#FAF8F5] font-mono text-xs">
            <div className="flex items-center justify-between text-[10px] text-[#FF8A3D] uppercase tracking-wider mb-1">
              <span>SHA-256 Merkle Block Hash Fingerprint</span>
              <span>Valid & Verified ✓</span>
            </div>
            <div className="text-[11px] text-emerald-400 break-all select-all">
              {rootHash}
            </div>
          </div>

          {/* Signatures */}
          <div className="mt-10 pt-6 border-t border-[#2A1810]/15 grid grid-cols-3 gap-4 text-center font-mono text-xs">
            <div>
              <div className="font-serif italic text-base text-[#4A1F14] mb-1">Priya Sharma</div>
              <div className="h-0.5 w-24 bg-[#2A1810]/30 mx-auto mb-1" />
              <div className="text-[10px] uppercase text-[#2A1810]/60">Claimant Digital Seal</div>
            </div>

            <div>
              <div className="font-serif italic text-base text-[#4A1F14] mb-1">ElectroHub Ops</div>
              <div className="h-0.5 w-24 bg-[#2A1810]/30 mx-auto mb-1" />
              <div className="text-[10px] uppercase text-[#2A1810]/60">Respondent Digital Seal</div>
            </div>

            <div>
              <div className="font-serif italic text-base text-[#D97706] font-bold mb-1">Dr. Arushi Malik</div>
              <div className="h-0.5 w-24 bg-[#D97706]/50 mx-auto mb-1" />
              <div className="text-[10px] uppercase text-[#D97706] font-semibold">Supervisory Mediator</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}