'use client';

import React from 'react';
import { BookOpen, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

interface KnowYourRightsPanelProps {
  disputeType: string;
}

export default function KnowYourRightsPanel({ disputeType }: KnowYourRightsPanelProps) {
  const { language } = useAuth();
  const isHi = language === 'hi';
  const getRelevantLaws = (type: string) => {
    switch (type) {
      case 'refund_refusal':
      case 'refund':
        return [
          {
            name: 'Consumer Protection Act, 2019',
            relevance: 'Statutory right to refund upon deficient service or cancellation.',
          },
          {
            name: 'Consumer Protection (E-Commerce) Rules, 2020',
            relevance: 'Mandatory refund windows and prohibition of unreasonable refusal for online merchants.',
          },
          {
            name: 'Mediation Act, 2023',
            relevance: 'Voluntary pre-litigation conciliation and binding enforcement of mediated settlements.',
          },
        ];
      case 'non_delivery':
        return [
          {
            name: 'Consumer Protection (E-Commerce) Rules, 2020',
            relevance: 'Timely fulfillment obligations and mandatory delivery timelines.',
          },
          {
            name: 'Consumer Protection Act, 2019',
            relevance: 'Protection against unfair trade practices and compensation for delayed delivery.',
          },
          {
            name: 'Information Technology Act, 2000',
            relevance: 'Electronic transaction validity and digital acknowledgment records.',
          },
        ];
      case 'defective_goods':
      case 'defective_product':
        return [
          {
            name: 'Consumer Protection Act, 2019',
            relevance: 'Product liability and statutory entitlement to repair, replacement, or full reimbursement.',
          },
          {
            name: 'Consumer Protection (E-Commerce) Rules, 2020',
            relevance: 'Merchant responsibility for post-sale support and defect remediation.',
          },
        ];
      case 'poor_service':
      case 'service_quality':
        return [
          {
            name: 'Consumer Protection Act, 2019',
            relevance: 'Deficiency in service standards and remedies for substandard commercial performance.',
          },
          {
            name: 'Mediation Act, 2023',
            relevance: 'Structured conciliation framework for commercial and consumer claims.',
          },
        ];
      case 'unpaid_b2b_invoice':
      case 'b2b_invoice':
        return [
          {
            name: 'Mediation Act, 2023',
            relevance: 'Pre-litigation commercial mediation and expedited enforceability as a civil court decree.',
          },
          {
            name: 'Information Technology Act, 2000',
            relevance: 'Legal recognition of electronic invoices, contracts, and digital communications.',
          },
        ];
      default:
        return [
          {
            name: 'Consumer Protection Act, 2019',
            relevance: 'General framework for consumer rights and dispute remediation in India.',
          },
          {
            name: 'Mediation Act, 2023',
            relevance: 'Statutory framework for voluntary, confidential dispute conciliation.',
          },
        ];
    }
  };

  const laws = getRelevantLaws(disputeType);

  return (
    <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm space-y-4 font-sans text-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#0E6B5C]" />
          <h3 className="font-bold text-slate-900 uppercase tracking-wide">
            {isHi ? 'अपने अधिकार जानें (भारतीय विधिक ढांचा)' : 'Know Your Rights (Indian Legal Framework)'}
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {isHi ? 'वैधानिक संदर्भ' : 'Statutory Citations'}
        </span>
      </div>

      <div className="space-y-2.5">
        {laws.map((law, idx) => (
          <div key={idx} className="p-2.5 bg-slate-50 border border-slate-200/80 rounded space-y-0.5">
            <span className="font-bold text-slate-900 block font-serif text-[12px]">
              {law.name}
            </span>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              {law.relevance}
            </p>
          </div>
        ))}

        <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded space-y-0.5">
          <span className="font-bold text-slate-900 block font-serif text-[12px]">
            {isHi ? 'डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 (DPDPA)' : 'Digital Personal Data Protection Act, 2023'}
          </span>
          <p className="text-slate-600 text-[11px] leading-relaxed">
            {isHi
              ? 'विवाद साक्ष्यों और पक्षकारों के व्यक्तिगत डेटा के सुरक्षित व सीमित उपयोग को सुनिश्चित करता है।'
              : 'Ensures lawful handling and purpose-limited processing of dispute evidence and party personal data.'}
          </p>
        </div>
      </div>

      {/* Mandatory Disclaimer Box */}
      <div className="p-3 bg-amber-50/80 border border-amber-200 text-amber-900 rounded space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-[11px]">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
          <span>{isHi ? 'वैधानिक सूचना एवं अस्वीकरण' : 'Statutory Notice & Disclaimer'}</span>
        </div>
        <p className="text-[10px] leading-relaxed">
          {isHi
            ? 'यह प्लेटफ़ॉर्म विवाद समाधान में निर्णय सहायता प्रदान करता है, औपचारिक विधिक सलाह नहीं।'
            : 'Citations represent statutory naming conventions under Indian law. Platform guidance provides dispute resolution decision support, not legal advice. Always verify case specifics with a certified legal professional.'}
        </p>
      </div>
    </div>
  );
}
