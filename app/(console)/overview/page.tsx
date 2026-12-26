'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PageHead } from '@/components/console/PageHead';
import { Target } from '@/lib/icons';
import { Card, Delta, SentimentTag } from '@/components/console/ui';
import { AreaLine, Donut, Gauge, Sparkline } from '@/components/charts';
import { BENCHMARKS, frac, percentile, vsIndustry, beating, ordinal } from '@/lib/benchmarks';
import { useVertical } from '@/lib/vertical-context';
import {
  inRange,
  priorRange,
  nps,
  csat,
  ces,
  sentimentSplit,
  responseRate,
  npsTrend,
  channelCounts,
  themeStats,
  scoreLabel,
  relativeTime,
  SEGMENTS,
  type Response,
} from '@/lib/data';
import { SourceLabel } from '@/components/console/SourceLabel';

const RANGES = [
  { d: 7, l: '7d' },
  { d: 30, l: '30d' },
  { d: 90, l: '90d' },
];

const initials = (name: string) =>
  name.split(' ').slice(0, 2).map((w) => w[0]).join('');

export default function OverviewPage() {
  const [range, setRange] = useState(30);
  const [segment, setSegment] = useState('All');

  const cur = inRange(range, segment);
  const prev = priorRange(range, segment);

  const bucket = (rs: Response[], reducer: (b: Response[]) => number, points = 8) => {
    const span = Math.max(1, Math.ceil(range / points));
    const out: number[] = [];
    for (let p = points - 1; p >= 0; p--) {
      out.push(reducer(rs.filter((r) => r.daysAgo >= p * span && r.daysAgo < (p + 1) * span)));
    }
    return out;
  };

  const npsNow = nps(cur);
  const csatNow = csat(cur);
  const cesNow = ces(cur);
  const sent = sentimentSplit(cur);
  const rate = responseRate(cur);
  const trend = npsTrend(cur, 8);
  const channels = channelCounts(cur);
  const themes = themeStats(cur).slice(0, 6);
  const alerts = cur.filter((r) => r.sentiment === 'negative').slice(0, 5);
  const maxTheme = Math.max(...themes.map((t) => t.count), 1);
  const maxChan = Math.max(...channels.map((c) => c.count), 1);
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const n = {
    NPS: cur.filter((r) => r.metric === 'NPS').length,
    CSAT: cur.filter((r) => r.metric === 'CSAT').length,
    CES: cur.filter((r) => r.metric === 'CES').length,
  };
  const scope = `Last ${range} days · ${segment === 'All' ? 'all segments' : segment}`;

  return (
    <div>
      <PageHead
        title="Experience Overview"
        subtitle={`${scope} · ${cur.length.toLocaleString()} responses`}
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

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card className="p-4 max-sm:col-span-2 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">Net Promoter Score</span>
            <Delta value={npsNow - nps(prev)} />
          </div>
          <div className="mt-1 grid place-items-center">
            <Gauge value={npsNow} size={168} />
          </div>
          <SampleNote n={n.NPS} />
        </Card>

        <Kpi label="CSAT" value={csatNow.toFixed(1)} unit="/5" delta={r1(csatNow - csat(prev))} color="var(--brand)" series={bucket(cur, csat)} sample={n.CSAT} />
        <Kpi
          label="Customer Effort"
          value={cesNow.toFixed(1)}
          unit="/7"
          delta={r1(cesNow - ces(prev))}
          invert
          color="var(--neu)"
          series={bucket(cur, ces)}
          sample={n.CES}
          footer="Lower is better"
        />
        <Kpi
          label="Responses"
          wide
          value={cur.length.toLocaleString()}
          delta={cur.length - prev.length}
          color="var(--pos)"
          series={bucket(cur, (b) => b.length)}
          footer={`${rate === null ? 'Unprompted only' : `${rate}% survey response rate`} · vs prior ${range} days`}
        />
      </div>

      {/* Benchmarks */}
      <Benchmarks
        scores={{ NPS: npsNow, CSAT: csatNow, CES: cesNow }}
        counts={n}
        scope={scope}
      />

      {/* Charts row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold">NPS trend</h3>
              <p className="text-xs text-muted">Rolling score over the last {range} days</p>
            </div>
            <span className="rounded-md bg-brand-soft px-2.5 py-1 text-sm font-semibold text-brand">
              {npsNow > 0 ? `+${npsNow}` : npsNow}
            </span>
          </div>
          <div className="mt-4">
            <AreaLine data={trend} color="var(--brand)" height={210} label={`NPS trend, last ${range} days`} />
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Sentiment mix</h3>
          <div className="mt-3 grid place-items-center">
            <Donut
              segments={[
                { value: sent.positive, color: 'var(--pos)' },
                { value: sent.neutral, color: 'var(--neu)' },
                { value: sent.negative, color: 'var(--neg)' },
              ]}
              centerValue={`${sent.positive}%`}
              centerLabel="positive"
            />
          </div>
          <div className="mt-4 space-y-2 text-sm">
            {[
              { l: 'Positive', v: sent.positive, c: 'bg-pos' },
              { l: 'Neutral', v: sent.neutral, c: 'bg-neu' },
              { l: 'Negative', v: sent.negative, c: 'bg-neg' },
            ].map((s) => (
              <div key={s.l} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted">
                  <span className={`h-2.5 w-2.5 rounded-full ${s.c}`} /> {s.l}
                </span>
                <span className="font-medium">{s.v}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Themes + Channels */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Top themes</h3>
              <p className="text-xs text-muted">Mentions and net sentiment, last {range} days</p>
            </div>
            <Link href="/themes" className="text-sm font-medium text-brand hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4 space-y-3.5">
            {themes.map((t) => (
              <div key={t.theme}>
                <div className="flex justify-between text-sm">
                  <span>{t.theme}</span>
                  <span className="text-muted">
                    {t.count} · {t.sentiment > 0 ? '+' : ''}
                    {t.sentiment} sentiment
                    {t.count < LOW_SAMPLE && <span title="Fewer than 30 mentions: treat with caution"> · low n</span>}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                  <div
                    className={`h-full rounded-full ${
                      t.sentiment >= 20 ? 'bg-pos' : t.sentiment <= -20 ? 'bg-neg' : 'bg-neu'
                    }`}
                    style={{ width: `${(t.count / maxTheme) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">Feedback by channel</h3>
          <p className="text-xs text-muted">Responses, last {range} days</p>
          <div className="mt-4 space-y-2.5">
            {channels.map((c) => (
              <div key={c.channel} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-sm">{c.channel}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(c.count / maxChan) * 100}%` }} />
                </div>
                <span className="w-8 shrink-0 text-right text-sm text-muted">{c.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Alerts */}
      <Card className="mt-4">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h3 className="font-semibold">Recent detractor alerts</h3>
            <p className="text-xs text-muted">Negative feedback that may need a response</p>
          </div>
          <Link href="/cases" className="text-sm font-medium text-brand hover:underline">
            Go to cases
          </Link>
        </div>
        <div className="divide-y">
          {alerts.map((a) => (
            <div key={a.id} className="flex items-start gap-4 p-4 max-sm:flex-wrap">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                {initials(a.customer)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{a.customer}</span>
                  <SentimentTag sentiment="negative" />
                  <span className="text-xs text-muted">
                    {scoreLabel(a)} · <SourceLabel r={a} /> · {relativeTime(a.daysAgo)}
                  </span>
                </div>
                <p className="mt-1 text-sm sm:truncate text-muted">“{a.verbatim}”</p>
              </div>
              <Link
                href="/cases"
                className="shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition max-sm:ml-13 max-sm:py-3 hover:border-brand hover:text-brand"
              >
                Create case
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Benchmarks({
  scores,
  counts,
  scope,
}: {
  scores: Record<'NPS' | 'CSAT' | 'CES', number>;
  counts: Record<'NPS' | 'CSAT' | 'CES', number>;
  scope: string;
}) {
  const { vertical } = useVertical();
  return (
    <Card className="mt-4 p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
          <Target className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-semibold">How you compare</h3>
          <p className="text-xs text-muted">
            Benchmarked against the {vertical.benchmarkCohort} cohort · {scope}
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-x-8 gap-y-6 lg:grid-cols-3">
        {BENCHMARKS.map((m) => {
          const v = scores[m.key];
          if (counts[m.key] === 0) {
            return (
              <div key={m.key}>
                <span className="text-sm font-medium text-muted">{m.label}</span>
                <p className="mt-0.5 text-2xl font-semibold tracking-tight text-muted">—</p>
                <p className="mt-3 text-[11px] text-muted">No {m.key} responses in this range</p>
              </div>
            );
          }
          const you = frac(m, v);
          const ind = frac(m, m.industry);
          const top = frac(m, m.top);
          const good = beating(m, v);
          const delta = vsIndustry(m, v);
          return (
            <div key={m.key}>
              <div className="flex items-end justify-between">
                <span className="text-sm font-medium text-muted">{m.label}</span>
                <span
                  className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                    good ? 'bg-pos/10 text-pos-ink' : 'bg-neg/10 text-neg-ink'
                  }`}
                >
                  {delta > 0 ? '+' : ''}
                  {delta} vs ind.
                </span>
              </div>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight">{m.fmt(v)}</p>
              <div className="relative mt-3 h-2 rounded-full bg-line">
                <div
                  className={`h-full rounded-full ${good ? 'bg-pos' : 'bg-neu'}`}
                  style={{ width: `${you * 100}%` }}
                />
                <span
                  className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-subtle"
                  style={{ left: `${ind * 100}%` }}
                  title={`Industry ${m.fmt(m.industry)}`}
                />
                <span
                  className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 bg-pos"
                  style={{ left: `${top * 100}%` }}
                  title={`Top quartile ${m.fmt(m.top)}`}
                />
                <span
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
                  style={{ left: `${you * 100}%`, background: good ? 'var(--pos)' : 'var(--neu)' }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                <span>Ind. {m.fmt(m.industry)}</span>
                <span className="font-medium text-foreground">{ordinal(percentile(m, v))} pct</span>
                <span>Top {m.fmt(m.top)}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                n = {counts[m.key]}
                {m.key === 'CES' && ' · lower is better'}
                {counts[m.key] < LOW_SAMPLE && ' · low sample, percentile is indicative'}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Kpi({
  label,
  value,
  unit,
  delta,
  invert,
  color,
  series,
  footer,
  sample,
  wide = false,
}: {
  label: string;
  value: string;
  unit?: string;
  delta: number;
  invert?: boolean;
  color: string;
  series: number[];
  footer?: string;
  sample?: number;
  wide?: boolean; // the full row on phones
}) {
  return (
    <Card className={`flex flex-col p-4 sm:p-5 ${wide ? 'max-sm:col-span-2' : ''}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted">{label}</span>
        <Delta value={delta} invert={invert} />
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-3xl font-semibold tracking-tight">{value}</span>
        {unit && <span className="text-sm text-subtle">{unit}</span>}
      </div>
      <Sparkline values={series} color={color} className="mt-auto h-10 w-full pt-3" />
      {footer && <p className="mt-2 text-xs text-muted">{footer}</p>}
      {sample !== undefined && <SampleNote n={sample} />}
    </Card>
  );
}

// Fewer responses than this and a score swings too much to read on its own.
const LOW_SAMPLE = 30;

function SampleNote({ n }: { n: number }) {
  return (
    <p className="mt-1 text-xs text-muted">
      n = {n.toLocaleString()}
      {n < LOW_SAMPLE && (
        <span className="ml-1.5 rounded bg-neu/10 px-1.5 py-0.5 text-[11px] font-semibold text-neu-ink">Low sample</span>
      )}
    </p>
  );
}
