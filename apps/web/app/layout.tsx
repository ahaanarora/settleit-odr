'use client';

import React from 'react';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import AppShell from '@/components/layout/AppShell';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>SettleIt — Online Dispute Resolution Platform</title>
        <meta
          name="description"
          content="Production online dispute resolution for commercial and consumer claims in India. Explainable decision support, tiered escalation, and cryptographic audit trail."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="min-h-screen bg-slate-50 dark:bg-[#0F1216] text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-teal-700 selection:text-white">
        <AuthProvider>
          <AppShell>
            {children}
          </AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}