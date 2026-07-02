'use client';

import Link from 'next/link';
import { Menu, Search, Bell, CalendarRange, ExternalLink } from 'lucide-react';

export function Topbar({ onMenu }: { onMenu: () => void }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/85 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        aria-label="Open menu"
        onClick={onMenu}
        className="grid h-9 w-9 place-items-center rounded-lg hover:bg-black/5 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="relative hidden w-full max-w-md sm:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
        <input
          placeholder="Search feedback, cases, themes…"
          aria-label="Search"
          className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm outline-none transition focus:border-brand"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button className="hidden items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-black/[0.03] sm:flex">
          <CalendarRange className="h-4 w-4 text-muted" /> Last 30 days
        </button>
        <button
          aria-label="Notifications"
          className="relative grid h-9 w-9 place-items-center rounded-lg hover:bg-black/5"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-neg" />
        </button>
        <Link
          href="/"
          className="hidden items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium text-muted hover:bg-black/[0.03] sm:flex"
        >
          Site <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}
