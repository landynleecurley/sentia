'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, Bell, ExternalLink, Sparkles, Users, MessagesSquare, Settings } from '@/lib/icons';
import { Logo } from '@/components/Logo';
import { Sheet, useScrollLock } from '@/components/console/Sheet';
import { useFocusTrap } from '@/components/console/useFocusTrap';
import { isPhone } from '@/lib/viewport';
import { NAV } from '@/components/console/Sidebar';
import { RESPONSES, THEMES, relativeTime, scoreLabel } from '@/lib/data';
import { customers } from '@/lib/customers';
import { SourceLabel } from '@/components/console/SourceLabel';

type Result = { key: string; group: string; label: string; hint?: string; href: string; icon: typeof Search };

const PAGES = [...NAV, { href: '/settings', label: 'Settings', icon: Settings }];
const CUSTOMER_NAMES = customers().map((c) => ({ name: c.name, count: c.count, segment: c.segment }));

function searchAll(raw: string): Result[] {
  const q = raw.trim().toLowerCase();
  if (q.length < 2) return [];
  const out: Result[] = [];
  for (const p of PAGES) {
    if (p.label.toLowerCase().includes(q)) out.push({ key: `p${p.href}`, group: 'Pages', label: p.label, href: p.href, icon: p.icon });
  }
  for (const t of THEMES) {
    if (t.toLowerCase().includes(q))
      out.push({ key: `t${t}`, group: 'Themes', label: t, hint: 'Text Analytics', href: `/themes?t=${encodeURIComponent(t)}`, icon: Sparkles });
  }
  CUSTOMER_NAMES.filter((c) => c.name.toLowerCase().includes(q))
    .slice(0, 4)
    .forEach((c) =>
      out.push({
        key: `c${c.name}`,
        group: 'Customers',
        label: c.name,
        hint: `${c.segment} · ${c.count} interaction${c.count === 1 ? '' : 's'}`,
        href: `/customers?c=${encodeURIComponent(c.name)}`,
        icon: Users,
      }),
    );
  const hits = RESPONSES.filter((r) => r.verbatim.toLowerCase().includes(q)).length;
  out.push({
    key: 'feedback',
    group: 'Feedback',
    label: `Search all feedback for “${raw.trim()}”`,
    hint: hits ? `${hits} response${hits === 1 ? '' : 's'}` : 'No matching comments',
    href: `/feedback?q=${encodeURIComponent(raw.trim())}`,
    icon: MessagesSquare,
  });
  return out;
}

function SearchBox() {
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchAll(q), [q]);

  // "/" focuses search from anywhere, unless the user is already typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || el.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const go = (r: Result | undefined) => {
    if (!r) return;
    router.push(r.href);
    setOpen(false);
    setQ('');
    inputRef.current?.blur();
  };

  const showList = open && results.length > 0;

  return (
    <div
      className="relative hidden w-full max-w-md sm:block"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, results.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            go(results[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
            inputRef.current?.blur();
          }
        }}
        placeholder="Search feedback, customers, themes…"
        aria-label="Search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className="w-full rounded-lg border bg-background py-2 pl-9 pr-9 text-sm outline-none transition focus:border-brand focus:bg-card"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border bg-card px-1.5 text-[11px] font-medium text-subtle">
        /
      </kbd>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border bg-card p-1.5 shadow-xl"
        >
          {results.map((r, i) => (
            <li key={r.key} role="presentation">
              {(i === 0 || results[i - 1].group !== r.group) && (
                <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">{r.group}</p>
              )}
              <button
                type="button"
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r)}
                className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm ${
                  i === active ? 'bg-brand-soft text-brand' : 'text-foreground'
                }`}
              >
                <r.icon className="h-4 w-4 shrink-0 opacity-70" />
                <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
                {r.hint && <span className="shrink-0 text-xs text-muted">{r.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Search on phones: its own screen, with results filling the space above the keyboard. */
function SearchScreen({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const ref = useFocusTrap<HTMLDivElement>(onClose);
  useScrollLock();
  const [q, setQ] = useState('');
  const results = useMemo(() => searchAll(q), [q]);
  const go = (r: Result | undefined) => {
    if (!r) return;
    onClose();
    router.push(r.href);
  };
  return createPortal(
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Search" className="fixed inset-0 z-50 flex flex-col bg-card">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          go(results[0]);
        }}
        className="flex h-14 shrink-0 items-center gap-1 border-b pl-4 pr-1"
      >
        <Search className="h-5 w-5 shrink-0 text-subtle" />
        <input
          data-autofocus
          type="search"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Feedback, customers, themes…"
          aria-label="Search"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent px-2 outline-none"
        />
        <button type="button" onClick={onClose} className="h-11 px-3 text-sm font-medium text-brand">
          Cancel
        </button>
      </form>
      <div className="flex-1 overflow-y-auto overscroll-contain p-2 pb-[env(safe-area-inset-bottom)]">
        {results.length === 0 && (
          <p className="px-3 py-10 text-center text-sm text-muted">Type at least two letters to search comments, customers, themes and pages.</p>
        )}
        {results.map((r, i) => (
          <div key={r.key}>
            {(i === 0 || results[i - 1].group !== r.group) && (
              <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{r.group}</p>
            )}
            <button type="button" onClick={() => go(r)} className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left active:bg-brand-soft">
              <r.icon className="h-5 w-5 shrink-0 text-subtle" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{r.label}</span>
                {r.hint && <span className="block text-xs text-muted">{r.hint}</span>}
              </span>
            </button>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}

const ALERTS = RESPONSES.filter((r) => r.sentiment === 'negative' && r.score <= 3).slice(0, 6);

function Notifications() {
  // A dropdown beside the bell, or a sheet on phones.
  const [open, setOpen] = useState<'menu' | 'sheet' | null>(null);
  const [seen, setSeen] = useState(false);
  const close = () => setOpen(null);
  const markRead = !seen && (
    <button type="button" onClick={() => setSeen(true)} className="text-xs font-medium text-brand hover:underline max-sm:min-h-11">
      Mark all read
    </button>
  );
  const rows = ALERTS.map((r) => (
    <li key={r.id}>
      <Link href={`/customers?c=${encodeURIComponent(r.customer)}`} onClick={close} className="flex gap-3 px-4 py-3 hover:bg-black/[0.02]">
        <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${seen ? 'bg-line' : 'bg-neg'}`} />
        <span className="min-w-0">
          <span className="block text-sm">
            <span className="font-medium">{r.customer}</span>{' '}
            <span className="text-muted">
              · {scoreLabel(r)} · <SourceLabel r={r} />
            </span>
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">“{r.verbatim}”</span>
          <span className="mt-0.5 block text-xs text-subtle">{relativeTime(r.daysAgo)}</span>
        </span>
      </Link>
    </li>
  ));
  const footer = (
    <Link href="/cases" onClick={close} className="block border-t px-4 py-2.5 text-center text-sm font-medium text-brand hover:bg-black/[0.02] max-sm:py-3.5">
      Open the cases board
    </Link>
  );
  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (open === 'menu' && !e.currentTarget.contains(e.relatedTarget as Node | null)) close();
      }}
      onKeyDown={(e) => e.key === 'Escape' && close()}
    >
      <button
        type="button"
        aria-label={seen ? 'Notifications' : `Notifications, ${ALERTS.length} new`}
        aria-expanded={open !== null}
        onClick={() => setOpen((o) => (o ? null : isPhone() ? 'sheet' : 'menu'))}
        className="relative grid h-11 w-11 place-items-center rounded-lg hover:bg-black/5 sm:h-9 sm:w-9"
      >
        <Bell className="h-5 w-5" />
        {!seen && <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-neg sm:right-1.5 sm:top-1.5" />}
      </button>
      {open === 'menu' && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-semibold">Detractor alerts</p>
            {markRead}
          </div>
          <ul className="max-h-96 divide-y overflow-y-auto">{rows}</ul>
          {footer}
        </div>
      )}
      {open === 'sheet' && (
        <Sheet title="Detractor alerts" action={markRead} onClose={close}>
          <ul className="divide-y">{rows}</ul>
          {footer}
        </Sheet>
      )}
    </div>
  );
}

export function Topbar() {
  const [searching, setSearching] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card/85 px-4 backdrop-blur sm:h-16 sm:px-6">
      <Logo href="/overview" className="lg:hidden" />

      <SearchBox />

      <div className="ml-auto flex items-center gap-1 max-sm:-mr-2 sm:gap-2">
        <button
          type="button"
          aria-label="Search"
          onClick={() => setSearching(true)}
          className="grid h-11 w-11 place-items-center rounded-lg hover:bg-black/5 sm:hidden"
        >
          <Search className="h-5 w-5" />
        </button>
        <Notifications />
        <Link
          href="/"
          className="hidden items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium text-muted hover:bg-black/[0.03] sm:flex"
        >
          Site <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
      {searching && <SearchScreen onClose={() => setSearching(false)} />}
    </header>
  );
}
