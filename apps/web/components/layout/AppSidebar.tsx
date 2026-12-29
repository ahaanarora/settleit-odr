'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth, DEMO_USERS } from '@/lib/auth-context';
import { 
  LayoutDashboard, 
  FolderKanban, 
  Inbox, 
  Gavel, 
  BarChart3, 
  ShieldCheck, 
  Mail, 
  Settings, 
  UserCheck, 
  ChevronRight,
  Scale,
  FileText,
  LogOut,
  LogIn
} from 'lucide-react';

export default function AppSidebar() {
  const pathname = usePathname();
  const { user, switchDemoRole, logout, isDemoMode, language } = useAuth();
  const isHi = language === 'hi';

  const navigation = [
    { name: isHi ? 'डैशबोर्ड' : 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: isHi ? 'विवाद और मामले' : 'Disputes & Cases', href: '/dashboard', icon: FolderKanban },
    { name: isHi ? 'सार्वजनिक केस अपलोड' : 'Ingest Public Docket', href: '/disputes/ingest-docket', icon: FileText, tag: 'EVAL' },
    { name: isHi ? 'लंबित कार्रवाई' : 'Needs Action', href: '/inbox', icon: Inbox, badge: '2' },
    { name: isHi ? 'मध्यस्थ डेस्क' : 'Mediation Desk', href: '/mediator', icon: Gavel },
    { name: isHi ? 'सिस्टम विश्लेषण' : 'System Analytics', href: '/analytics', icon: BarChart3 },
    { name: isHi ? 'प्रमाणपत्र सत्यापित करें' : 'Verify Certificate', href: '/verify', icon: ShieldCheck },
    { name: isHi ? 'कानूनी ज्ञान आधार' : 'Legal Knowledge Base', href: '/admin/legal', icon: Scale, tag: 'RAG' },
    ...(isDemoMode ? [{ name: isHi ? 'देव आउटबॉक्स (SMS/ईमेल)' : 'Dev Outbox (SMS/Email)', href: '/dev/outbox', icon: Mail, tag: 'DEV' }] : []),
    { name: isHi ? 'सेटिंग्स और गोपनीयता' : 'Settings & Privacy', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-60 shrink-0 bg-white dark:bg-[#161B22] border-r border-slate-200 dark:border-[#2B323B] flex flex-col h-screen sticky top-0 select-none z-30">
      
      {/* Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-[#2B323B]">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#0E6B5C] flex items-center justify-center shadow-xs border border-[#094D42] group-hover:scale-105 transition-transform">
            <svg viewBox="0 0 64 64" className="w-6 h-6" fill="none" aria-hidden="true">
              <path d="M32 10L50 17.5V31C50 42.6 42.3 51.8 32 55C21.7 51.8 14 42.6 14 31V17.5L32 10Z" fill="#094D42" stroke="#D4A359" strokeWidth="2.4" />
              <path d="M32 18V43" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M22 24H42" stroke="#D4A359" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M22 24L18.5 32.5C18.5 34.4 20.1 36 22 36C23.9 36 25.5 34.4 25.5 32.5L22 24Z" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
              <path d="M42 24L38.5 32.5C38.5 34.4 40.1 36 42 36C43.9 36 45.5 34.4 45.5 32.5L42 24Z" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
              <path d="M27 43H37" stroke="#D4A359" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100 tracking-tight">
              SettleIt
            </span>
            <span className="ml-1.5 text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-[#0E6B5C] dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-semibold">
              ODR
            </span>
          </div>
        </Link>
      </div>

      {/* Primary Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 pb-1.5 font-semibold">
          {isHi ? 'प्लेटफ़ॉर्म नेविगेशन' : 'Platform Navigation'}
        </div>

        {navigation.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-[6px] text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'}`} />
                <span>{item.name}</span>
              </div>

              {item.badge && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  {item.badge}
                </span>
              )}

              {item.tag && (
                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  {item.tag}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Quick Action Button: File Dispute */}
      <div className="p-3 border-t border-slate-200 dark:border-[#2B323B]">
        <Link
          href="/disputes/new"
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[6px] text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors shadow-sm"
        >
          <span>{isHi ? 'विवाद दर्ज करें' : 'File a Dispute'}</span>
        </Link>
      </div>

      {/* Authenticated Session / Demo Role Switcher */}
      <div className="p-3 bg-slate-50 dark:bg-[#12161C] border-t border-slate-200 dark:border-[#2B323B] space-y-1.5">
        {isDemoMode ? (
          <>
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
              <span>{isHi ? 'सक्रिय सत्र' : 'Active Session'}</span>
              <span className="text-[9px] px-1 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                RBAC
              </span>
            </div>

            <div className="relative">
              <select
                value={user?.role || 'consumer'}
                onChange={(e) => switchDemoRole(e.target.value as any)}
                className="w-full text-xs bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B] rounded-[6px] px-2.5 py-1.5 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#0E6B5C] font-medium cursor-pointer shadow-2xs transition-colors"
              >
                <option value="consumer">Priya Sharma (Complainant)</option>
                <option value="business">E-Commerce Merchant (Respondent)</option>
                <option value="mediator">Adv. Rajesh Narang (Mediator)</option>
                <option value="admin">Case Registrar (Administrator)</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono px-0.5 pt-0.5">
              <span className="truncate">{user?.full_name || 'Priya Sharma'}</span>
              <span className="capitalize font-semibold text-teal-700 dark:text-teal-400">
                {user?.role || 'consumer'}
              </span>
            </div>
          </>
        ) : user ? (
          <>
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
              <span>Signed In</span>
              <span className="capitalize text-[9px] px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                {user.role}
              </span>
            </div>
            <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
              {user.full_name}
            </div>
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[6px] text-xs font-medium border border-slate-200 dark:border-[#2B323B] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </>
        ) : (
          <Link
            href="/auth"
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[6px] text-xs font-semibold border border-teal-700 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In / Register</span>
          </Link>
        )}
      </div>

    </aside>
  );
}