'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  MessagesSquare,
  Inbox,
  CornerUpLeft,
  CheckCircle2,
  Mail,
  Globe,
  DollarSign,
} from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import { ReviewMark } from '@/components/console/ReviewMark';
import { SEGMENTS, type Sentiment } from '@/lib/data';
import { useVertical } from '@/lib/vertical-context';
import { customers, timeline, type TimelineEvent } from '@/lib/customers';
import { SourceLabel } from '@/components/console/SourceLabel';

type SortKey = 'interactions' | 'arr' | 'negatives' | 'recent';

const money = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`);

const EVENT: Record<TimelineEvent['kind'], { icon: typeof Inbox; ring: string; text: string }> = {
  response: { icon: MessagesSquare, ring: 'bg-brand-soft', text: 'text-brand' },
  case: { icon: Inbox, ring: 'bg-neu/10', text: 'text-neu-ink' },
  reply: { icon: CornerUpLeft, ring: 'bg-brand', text: 'text-white' },
  resolved: { icon: CheckCircle2, ring: 'bg-pos/10', text: 'text-pos-ink' },
};

const ALL_CUSTOMERS = customers();

// Deep-link support: /customers?c=<name> (from the At-risk table, search and alerts).
export default function CustomersPage() {
  return (
    <Suspense fallback={<CustomersView initial={ALL_CUSTOMERS[0]?.name ?? ''} />}>
      <CustomersWithParam />
    </Suspense>
  );
}

function CustomersWithParam() {
  const c = useSearchParams().get('c');
  const initial = c && ALL_CUSTOMERS.some((x) => x.name === c) ? c : (ALL_CUSTOMERS[0]?.name ?? '');
  return <CustomersView key={initial} initial={initial} />;
}

function CustomersView({ initial }: { initial: string }) {
  const { vertical } = useVertical();
  const all = ALL_CUSTOMERS;
  const [q, setQ] = useState('');
  const [segment, setSegment] = useState('All');
  const [sentiment, setSentiment] = useState<'all' | Sentiment>('all');
  const [sort, setSort] = useState<SortKey>('interactions');
  const [selName, setSelName] = useState(initial);

  const list = useMemo(() => {
    const rows = all.filter(
      (c) =>
        c.name.toLowerCase().includes(q.toLowerCase()) &&
        (segment === 'All' || c.segment === segment) &&
        (sentiment === 'all' || c.sentiment === sentiment),
    );
    return [...rows]
      .sort((a, b) =>
        sort === 'arr'
          ? b.arr - a.arr
          : sort === 'negatives'
            ? b.negatives - a.negatives || b.count - a.count
            : sort === 'recent'
              ? a.latest.daysAgo - b.latest.daysAgo
              : b.count - a.count,
      )
      .slice(0, 60);
  }, [all, q, segment, sentiment, sort]);

  const sel = all.find((c) => c.name === selName) ?? all[0];
  const events = useMemo(() => (sel ? timeline(sel) : []), [sel]);

  return (
    <div>
      <PageHead
        title="Customers"
        subtitle="A unified profile for every customer — every interaction stitched into one timeline."
      />

      <Card className="mb-4 flex flex-wrap items-end gap-3 p-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Region
          <select
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className="rounded-lg border bg-card px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          >
            <option value="All">All regions</option>
            {SEGMENTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Sentiment
          <select
            value={sentiment}
            onChange={(e) => setSentiment(e.target.value as 'all' | Sentiment)}
            className="rounded-lg border bg-card px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          >
            <option value="all">All</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Sort by
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-lg border bg-card px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          >
            <option value="interactions">Most interactions</option>
            <option value="arr">Highest ARR</option>
            <option value="negatives">Most at-risk</option>
            <option value="recent">Most recent</option>
          </select>
        </label>
        <span className="ml-auto text-sm text-muted">{list.length} customers</span>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* List */}
        <Card className="flex h-fit flex-col overflow-hidden">
          <div className="border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search customers…"
                className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
              />
            </div>
          </div>
          <div className="max-h-[70vh] divide-y overflow-y-auto">
            {list.map((c) => (
              <button
                key={c.name}
                onClick={() => setSelName(c.name)}
                className={`flex w-full items-center gap-3 p-3 text-left transition ${
                  c.name === sel?.name ? 'bg-brand-soft' : 'hover:bg-black/[0.015]'
                }`}
              >
                <ReviewMark sentiment={c.sentiment} channel={c.latest.channel} program={c.latest.program} id={c.latest.id} segment={c.latest.segment} sources={vertical} className="h-8 w-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="truncate text-xs text-muted">
                    {c.segment} · {c.count} interaction{c.count === 1 ? '' : 's'}
                  </p>
                </div>
                {c.negatives > 0 && (
                  <span className="shrink-0 rounded-md bg-neg/10 px-1.5 py-0.5 text-[11px] font-semibold text-neg-ink">
                    {c.negatives} neg
                  </span>
                )}
              </button>
            ))}
          </div>
        </Card>

        {/* Profile */}
        {sel && (
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <ReviewMark sentiment={sel.sentiment} channel={sel.latest.channel} program={sel.latest.program} id={sel.latest.id} segment={sel.latest.segment} sources={vertical} className="h-12 w-12" />
                  <div>
                    <h2 className="text-xl font-semibold">{sel.name}</h2>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5" /> {sel.segment} · {sel.country}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" /> {sel.email}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-soft px-3 py-1.5 text-sm font-semibold text-brand">
                  <DollarSign className="h-4 w-4" /> {money(sel.arr)} ARR
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { l: 'Interactions', v: String(sel.count) },
                  { l: 'Lifetime score', v: `${sel.scoreAvg}/10` },
                  { l: 'NPS', v: sel.nps > 0 ? `+${sel.nps}` : `${sel.nps}`, c: sel.nps >= 0 ? 'text-pos-ink' : 'text-neg-ink' },
                  { l: 'Negative', v: String(sel.negatives), c: sel.negatives > 0 ? 'text-neg-ink' : undefined },
                ].map((x) => (
                  <div key={x.l} className="rounded-lg border p-3 text-center">
                    <p className={`text-2xl font-semibold ${x.c ?? ''}`}>{x.v}</p>
                    <p className="text-xs text-muted">{x.l}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="mb-4 font-semibold">Experience timeline</h3>
              <ol className="relative space-y-5 border-l pl-6">
                {events.map((e) => {
                  const cfg = EVENT[e.kind];
                  return (
                    <li key={e.id} className="relative">
                      <span
                        className={`absolute -left-[31px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-card ${cfg.ring} ${cfg.text}`}
                      >
                        <cfg.icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">{e.title}</p>
                        {e.kind === 'response' && <SentimentTag sentiment={e.response.sentiment} />}
                        <span className="text-xs text-muted">
                          <SourceLabel r={e.response} /> · {e.when}
                        </span>
                      </div>
                      {e.detail && (
                        <p className={`mt-0.5 text-sm ${e.kind === 'response' ? 'text-foreground' : 'text-muted'}`}>
                          {e.detail}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
