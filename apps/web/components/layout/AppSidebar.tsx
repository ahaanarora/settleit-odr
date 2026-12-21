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
  const { user, switchDemoRole, logout, isDemoMode } = useAuth();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Disputes & Cases', href: '/dashboard', icon: FolderKanban },
    { name: 'Ingest Public Docket', href: '/disputes/ingest-docket', icon: FileText, tag: 'EVAL' },
    { name: 'Needs Action', href: '/inbox', icon: Inbox, badge: '2' },
    { name: 'Mediation Desk', href: '/mediator', icon: Gavel },
    { name: 'System Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Verify Certificate', href: '/verify', icon: ShieldCheck },
    { name: 'Legal Knowledge Base', href: '/admin/legal', icon: Scale, tag: 'RAG' },
    ...(isDemoMode ? [{ name: 'Dev Outbox (SMS/Email)', href: '/dev/outbox', icon: Mail, tag: 'DEV' }] : []),
    { name: 'Settings & Privacy', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-60 shrink-0 bg-white dark:bg-[#161B22] border-r border-slate-200 dark:border-[#2B323B] flex flex-col h-screen sticky top-0 select-none z-30">
      
      {/* Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-[#2B323B]">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[6px] bg-teal-700 flex items-center justify-center text-white font-bold text-xs">
            <Scale className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100 tracking-tight">
              SettleIt
            </span>
            <span className="ml-1.5 text-[10px] font-mono uppercase px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              ODR
            </span>
          </div>
        </Link>
      </div>

      {/* Primary Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2 pb-1.5 font-semibold">
          Platform Navigation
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
          <span>File a Dispute</span>
        </Link>
      </div>

      {/* Authenticated Session / Demo Role Switcher */}
      <div className="p-3 bg-slate-50 dark:bg-[#12161C] border-t border-slate-200 dark:border-[#2B323B] space-y-1.5">
        {isDemoMode ? (
          <>
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
              <span>Active Session</span>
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