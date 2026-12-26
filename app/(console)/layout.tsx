'use client';

import { Sidebar } from '@/components/console/Sidebar';
import { TabBar } from '@/components/console/TabBar';
import { Topbar } from '@/components/console/Topbar';
import { CasesProvider } from '@/lib/cases-store';
import { FeedbackProvider } from '@/lib/feedback-store';
import { VerticalProvider } from '@/lib/vertical-context';

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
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

        <div className="lg:pl-60">
          <Topbar />
          <main id="main" tabIndex={-1} className="console-main p-4 outline-none sm:p-6">
            {children}
          </main>
        </div>
        <TabBar />
      </div>
    </FeedbackProvider>
    </CasesProvider>
    </VerticalProvider>
  );
}
