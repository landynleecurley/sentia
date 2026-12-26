'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ExternalLink, MoreHorizontal, Settings } from '@/lib/icons';
import { NAV } from '@/components/console/Sidebar';
import { Sheet } from '@/components/console/Sheet';
import { useVertical } from '@/lib/vertical-context';

const TAB_HREFS = ['/overview', '/feedback', '/cases', '/customers'];
const TABS = TAB_HREFS.map((href) => NAV.find((n) => n.href === href)!);
const MORE = [...NAV.filter((n) => !TAB_HREFS.includes(n.href)), { href: '/settings', label: 'Settings', icon: Settings }];

/** Navigation below lg: the four everyday screens, and the rest under More. */
export function TabBar() {
  const path = usePathname() ?? '';
  const { orgName } = useVertical();
  const [more, setMore] = useState(false);
  const isActive = (href: string) => path === href || path.startsWith(`${href}/`);
  const inMore = MORE.some((n) => isActive(n.href));
  // A response has its own action bar in this spot on phones.
  const onResponse = path.startsWith('/feedback/');
  const tab = (active: boolean) =>
    `flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? 'text-brand' : 'text-muted'}`;

  return (
    <>
      <nav
        aria-label="Main"
        className={`fixed inset-x-0 bottom-0 z-40 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden ${onResponse ? 'max-sm:hidden' : ''}`}
      >
        {TABS.map((n) => (
          <Link key={n.href} href={n.href} aria-current={isActive(n.href) ? 'page' : undefined} className={tab(isActive(n.href))}>
            <n.icon className="h-5 w-5" />
            {n.label}
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" aria-expanded={more} onClick={() => setMore(true)} className={tab(inMore)}>
          <MoreHorizontal className="h-5 w-5" />
          More
        </button>
      </nav>
      {more && (
        <Sheet title="More" onClose={() => setMore(false)}>
          <nav aria-label="More screens" className="grid grid-cols-2 gap-2 p-4">
            {MORE.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setMore(false)}
                aria-current={isActive(n.href) ? 'page' : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-lg border px-3 text-sm font-medium ${
                  isActive(n.href) ? 'border-brand bg-brand-soft text-brand' : ''
                }`}
              >
                <n.icon className="h-5 w-5 shrink-0 opacity-70" />
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 border-t px-4 py-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">AR</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">Avery Rowe</p>
              <p className="truncate text-xs text-muted">{orgName} · Admin</p>
            </div>
            <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted">
              Site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Sheet>
      )}
    </>
  );
}
