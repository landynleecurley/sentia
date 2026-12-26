import Link from 'next/link';
import {
  ArrowRight,
  Radio,
  Sparkles,
  Zap,
  Mail,
  MessageSquare,
  Smartphone,
  Phone,
  Globe,
  Star,
  Check,
  TrendingUp,
} from '@/lib/icons';
import { RESPONSES, inRange, nps, csat, sentimentSplit, themeStats, CHANNELS as ALL_CHANNELS } from '@/lib/data';
import { VERTICALS } from '@/lib/verticals';

const CHANNELS = [
  { icon: Mail, label: 'Email' },
  { icon: Globe, label: 'Web' },
  { icon: Smartphone, label: 'In-app' },
  { icon: MessageSquare, label: 'SMS' },
  { icon: Phone, label: 'Contact center' },
  { icon: Star, label: 'Reviews' },
];

// Hero and feature figures come from the demo's own sample data, so the landing
// page and the dashboards always agree.
const LAST_30 = inRange(30);
const HERO = {
  nps: nps(LAST_30),
  csat: csat(LAST_30).toFixed(1),
  responses: LAST_30.length.toLocaleString(),
  split: sentimentSplit(LAST_30),
};
const THEMES = themeStats(LAST_30)
  .slice(0, 4)
  .map((t) => ({
    name: t.theme,
    pct: Math.round((t.count / (LAST_30.length || 1)) * 100),
    tone: t.sentiment >= 55 ? 'pos' : t.sentiment >= 35 ? 'neu' : 'neg',
  }));

const STATS = [
  { n: RESPONSES.length.toLocaleString(), l: 'sample responses over 90 days' },
  { n: '11', l: 'app sections, plus a survey builder' },
  { n: String(ALL_CHANNELS.length), l: 'feedback channels' },
  { n: '0', l: 'API calls: every page is static' },
];

function Sparkline({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 120 32" className="h-8 w-full" preserveAspectRatio="none">
      <polyline
        points="0,24 15,20 30,22 45,14 60,16 75,10 90,12 105,6 120,8"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LandingPage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div className="bg-grid absolute inset-0 opacity-70" aria-hidden />
        <div
          aria-hidden
          className="absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 text-xs font-semibold text-brand shadow-sm">
              <Sparkles className="h-3.5 w-3.5" /> Experience Management Platform
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Every experience,
              <br />
              <span className="text-brand">understood</span> and acted on.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted">
              Sentia captures feedback from every channel, reads it with AI, and routes the moments
              that matter to the right team — so you fix issues before they cost you.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/overview"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-6 max-sm:w-full py-3 text-sm font-semibold text-white transition hover:brightness-110"
              >
                Launch the live demo
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#product"
                className="inline-flex items-center justify-center gap-2 rounded-lg border px-6 max-sm:w-full py-3 text-sm font-semibold transition hover:bg-black/[0.03]"
              >
                See the platform
              </a>
            </div>
            <p className="mt-6 text-xs font-medium uppercase tracking-wider text-subtle">
              No login required · Explore real dashboards
            </p>
          </div>

          {/* Dashboard preview */}
          <div className="animate-rise">
            <div className="rounded-2xl border bg-white p-4 shadow-[0_30px_60px_-25px_rgba(15,23,42,0.35)]">
              <div className="flex items-center justify-between border-b pb-3">
                <span className="text-sm font-semibold">{VERTICALS['clothing-retail'].defaultOrg} · Overview</span>
                <div className="flex gap-1.5">
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                    Last 30 days
                  </span>
                  <span className="rounded-md border px-2 py-0.5 text-[11px] text-muted">All regions</span>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {[
                  { l: 'NPS', v: `${HERO.nps > 0 ? '+' : ''}${HERO.nps}`, c: 'var(--pos)' },
                  { l: 'CSAT', v: HERO.csat, c: 'var(--brand)' },
                  { l: 'Responses', v: HERO.responses, c: 'var(--neu)' },
                ].map((k) => (
                  <div key={k.l} className="rounded-xl border p-3">
                    <p className="text-[11px] uppercase tracking-wide text-muted">{k.l}</p>
                    <p className="mt-0.5 text-2xl font-semibold">{k.v}</p>
                    <Sparkline color={k.c} />
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-xl border p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Sentiment</span>
                  <span className="text-muted">last 30 days</span>
                </div>
                <div className="mt-2 flex h-3 overflow-hidden rounded-full">
                  <div className="bg-pos" style={{ width: `${HERO.split.positive}%` }} />
                  <div className="bg-neu" style={{ width: `${HERO.split.neutral}%` }} />
                  <div className="bg-neg" style={{ width: `${HERO.split.negative}%` }} />
                </div>
                <div className="mt-2 flex gap-4 text-[11px] text-muted">
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-pos" />Positive {HERO.split.positive}%</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-neu" />Neutral {HERO.split.neutral}%</span>
                  <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-neg" />Negative {HERO.split.negative}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section id="industries" className="scroll-mt-16 border-b bg-white py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-subtle">
            One demo, three industries. Switch between them in Settings
          </p>
          <div className="mx-auto mt-5 grid max-w-3xl gap-3 sm:grid-cols-3">
            {Object.values(VERTICALS).map((v) => (
              <Link
                key={v.id}
                href="/settings"
                className="rounded-xl border px-4 py-3 text-center transition hover:border-brand/40 hover:bg-brand-soft/40"
              >
                <p className="font-semibold">{v.defaultOrg}</p>
                <p className="text-xs text-muted">{v.name}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="product" className="scroll-mt-16 mx-auto max-w-7xl space-y-20 px-4 py-20 sm:px-6">
        {/* Listen */}
        <Feature
          eyebrow="Listen"
          icon={Radio}
          title="Capture every signal, everywhere."
          body="Surveys, website and in-app intercepts, SMS, email, contact-center calls, app-store and social reviews — every piece of feedback lands in one system of record, tagged and ready."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CHANNELS.map((c) => (
              <div key={c.label} className="flex items-center gap-2.5 rounded-xl border bg-white p-3">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-brand">
                  <c.icon className="h-4 w-4" />
                </span>
                <span className="text-sm font-medium">{c.label}</span>
              </div>
            ))}
          </div>
        </Feature>

        {/* Understand */}
        <Feature
          eyebrow="Understand"
          icon={Sparkles}
          title="AI that reads between the lines."
          body="Sentia scores sentiment, effort and intent, then groups open-text comments into the themes driving your scores — so you know what to fix, not just how you rank."
          reverse
        >
          <div className="rounded-2xl border bg-white p-5">
            <p className="text-sm font-semibold">Top themes, last 30 days</p>
            <p className="text-xs text-muted">Share of responses mentioning each theme</p>
            <div className="mt-4 space-y-3">
              {THEMES.map((t) => (
                <div key={t.name}>
                  <div className="flex justify-between text-sm">
                    <span>{t.name}</span>
                    <span className="text-muted">{t.pct}%</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full ${t.tone === 'pos' ? 'bg-pos' : t.tone === 'neg' ? 'bg-neg' : 'bg-neu'}`}
                      style={{ width: `${Math.min(100, t.pct * 3)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Feature>

        {/* Act */}
        <Feature
          eyebrow="Act"
          icon={Zap}
          title="Close the loop before they churn."
          body="Low scores and red-flag comments trigger smart alerts that route to the right owner with full context. Track every case to resolution with SLAs — turn detractors into promoters."
        >
          <div className="rounded-2xl border bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-neg/10 px-2.5 py-1 text-xs font-semibold text-neg">
                Detractor alert
              </span>
              <span className="text-xs text-muted">NPS 2 · SMS</span>
            </div>
            <p className="mt-3 text-sm text-foreground">
              “Third time my order was late and no one followed up. About done with you.”
            </p>
            <div className="mt-4 flex items-center justify-between border-t pt-3">
              <span className="flex items-center gap-2 text-sm">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                  MR
                </span>
                Assigned to M. Reyes
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-pos/10 px-3 py-1.5 text-xs font-semibold text-pos">
                <Check className="h-3.5 w-3.5" /> Resolved · 3h
              </span>
            </div>
          </div>
        </Feature>
      </section>

      {/* Under the hood */}
      <section id="built" className="scroll-mt-16 border-y bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-14 text-center sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight">Under the hood</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted">
            Next.js 16, React 19, TypeScript and Tailwind. The dataset is generated from a fixed
            seed, so every chart, quote and count is reproducible and traces back to a real row.
          </p>
        </div>
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.l} className="text-center">
              <div className="text-4xl font-semibold tracking-tight text-brand">{s.n}</div>
              <div className="mt-1 text-sm text-muted">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section id="demo" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-sidebar px-6 py-16 text-center text-white">
          <div aria-hidden className="absolute inset-0 bg-grid opacity-20" />
          <div className="relative">
            <TrendingUp className="mx-auto h-10 w-10 text-brand" />
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Hear what your customers really think.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-white/60">
              Jump straight into a live demo workspace — real dashboards, real feedback, no signup.
            </p>
            <Link
              href="/overview"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-brand px-8 py-3.5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              Launch the demo <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Feature({
  eyebrow,
  icon: Icon,
  title,
  body,
  children,
  reverse,
}: {
  eyebrow: string;
  icon: typeof Radio;
  title: string;
  body: string;
  children: React.ReactNode;
  reverse?: boolean;
}) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <div className={reverse ? 'lg:order-2' : ''}>
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
          <Icon className="h-4 w-4" /> {eyebrow}
        </span>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
        <p className="mt-4 text-lg text-muted">{body}</p>
      </div>
      <div className={reverse ? 'lg:order-1' : ''}>{children}</div>
    </div>
  );
}
