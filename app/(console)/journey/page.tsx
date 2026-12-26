'use client';

import { useMemo, useState } from 'react';
import { ChevronRight, Route, TrendingUp, AlertTriangle, Sparkles } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentBar, SentimentTag } from '@/components/console/ui';
import { Sparkline } from '@/components/charts';
import { ReviewMark } from '@/components/console/ReviewMark';
import { RESPONSES, SEGMENTS, relativeTime, scoreLabel, type Response } from '@/lib/data';
import { journeyStages, stageResponses, stageSeries, type Health } from '@/lib/journey';
import { useVertical } from '@/lib/vertical-context';
import { SourceLabel } from '@/components/console/SourceLabel';

const RANGES = [
  { d: 7, l: '7d' },
  { d: 30, l: '30d' },
  { d: 90, l: '90d' },
];

const HEALTH: Record<Health, { label: string; dot: string; text: string; soft: string; ring: string }> = {
  strong: { label: 'Healthy', dot: 'bg-pos', text: 'text-pos-ink', soft: 'bg-pos/10', ring: 'ring-pos/40' },
  watch: { label: 'Watch', dot: 'bg-neu', text: 'text-neu-ink', soft: 'bg-neu/10', ring: 'ring-neu/40' },
  risk: { label: 'At risk', dot: 'bg-neg', text: 'text-neg-ink', soft: 'bg-neg/10', ring: 'ring-neg/40' },
};

const SCORING_NOTE =
  'Scores average every survey on a 0–10 scale, so the NPS-style figure per stage counts all surveys and differs from the NPS-survey score on Overview. Healthy: average 7.5+ and under 15% negative. Watch: 6+ and under 30% negative. At risk: below that.';

export default function JourneyPage() {
  const { vertical } = useVertical();
  const jstages = vertical.journeyStages;
  const [segment, setSegment] = useState('All');
  const [range, setRange] = useState(90);
  const rows = useMemo(
    () => RESPONSES.filter((r) => (segment === 'All' || r.segment === segment) && r.daysAgo < range),
    [segment, range],
  );
  const stages = useMemo(() => journeyStages(rows, jstages), [rows, jstages]);
  const total = stages.reduce((s, x) => s + x.count, 0);
  const journeyScore = Math.round((stages.reduce((s, x) => s + x.score * x.count, 0) / (total || 1)) * 10) / 10;
  const strongest = [...stages].sort((a, b) => b.score - a.score)[0];
  const friction = [...stages].sort((a, b) => a.score - b.score)[0];
  const spread = Math.round((strongest.score - friction.score) * 10) / 10;
  const close = spread < 0.5;

  const [selKey, setSelKey] = useState(friction.key);
  // The vertical (and thus its stage keys) can change; fall back to the friction
  // stage if the current selection no longer exists.
  const activeKey = stages.some((s) => s.key === selKey) ? selKey : friction.key;
  const sel = stages.find((s) => s.key === activeKey) ?? stages[0];

  const quotes = useMemo(() => {
    const order = { negative: 0, neutral: 1, positive: 2 } as const;
    const seen = new Set<string>();
    return [...stageResponses(activeKey, rows, jstages)]
      .sort((a, b) => order[a.sentiment] - order[b.sentiment] || a.daysAgo - b.daysAgo)
      .filter((r) => (seen.has(r.verbatim) ? false : seen.add(r.verbatim)))
      .slice(0, 4);
  }, [activeKey, rows, jstages]);

  return (
    <div>
      <PageHead
        title="Journey Analytics"
        subtitle={`Experience health across the customer journey, last ${range} days. Each response sits in one stage, by its main theme.`}
        actions={
          <>
            <div className="flex rounded-lg border bg-card p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r.d}
                  onClick={() => setRange(r.d)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    range === r.d ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
                  }`}
                >
                  {r.l}
                </button>
              ))}
            </div>
            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className="rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-brand"
            >
              <option value="All">All segments</option>
              {SEGMENTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </>
        }
      />

      {/* Summary */}
      <div className="stat-list mb-4 grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
            <Route className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold">
              {journeyScore}
              <span className="text-sm font-normal text-muted">/10</span>
            </p>
            <p className="text-xs text-muted">Journey score · {total.toLocaleString()} responses</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-pos/10 text-pos-ink">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold">{strongest.label}</p>
            <p className="text-xs text-muted">
              Strongest stage · {strongest.score}/10{close && ` · only ${spread} pts above the weakest`}
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-neg/10 text-neg-ink">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold">{friction.label}</p>
            <p className="text-xs text-muted">
              {close ? 'Lowest-scoring stage' : 'Biggest friction'} · {friction.score}/10
            </p>
          </div>
        </Card>
      </div>
      <p className="mb-4 text-xs text-muted max-sm:hidden">{SCORING_NOTE}</p>
      <details className="mb-4 text-xs text-muted sm:hidden">
        <summary className="py-2 font-medium text-brand">How stages are scored</summary>
        {SCORING_NOTE}
      </details>

      {/* Journey ribbon */}
      <Card className="mb-4 snap-x scroll-px-4 overflow-x-auto p-4">
        <div className="flex min-w-max items-stretch gap-1">
          {stages.map((s, i) => {
            const h = HEALTH[s.health];
            const isSel = s.key === activeKey;
            const isFriction = s.key === friction.key;
            return (
              <div key={s.key} className="flex snap-start items-center gap-1">
                <button
                  onClick={() => setSelKey(s.key)}
                  aria-pressed={isSel}
                  className={`w-44 rounded-xl border p-4 text-left transition ${
                    isSel ? 'border-brand ring-2 ring-brand/30' : `hover:border-brand/40 ring-1 ${h.ring}`
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Stage {i + 1}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-medium">
                      <span className={`h-2 w-2 rounded-full ${h.dot}`} /> <span className={h.text}>{h.label}</span>
                    </span>
                  </div>
                  <p className="mt-1 font-semibold">{s.label}</p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight">
                    {s.count > 0 ? s.score : '—'}
                    <span className="text-xs font-normal text-muted">/10</span>
                  </p>
                  <div className="mt-2">
                    <SentimentBar positive={s.posPct} neutral={s.neuPct} negative={s.negPct} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                    <span>{s.count} responses</span>
                    <span className={s.nps >= 0 ? 'text-pos-ink' : 'text-neg-ink'}>
                      NPS-style {s.nps > 0 ? `+${s.nps}` : s.nps}
                    </span>
                  </div>
                  {isFriction && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-neg/10 px-1.5 py-0.5 text-[10px] font-semibold text-neg-ink">
                      <AlertTriangle className="h-3 w-3" /> Friction point
                    </span>
                  )}
                </button>
                {i < stages.length - 1 && <ChevronRight className="h-5 w-5 shrink-0 text-subtle" />}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Selected stage detail */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{sel.label}</h2>
              <p className="text-sm text-muted">{sel.blurb}</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${HEALTH[sel.health].soft} ${HEALTH[sel.health].text}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${HEALTH[sel.health].dot}`} /> {HEALTH[sel.health].label}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg border p-3">
              <p className="text-2xl font-semibold">{sel.score}</p>
              <p className="text-xs text-muted">Avg score</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className={`text-2xl font-semibold ${sel.nps >= 0 ? 'text-pos-ink' : 'text-neg-ink'}`}>
                {sel.nps > 0 ? `+${sel.nps}` : sel.nps}
              </p>
              <p className="text-xs text-muted">NPS</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-2xl font-semibold text-neg-ink">{sel.negPct}%</p>
              <p className="text-xs text-muted">Negative</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
              <span>Sentiment mix</span>
              <span>{sel.count} responses</span>
            </div>
            <SentimentBar positive={sel.posPct} neutral={sel.neuPct} negative={sel.negPct} className="h-2.5" />
            <div className="mt-1.5 flex justify-between text-[11px] text-muted">
              <span>{sel.posPct}% positive</span>
              <span>{sel.neuPct}% neutral</span>
              <span>{sel.negPct}% negative</span>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-xs text-muted">
              <span>Volume trend</span>
              <span>last 90 days</span>
            </div>
            <Sparkline values={stageSeries(activeKey, rows, jstages, range)} color="var(--brand)" className="h-10 w-full" />
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Themes in this stage</p>
            <div className="space-y-2">
              {sel.topThemes.map((t) => {
                const pct = Math.round((t.count / (sel.count || 1)) * 100);
                return (
                  <div key={t.theme}>
                    <div className="mb-0.5 flex items-center justify-between text-sm">
                      <span>{t.theme}</span>
                      <span className="text-muted">{t.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center gap-1.5 border-b p-4">
            <Sparkles className="h-4 w-4 text-brand" />
            <h3 className="font-semibold">What customers say at {sel.label}</h3>
          </div>
          <div className="divide-y">
            {quotes.map((r: Response) => (
              <div key={r.id} className="flex items-start gap-3 p-4">
                <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} segment={r.segment} sources={vertical} className="h-8 w-8" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">“{r.verbatim}”</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <SentimentTag sentiment={r.sentiment} />
                    <span className="text-xs text-muted">
                      {r.customer} · {scoreLabel(r)} · <SourceLabel r={r} /> · {relativeTime(r.daysAgo)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
