import Link from 'next/link';
import { Logo } from '@/components/Logo';

const NAV = [
  { label: 'Platform', href: '#product' },
  { label: 'Industries', href: '#industries' },
  { label: 'Under the hood', href: '#built' },
];

const REPO = 'https://github.com/landynleecurley/sentia';
const PORTFOLIO = 'https://www.landyncurley.com';

const FOOTER: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Explore the demo',
    links: [
      { label: 'Overview', href: '/overview' },
      { label: 'Feedback', href: '/feedback' },
      { label: 'Text Analytics', href: '/themes' },
      { label: 'Cases', href: '/cases' },
      { label: 'Customers', href: '/customers' },
    ],
  },
  {
    title: 'Analyze',
    links: [
      { label: 'Key drivers', href: '/drivers' },
      { label: 'Journey', href: '/journey' },
      { label: 'At-risk accounts', href: '/at-risk' },
      { label: 'Employee experience', href: '/employees' },
      { label: 'Programs', href: '/programs' },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'Source on GitHub', href: REPO },
      { label: 'Built by Landyn Curley', href: PORTFOLIO },
      { label: 'Survey builder', href: '/programs/new' },
      { label: 'Brand voice settings', href: '/settings' },
    ],
  },
];

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith('http') ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className="transition hover:text-white">
      {children}
    </a>
  ) : (
    <Link href={href} className="transition hover:text-white">
      {children}
    </Link>
  );
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-foreground">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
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
            <a
              href={REPO}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden text-sm font-medium text-muted transition hover:text-foreground sm:inline"
            >
              GitHub
            </a>
            <Link
              href="/overview"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Launch demo
            </Link>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>

      <footer className="bg-sidebar text-white/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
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
                    <li key={l.label}>
                      <FooterLink href={l.href}>{l.label}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-sidebar-line pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span>
              © {new Date().getFullYear()} Sentia, a portfolio project. The brand, companies and data are
              fictional.
            </span>
            <div className="flex gap-4">
              <FooterLink href={REPO}>GitHub</FooterLink>
              <FooterLink href={PORTFOLIO}>landyncurley.com</FooterLink>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
