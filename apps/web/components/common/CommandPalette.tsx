'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { 
  Search, 
  X, 
  PlusCircle, 
  FolderKanban, 
  Gavel, 
  BarChart3, 
  Settings, 
  ShieldCheck,
  Mail,
  Scale
} from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const quickNav = [
    { name: 'File a Dispute (Guided Intake)', href: '/disputes/new', icon: PlusCircle, category: 'Actions' },
    { name: 'Disputes & Cases Table', href: '/dashboard', icon: FolderKanban, category: 'Navigation' },
    { name: 'Mediation Desk & Workload Board', href: '/mediator', icon: Gavel, category: 'Navigation' },
    { name: 'System Performance Analytics', href: '/analytics', icon: BarChart3, category: 'Navigation' },
    { name: 'Public Certificate Verification', href: '/verify', icon: ShieldCheck, category: 'Navigation' },
    { name: 'Dev Outbox (SMS & Email)', href: '/dev/outbox', icon: Mail, category: 'Development' },
    { name: 'Settings & Privacy Export', href: '/settings', icon: Settings, category: 'Navigation' },
    { name: 'Case SET-2026-1002: Priya Sharma vs. ElectroHub', href: '/disputes/case-02', icon: Scale, category: 'Recent Cases' },
  ];

  const filteredNav = quickNav.filter(item => 
    item.name.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-900/40 backdrop-blur-[2px]">
      <div 
        className="w-full max-w-xl bg-white dark:bg-[#161B22] rounded-[8px] border border-slate-200 dark:border-[#2B323B] shadow-card overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input Bar */}
        <div className="flex items-center px-3.5 border-b border-slate-200 dark:border-[#2B323B] py-2.5">
          <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
          <input
            type="text"
            placeholder="Search cases, exhibits, actions... (Esc to close)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-xs text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 font-sans"
            autoFocus
          />
          <button 
            onClick={onClose}
            className="p-1 rounded-[4px] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          <div className="px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
            Quick Navigation & Actions
          </div>
          {filteredNav.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                onClick={() => {
                  router.push(item.href);
                  onClose();
                }}
                className="w-full text-left flex items-center justify-between px-2.5 py-2 rounded-[6px] text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{item.name}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 uppercase">
                  {item.category}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-3.5 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#12161C] flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>Navigate with arrows or type to filter</span>
          <span>Press ESC to exit</span>
        </div>
      </div>
    </div>
  );
}