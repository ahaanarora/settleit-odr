'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { 
  Search, 
  Bell, 
  Languages, 
  Moon, 
  Sun, 
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  User
} from 'lucide-react';

interface AppTopBarProps {
  onOpenCommandPalette?: () => void;
}

export default function AppTopBar({ onOpenCommandPalette }: AppTopBarProps) {
  const pathname = usePathname();
  const { user, language, setLanguage, switchDemoRole } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const toggleDarkMode = () => {
    const root = document.documentElement;
    if (root.classList.contains('dark')) {
      root.classList.remove('dark');
      setIsDark(false);
    } else {
      root.classList.add('dark');
      setIsDark(true);
    }
  };

  // Generate readable breadcrumbs from path (avoid 404 /disputes intermediate link)
  const getBreadcrumbs = () => {
    const isHi = language === 'hi';
    if (pathname === '/') return [{ label: isHi ? 'मुख्य पृष्ठ' : 'Home', href: '/' }];
    const segments = pathname.split('/').filter(Boolean);
    const crumbs = [{ label: isHi ? 'पोर्टल' : 'Portal', href: '/dashboard' }];

    let curPath = '';
    segments.forEach((seg) => {
      curPath += `/${seg}`;
      let label = seg.charAt(0).toUpperCase() + seg.slice(1);
      let href = curPath;
      if (seg === 'disputes') {
        label = isHi ? 'विवाद' : 'Disputes';
        href = '/dashboard';
      }
      if (seg === 'new') label = isHi ? 'नया विवाद' : 'Guided Intake';
      if (seg === 'ingest-docket') label = isHi ? 'फ़ाइल अपलोड' : 'Ingest Docket';
      if (seg.startsWith('case-')) label = seg.toUpperCase();
      if (seg === 'mediator') label = isHi ? 'मध्यस्थ डेस्क' : 'Mediation Desk';
      if (seg === 'dev') {
        label = 'Dev';
        href = '/dev/outbox';
      }
      if (seg === 'outbox') label = 'Outbox';
      crumbs.push({ label, href });
    });
    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <header className="h-14 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-[#2B323B] px-4 flex items-center justify-between select-none sticky top-0 z-20">
      
      {/* Left: Breadcrumbs & Global Search Trigger */}
      <div className="flex items-center gap-4">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.href}-${idx}`}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />}
              {idx === breadcrumbs.length - 1 ? (
                <span className="font-semibold text-slate-900 dark:text-slate-100 font-mono">
                  {crumb.label}
                </span>
              ) : (
                <Link href={crumb.href} className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
                  {crumb.label}
                </Link>
              )}
            </React.Fragment>
          ))}
        </nav>

        {/* Global Search Button / Cmd+K */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-xs transition-colors w-64 justify-between"
        >
          <div className="flex items-center gap-1.5 truncate">
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{language === 'hi' ? 'मामले, साक्ष्य खोजें...' : 'Search cases, exhibits...'}</span>
          </div>
          <kbd className="font-mono text-[10px] bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-400">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Actions, Language Toggle, Notifications, User */}
      <div className="flex items-center gap-2">
        
        {/* Language Switcher (EN / HI) */}
        <button
          onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 text-xs font-mono font-semibold transition-colors"
          title={language === 'hi' ? 'Switch to English' : 'हिन्दी में बदलें'}
        >
          <Languages className="w-3.5 h-3.5 text-[#0E6B5C]" />
          <span>{language === 'en' ? 'EN → हिन्दी' : 'हिन्दी → EN'}</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-1.5 rounded-[6px] border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          title="Toggle Light / Dark Mode"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        {/* Notification Bell with Badge */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-1.5 rounded-[6px] border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors relative"
          >
            <Bell className="w-3.5 h-3.5" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-teal-700" />
          </button>

          {/* Notifications Dropdown */}
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B] shadow-card p-3 z-50 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 mb-2">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Notifications</span>
                <span className="text-[10px] font-mono text-slate-400">2 Pending Action</span>
              </div>
              <div className="space-y-2">
                <Link
                  href="/disputes/case-02"
                  onClick={() => setNotificationsOpen(false)}
                  className="block p-2 rounded-[6px] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-semibold text-[11px]">
                    <Clock className="w-3 h-3" />
                    <span>Response Due in 48h</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">
                    SET-2026-1002: Counter-offer received from respondent.
                  </p>
                </Link>
                <Link
                  href="/dev/outbox"
                  onClick={() => setNotificationsOpen(false)}
                  className="block p-2 rounded-[6px] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-400 font-semibold text-[11px]">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Outbox Updated</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">
                    Respondent invitation SMS sent with verification token.
                  </p>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Account Capsule with Role Switcher Dropdown */}
        <div className="relative pl-2 border-l border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setAccountMenuOpen(!accountMenuOpen)}
            className="flex items-center gap-2 text-left hover:opacity-80 transition-opacity"
            title="Switch stakeholder persona"
          >
            <div className="w-7 h-7 rounded-[6px] bg-[#0E6B5C]/10 dark:bg-slate-800 border border-[#0E6B5C]/20 dark:border-slate-700 flex items-center justify-center font-mono text-xs font-semibold text-[#0E6B5C] dark:text-slate-200">
              {user?.full_name ? user.full_name.slice(0, 2).toUpperCase() : 'PS'}
            </div>
            <div className="hidden sm:block text-left text-xs">
              <div className="font-semibold text-slate-900 dark:text-slate-100 leading-none flex items-center gap-1">
                <span>{user?.full_name || 'Priya Sharma'}</span>
                <span className="text-[10px] text-slate-400">▾</span>
              </div>
              <div className="text-[10px] font-mono text-[#0E6B5C] dark:text-teal-400 uppercase leading-none mt-1">
                {user?.role || 'consumer'}
              </div>
            </div>
          </button>

          {accountMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-[8px] bg-white dark:bg-[#161B22] border border-slate-200 dark:border-[#2B323B] shadow-card p-2.5 z-50 text-xs space-y-1.5">
              <div className="px-2 py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-[10px] font-mono uppercase text-slate-400 block font-semibold">Active Persona</span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{user?.full_name}</span>
              </div>

              <div className="space-y-0.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 px-2 block uppercase">Switch Stakeholder Role:</span>
                {[
                  { role: 'consumer' as const, name: 'Priya Sharma', desc: 'Complainant (Buyer)' },
                  { role: 'business' as const, name: 'ElectroHub Electronics', desc: 'Respondent (Seller)' },
                  { role: 'mediator' as const, name: 'Dr. Arushi Malik', desc: 'Faculty Mediator' },
                  { role: 'admin' as const, name: 'System Administrator', desc: 'Admin & Auditor' },
                ].map((item) => (
                  <button
                    key={item.role}
                    onClick={() => {
                      switchDemoRole(item.role);
                      setAccountMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-[5px] text-xs transition-colors flex items-center justify-between ${
                      user?.role === item.role
                        ? 'bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-[10px] text-slate-400">{item.desc}</div>
                    </div>
                    {user?.role === item.role && (
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

    </header>
  );
}