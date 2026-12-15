import Link from 'next/link';
import { Logo } from '@/components/Logo';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-screen place-items-center bg-background px-6">
      <div className="max-w-md text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <p className="mt-10 text-sm font-semibold text-brand">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page could not be found.</h1>
        <p className="mt-3 text-muted">The link may be old, or the page may have moved. The demo is a click away.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/overview" className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110">
            Open the dashboard
          </Link>
          <Link href="/" className="rounded-lg border bg-card px-5 py-2.5 text-sm font-semibold transition hover:bg-black/[0.03]">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
