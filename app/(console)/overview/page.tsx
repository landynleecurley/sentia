'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PageHead } from '@/components/console/PageHead';
import { Card, Delta, SentimentTag } from '@/components/console/ui';
import { AreaLine, Donut, Gauge, Sparkline } from '@/components/charts';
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

  return (
    <div>
      <PageHead
        title="Experience Overview"
        subtitle="Your key CX signals at a glance."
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted">Net Promoter Score</span>
            <Delta value={npsNow - nps(prev)} />
          </div>
          <div className="mt-1 grid place-items-center">
            <Gauge value={npsNow} size={168} />
          </div>
        </Card>

        <Kpi label="CSAT" value={csatNow.toFixed(1)} unit="/5" delta={r1(csatNow - csat(prev))} color="var(--brand)" series={bucket(cur, csat)} />
        <Kpi label="Customer Effort" value={cesNow.toFixed(1)} unit="/7" delta={r1(cesNow - ces(prev))} invert color="var(--neu)" series={bucket(cur, ces)} />
        <Kpi
          label="Responses"
          value={cur.length.toLocaleString()}
          delta={cur.length - prev.length}
          color="var(--pos)"
          series={bucket(cur, (b) => b.length)}
          footer={`${rate}% response rate`}
        />
      </div>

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
            <AreaLine data={trend} color="var(--brand)" height={210} />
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
            <h3 className="font-semibold">Top themes</h3>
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
            <div key={a.id} className="flex items-start gap-4 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                {initials(a.customer)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{a.customer}</span>
                  <SentimentTag sentiment="negative" />
                  <span className="text-xs text-muted">
                    {scoreLabel(a)} · {a.channel} · {relativeTime(a.daysAgo)}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm text-muted">“{a.verbatim}”</p>
              </div>
              <Link
                href="/cases"
                className="shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition hover:border-brand hover:text-brand"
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

function Kpi({
  label,
  value,
  unit,
  delta,
  invert,
  color,
  series,
  footer,
}: {
  label: string;
  value: string;
  unit?: string;
  delta: number;
  invert?: boolean;
  color: string;
  series: number[];
  footer?: string;
}) {
  return (
    <Card className="flex flex-col p-5">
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
    </Card>
  );
}
