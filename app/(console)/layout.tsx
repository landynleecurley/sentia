'use client';

import { useState } from 'react';
import { Sidebar } from '@/components/console/Sidebar';
import { Topbar } from '@/components/console/Topbar';
import { CasesProvider } from '@/lib/cases-store';
import { FeedbackProvider } from '@/lib/feedback-store';
import { VerticalProvider } from '@/lib/vertical-context';

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <VerticalProvider>
    <CasesProvider>
    <FeedbackProvider>
      <div className="min-h-screen bg-background">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 lg:block">
          <Sidebar />
        </aside>

        {/* Mobile drawer */}
        {open && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          >
            <button
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/50"
            />
            <div className="absolute inset-y-0 left-0 w-64 shadow-2xl">
              <Sidebar onNavigate={() => setOpen(false)} />
            </div>
          </div>
        )}

        <div className="lg:pl-60">
          <Topbar onMenu={() => setOpen(true)} />
          <main id="main" tabIndex={-1} className="p-4 outline-none sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </FeedbackProvider>
    </CasesProvider>
    </VerticalProvider>
  );
}
