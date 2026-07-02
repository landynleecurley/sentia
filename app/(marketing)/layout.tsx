import Link from 'next/link';
import { Logo } from '@/components/Logo';

const NAV = [
  { label: 'Product', href: '#product' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Resources', href: '#resources' },
];

const FOOTER = [
  { title: 'Platform', links: ['Listen', 'Analyze', 'Act', 'Integrations', 'Security'] },
  { title: 'Solutions', links: ['Customer XM', 'Employee XM', 'Digital XM', 'Contact Center', 'Retail'] },
  { title: 'Company', links: ['About', 'Customers', 'Careers', 'Newsroom', 'Contact'] },
  { title: 'Resources', links: ['Blog', 'Guides', 'Webinars', 'Help center', 'API docs'] },
];

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-foreground">
      <header className="sticky top-0 z-40 border-b bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Logo />
            <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
              {NAV.map((n) => (
                <a key={n.label} href={n.href} className="transition hover:text-foreground">
                  {n.label}
                </a>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/overview"
              className="hidden text-sm font-medium text-muted transition hover:text-foreground sm:inline"
            >
              Sign in
            </Link>
            <Link
              href="/overview"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Launch demo
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-sidebar text-white/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
            <div>
              <Logo className="text-white" />
              <p className="mt-4 max-w-xs text-sm">
                The experience management platform. Capture every signal, understand it, and act
                before it churns.
              </p>
            </div>
            {FOOTER.map((col) => (
              <div key={col.title}>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  {col.title}
                </h4>
                <ul className="mt-3 space-y-2 text-sm">
                  {col.links.map((l) => (
                    <li key={l}>
                      <a href="#" className="transition hover:text-white">
                        {l}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-sidebar-line pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Sentia. A portfolio demo — original brand.</span>
            <div className="flex gap-4">
              <a href="#" className="hover:text-white">Privacy</a>
              <a href="#" className="hover:text-white">Terms</a>
              <a href="#" className="hover:text-white">Status</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
