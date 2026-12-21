'use client';

import React, { useState } from 'react';
import AppSidebar from '@/components/layout/AppSidebar';
import AppTopBar from '@/components/layout/AppTopBar';
import CommandPalette from '@/components/common/CommandPalette';

interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0F1216] text-slate-900 dark:text-slate-100 font-sans antialiased">
      {/* Persistent Left Sidebar */}
      <AppSidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header Bar */}
        <AppTopBar onOpenCommandPalette={() => setCommandPaletteOpen(true)} />

        {/* Global Command Palette */}
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />

        {/* Page Content */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}