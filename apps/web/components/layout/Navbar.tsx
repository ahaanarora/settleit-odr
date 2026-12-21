'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth, DEMO_USERS } from '@/lib/auth-context';
import { 
  Scale, 
  Sparkles, 
  ShieldCheck, 
  Languages, 
  Moon, 
  Sun, 
  UserCheck, 
  ChevronDown, 
  PlusCircle, 
  BarChart3, 
  Settings as SettingsIcon,
  Search
} from 'lucide-react';

export default function Navbar({ onOpenCommandPalette }: { onOpenCommandPalette?: () => void }) {
  const pathname = usePathname();
  const { user, language, setLanguage, switchDemoRole, t } = useAuth();
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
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

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/dashboard', label: t.nav.dashboard },
    { href: '/disputes/new', label: t.nav.fileDispute, highlight: true },
    { href: '/mediator', label: t.nav.mediatorConsole },
    { href: '/analytics', label: t.nav.analytics },
    { href: '/settings', label: t.nav.privacy },
  ];

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'consumer': return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-200';
      case 'business': return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-200';
      case 'mediator': return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-200';
      case 'admin': return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950 dark:text-purple-200';
      default: return 'bg-stone-100 text-stone-800';
    }
  };

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-peach-200 dark:border-charcoal-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand / Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white shadow-soft group-hover:scale-105 transition-transform">
            <Scale className="w-5 h-5 text-cream-100" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-2xl font-bold tracking-tight text-maroon-900 dark:text-cream-100">
                SettleIt
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-peach-200 text-maroon-900 dark:bg-charcoal-800 dark:text-orange-400 border border-peach-300 dark:border-charcoal-700">
                ODR
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground hidden sm:block -mt-1">
              AI-Assisted Dispute Resolution
            </p>
          </div>
        </Link>

        {/* Main Nav Links */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            if (link.highlight) {
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium text-sm bg-orange-500 hover:bg-orange-600 text-white shadow-soft hover:shadow-glow transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-peach-100 text-orange-600 dark:bg-charcoal-800 dark:text-orange-400 font-semibold'
                    : 'text-maroon-900/80 hover:text-maroon-900 dark:text-cream-100/80 dark:hover:text-cream-100 hover:bg-peach-50 dark:hover:bg-charcoal-800/60'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Role switcher, Lang, Dark Mode */}
        <div className="flex items-center gap-2">
          
          {/* Command Palette Trigger */}
          {onOpenCommandPalette && (
            <button
              onClick={onOpenCommandPalette}
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-peach-200 dark:border-charcoal-800 text-xs text-muted-foreground hover:bg-peach-50 dark:hover:bg-charcoal-800 transition"
              title="Search & Quick Jump (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Jump to...</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-peach-100 dark:bg-charcoal-700 rounded border border-peach-300 dark:border-charcoal-600">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Language Switcher */}
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-peach-200 dark:border-charcoal-800 text-xs font-semibold text-maroon-900 dark:text-cream-100 hover:bg-peach-100 dark:hover:bg-charcoal-800 transition"
            title="Switch Language: English / हिन्दी"
          >
            <Languages className="w-3.5 h-3.5 text-orange-500" />
            <span>{language === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>

          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-xl border border-peach-200 dark:border-charcoal-800 text-maroon-900 dark:text-cream-100 hover:bg-peach-100 dark:hover:bg-charcoal-800 transition"
            title="Toggle Light / Dark Mode"
          >
            {isDark ? <Sun className="w-4 h-4 text-orange-400" /> : <Moon className="w-4 h-4 text-maroon-800" />}
          </button>

          {/* Quick Demo Role Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${getRoleBadgeColor(
                user?.role
              )}`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span className="capitalize font-semibold">{user?.role || 'User'}</span>
              <span className="hidden xl:inline text-opacity-80">({user?.full_name?.split(' ')[0]})</span>
              <ChevronDown className="w-3 h-3 ml-0.5" />
            </button>

            {roleDropdownOpen && (
              <div 
                className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-charcoal-900 border border-peach-200 dark:border-charcoal-800 shadow-medium p-2 z-50"
                onMouseLeave={() => setRoleDropdownOpen(false)}
              >
                <div className="px-3 py-2 border-b border-peach-100 dark:border-charcoal-800 text-xs">
                  <p className="font-semibold text-maroon-900 dark:text-cream-100">Simulate Stakeholder Persona</p>
                  <p className="text-[10px] text-muted-foreground">Instantly test role-specific workflows & RBAC</p>
                </div>
                <div className="py-1 space-y-1">
                  {DEMO_USERS.map((d) => (
                    <button
                      key={d.role}
                      onClick={() => {
                        switchDemoRole(d.role);
                        setRoleDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex flex-col transition ${
                        user?.role === d.role
                          ? 'bg-peach-100 dark:bg-charcoal-800 text-orange-600 dark:text-orange-400 font-semibold'
                          : 'hover:bg-peach-50 dark:hover:bg-charcoal-800/60 text-maroon-900 dark:text-cream-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="capitalize font-bold">{d.label}</span>
                        <span className="text-[10px] text-muted-foreground">{d.name}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground mt-0.5">{d.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
}
