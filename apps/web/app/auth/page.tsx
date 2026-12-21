'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, DEMO_USERS } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { 
  Scale, 
  Sparkles, 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  Building2
} from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const { login, switchDemoRole, isDemoMode } = useAuth();
  
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password123!');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'consumer' | 'business' | 'mediator' | 'admin'>('consumer');
  const [org, setOrg] = useState('');
  const [consentData, setConsentData] = useState(true);
  const [consentAi, setConsentAi] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Incorrect email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api.register({
        email,
        password,
        full_name: fullName,
        role,
        organization: org || undefined,
        consent_data_processing: consentData,
        consent_ai_assistance: consentAi
      });
      await login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Check your details.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoClick = async (demoRole: 'consumer' | 'business' | 'mediator' | 'admin') => {
    setLoading(true);
    setError(null);
    try {
      await switchDemoRole(demoRole);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white mx-auto shadow-soft">
            <Scale className="w-6 h-6 text-cream-100" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-maroon-900 dark:text-cream-100">
            Welcome to SettleIt
          </h1>
          <p className="text-xs text-muted-foreground">
            {isDemoMode
              ? 'Sign in to access your dispute case room or select a demo persona'
              : 'Sign in or create a Consumer / Business account to access your dispute case room'}
          </p>
        </div>

        {/* 1-Click Demo Personas (Demo Mode Only) */}
        {isDemoMode && (
          <div className="p-4 rounded-3xl bg-white dark:bg-charcoal-800 border border-peach-200 dark:border-charcoal-700 shadow-soft space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider text-[10px]">
                1-Click Demo Personas
              </span>
              <span className="text-[10px] text-muted-foreground">Pre-seeded accounts</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {DEMO_USERS.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  onClick={() => handleQuickDemoClick(d.role)}
                  className="p-3 rounded-2xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/60 dark:bg-charcoal-900/60 hover:bg-peach-100 dark:hover:bg-charcoal-750 text-left transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs capitalize text-maroon-900 dark:text-cream-100">
                        {d.label}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-peach-200 dark:bg-charcoal-700 text-maroon-900 dark:text-orange-400 font-semibold">
                        Demo
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">{d.name}</p>
                  </div>
                  <p className="text-[9px] text-muted-foreground mt-1 truncate">{d.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main Auth Form Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-charcoal-800 border border-peach-200 dark:border-charcoal-700 shadow-soft space-y-6">
          
          {/* Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-peach-100 dark:bg-charcoal-900 text-xs font-semibold">
            <button
              onClick={() => { setIsLoginTab(true); setError(null); }}
              className={`py-2 rounded-xl transition ${
                isLoginTab
                  ? 'bg-white dark:bg-charcoal-800 text-orange-600 dark:text-orange-400 shadow-soft'
                  : 'text-muted-foreground hover:text-maroon-900'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLoginTab(false); setError(null); }}
              className={`py-2 rounded-xl transition ${
                !isLoginTab
                  ? 'bg-white dark:bg-charcoal-800 text-orange-600 dark:text-orange-400 shadow-soft'
                  : 'text-muted-foreground hover:text-maroon-900'
              }`}
            >
              Register New Account
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          {isLoginTab ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-maroon-900 dark:text-cream-100">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="e.g. priya.sharma@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/50 dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-maroon-900 dark:text-cream-100">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/50 dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-soft hover:shadow-glow transition-all"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-maroon-900 dark:text-cream-100">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikram Malhotra"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/50 dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-maroon-900 dark:text-cream-100">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    placeholder="vikram@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/50 dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-maroon-900 dark:text-cream-100">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/50 dark:bg-charcoal-900 text-xs font-semibold outline-none focus:border-orange-500"
                >
                  <option value="consumer">Consumer (Individual Buyer)</option>
                  <option value="business">Business / Commercial Merchant</option>
                  {isDemoMode && <option value="mediator">Human Mediator</option>}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1 text-maroon-900 dark:text-cream-100">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-peach-200 dark:border-charcoal-700 bg-cream-50/50 dark:bg-charcoal-900 text-xs outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentData}
                    onChange={(e) => setConsentData(e.target.checked)}
                    className="mt-0.5 rounded text-orange-500 focus:ring-orange-500"
                  />
                  <span className="text-[11px] text-muted-foreground">
                    I consent to dispute data processing under GDPR & DPDPA standards.
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAi}
                    onChange={(e) => setConsentAi(e.target.checked)}
                    className="mt-0.5 rounded text-orange-500 focus:ring-orange-500"
                  />
                  <span className="text-[11px] text-muted-foreground">
                    I consent to AI-assisted decision support and negotiation scaffolding.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-soft hover:shadow-glow transition-all"
              >
                {loading ? 'Registering...' : 'Create SettleIt Account'}
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
