'use client';

import { useState } from 'react';
import { Search, ChevronRight, X, Flag, Reply, Tag, CheckCircle2, Sparkles } from 'lucide-react';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import {
  RESPONSES,
  CHANNELS,
  SEGMENTS,
  scoreLabel,
  relativeTime,
  type Response,
  type Sentiment,
} from '@/lib/data';

const initials = (name: string) => name.split(' ').slice(0, 2).map((w) => w[0]).join('');

const SENT_FILTERS: { v: 'all' | Sentiment; l: string }[] = [
  { v: 'all', l: 'All' },
  { v: 'positive', l: 'Positive' },
  { v: 'neutral', l: 'Neutral' },
  { v: 'negative', l: 'Negative' },
];

export default function FeedbackPage() {
  const [q, setQ] = useState('');
  const [sentiment, setSentiment] = useState<'all' | Sentiment>('all');
  const [channel, setChannel] = useState('all');
  const [segment, setSegment] = useState('all');
  const [active, setActive] = useState<Response | null>(null);

  const rows = RESPONSES.filter(
    (r) =>
      (sentiment === 'all' || r.sentiment === sentiment) &&
      (channel === 'all' || r.channel === channel) &&
      (segment === 'all' || r.segment === segment) &&
      (!q || `${r.customer} ${r.verbatim} ${r.themes.join(' ')}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div>
      <PageHead
        title="Feedback"
        subtitle="Every response, across every channel."
        actions={<span className="text-sm text-muted">{rows.length} responses</span>}
      />

      {/* Filters */}
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search verbatims, names, themes…"
            className="w-full rounded-lg border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-brand"
          />
        </div>
        <div className="flex rounded-lg border bg-background p-0.5">
          {SENT_FILTERS.map((s) => (
            <button
              key={s.v}
              onClick={() => setSentiment(s.v)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                sentiment === s.v ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
              }`}
            >
              {s.l}
            </button>
          ))}
        </div>
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className="rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-brand">
          <option value="all">All channels</option>
          {CHANNELS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={segment} onChange={(e) => setSegment(e.target.value)} className="rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-brand">
          <option value="all">All segments</option>
          {SEGMENTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Card>

      {/* List */}
      <Card>
        {rows.length === 0 ? (
          <div className="grid place-items-center py-24 text-sm text-muted">No responses match your filters.</div>
        ) : (
          <div className="divide-y">
            {rows.map((r) => (
              <button
                key={r.id}
                onClick={() => setActive(r)}
                className="flex w-full items-start gap-4 p-4 text-left transition hover:bg-black/[0.015]"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                  {initials(r.customer)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{r.customer}</span>
                    <SentimentTag sentiment={r.sentiment} />
                    <span className="text-xs text-muted">
                      {scoreLabel(r)} · {r.channel} · {r.segment} · {relativeTime(r.daysAgo)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-foreground">“{r.verbatim}”</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {r.themes.map((t) => (
                      <span key={t} className="rounded-md bg-background px-2 py-0.5 text-[11px] text-muted">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-subtle" />
              </button>
            ))}
          </div>
        )}
      </Card>

      {active && <DetailDrawer response={active} onClose={() => setActive(null)} />}
    </div>
  );
}

function DetailDrawer({ response: r, onClose }: { response: Response; onClose: () => void }) {
  const [caseId, setCaseId] = useState<string | null>(null);
  const effort = r.sentiment === 'negative' ? 'High' : r.sentiment === 'neutral' ? 'Medium' : 'Low';
  const intent = r.sentiment === 'negative' ? 'Churn risk' : r.sentiment === 'positive' ? 'Advocate' : 'Neutral';

  return (
    <div className="fixed inset-0 z-50">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-card shadow-2xl">
        <div className="flex h-16 shrink-0 items-center justify-between border-b px-5">
          <h2 className="font-semibold">Response detail</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1 hover:bg-black/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand">
              {initials(r.customer)}
            </span>
            <div>
              <p className="font-medium">{r.customer}</p>
              <p className="text-xs text-muted">
                {r.channel} · {r.segment} · {relativeTime(r.daysAgo)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <span className="rounded-lg bg-background px-3 py-1.5 text-sm font-semibold">{scoreLabel(r)}</span>
            <SentimentTag sentiment={r.sentiment} />
            <span className="rounded-lg bg-background px-3 py-1.5 text-xs text-muted">{r.program}</span>
          </div>

          <blockquote className="mt-4 rounded-xl border bg-background p-4 text-[15px] leading-relaxed">
            “{r.verbatim}”
          </blockquote>

          <div className="mt-5">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
              <Sparkles className="h-3.5 w-3.5 text-brand" /> AI analysis
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { l: 'Sentiment', v: r.sentiment[0].toUpperCase() + r.sentiment.slice(1) },
                { l: 'Effort', v: effort },
                { l: 'Intent', v: intent },
              ].map((x) => (
                <div key={x.l} className="rounded-lg border p-2.5">
                  <p className="text-[11px] uppercase tracking-wide text-muted">{x.l}</p>
                  <p className="mt-0.5 text-sm font-semibold">{x.v}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Themes</p>
            <div className="flex flex-wrap gap-1.5">
              {r.themes.map((t) => (
                <span key={t} className="rounded-md bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">
                  {t}
                </span>
              ))}
            </div>
          </div>

          {caseId && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-pos/30 bg-pos/5 p-3 text-sm">
              <CheckCircle2 className="h-5 w-5 text-pos" />
              <span>
                Case <span className="font-semibold">{caseId}</span> created and assigned to M. Reyes.
              </span>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t p-4">
          {caseId ? (
            <button onClick={onClose} className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white hover:brightness-110">
              Done
            </button>
          ) : (
            <div className="flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold hover:bg-black/[0.03]">
                <Reply className="h-4 w-4" /> Reply
              </button>
              <button className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border hover:bg-black/[0.03]" aria-label="Tag">
                <Tag className="h-4 w-4" />
              </button>
              <button
                onClick={() => setCaseId(`C-${4800 + Math.floor(Number(r.id.slice(1)) % 200)}`)}
                className="flex flex-[2] items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Flag className="h-4 w-4" /> Create case
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
