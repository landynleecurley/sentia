'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  MessagesSquare,
  Users,
  Sparkles,
  ChartColumn,
  Route,
  ShieldAlert,
  UserMinus,
  Inbox,
  ClipboardList,
  Settings,
} from '@/lib/icons';
import { Logo } from '@/components/Logo';
import { useVertical } from '@/lib/vertical-context';

export const NAV = [
  { href: '/overview', label: 'Overview', icon: LayoutDashboard },
  { href: '/feedback', label: 'Feedback', icon: MessagesSquare },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/themes', label: 'Text Analytics', icon: Sparkles },
  { href: '/drivers', label: 'Drivers', icon: ChartColumn },
  { href: '/journey', label: 'Journey', icon: Route },
  { href: '/at-risk', label: 'At-risk', icon: ShieldAlert },
  { href: '/employees', label: 'Employees', icon: UserMinus },
  { href: '/cases', label: 'Cases', icon: Inbox },
  { href: '/programs', label: 'Programs', icon: ClipboardList },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname() ?? '';
  const { orgName } = useVertical();
  return (
    <div className="flex h-full flex-col bg-sidebar text-slate-300">
      <div className="flex h-16 shrink-0 items-center border-b border-sidebar-line px-5">
        <Logo href="/overview" className="text-white" />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV.map((n) => {
          const active = path === n.href || path.startsWith(`${n.href}/`);
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active ? 'bg-brand text-white shadow-sm' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <n.icon className="h-[18px] w-[18px] shrink-0" />
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-line p-3">
        <Link
          href="/settings"
          onClick={onNavigate}
          aria-current={path === '/settings' ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            path === '/settings' || path.startsWith('/settings/')
              ? 'bg-brand text-white shadow-sm'
              : 'text-slate-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <Settings className="h-[18px] w-[18px] shrink-0" /> Settings
        </Link>
        <div className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-white">
            AR
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">Avery Rowe</p>
            <p className="truncate text-xs text-slate-500">{orgName} · Admin</p>
          </div>
        </div>
      </div>
    </div>
  );
}
