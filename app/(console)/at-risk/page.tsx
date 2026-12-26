'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  DollarSign,
  Flame,
  Activity,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Sparkles,
} from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';
import { Donut, AreaLine } from '@/components/charts';
import { ReviewMark } from '@/components/console/ReviewMark';
import { relativeTime } from '@/lib/data';
import { atRiskAccounts, revenueAtRisk, riskDrivers, riskTrend, type RiskTier } from '@/lib/risk';
import { useVertical } from '@/lib/vertical-context';

const money = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`);

const PAGE_SIZE = 20;

const TIER: Record<RiskTier, { chip: string; bar: string; dot: string }> = {
  Critical: { chip: 'bg-neg/10 text-neg-ink', bar: 'bg-neg', dot: 'var(--neg)' },
  High: { chip: 'bg-neu/10 text-neu-ink', bar: 'bg-neu', dot: 'var(--neu)' },
  Medium: { chip: 'bg-brand-soft text-brand', bar: 'bg-brand', dot: 'var(--brand)' },
};

export default function AtRiskPage() {
  const { vertical } = useVertical();
  const accounts = useMemo(() => atRiskAccounts(), []);
  const drivers = useMemo(() => riskDrivers(accounts), [accounts]);
  const trend = useMemo(() => riskTrend(accounts), [accounts]);
  const [tier, setTier] = useState<'all' | RiskTier>('all');
  const [page, setPage] = useState(0);

  const critical = accounts.filter((a) => a.tier === 'Critical').length;
  const high = accounts.filter((a) => a.tier === 'High').length;
  const medium = accounts.filter((a) => a.tier === 'Medium').length;
  const revenue = revenueAtRisk(accounts);
  const totalArr = accounts.reduce((s, a) => s + a.arr, 0);
  const avgRisk = Math.round(accounts.reduce((s, a) => s + a.risk, 0) / (accounts.length || 1));

  const filtered = tier === 'all' ? accounts : accounts.filter((a) => a.tier === tier);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const maxDriver = Math.max(...drivers.map((d) => d.count), 1);

  const TIERS: ('all' | RiskTier)[] = ['all', 'Critical', 'High', 'Medium'];

  return (
    <div>
      <PageHead
        title="Predictive at-risk"
        subtitle="Accounts the model flags as likely to churn, with the drivers behind each and the play to save them. Scores combine every response a customer sent in the last 90 days, weighted toward recent ones."
      />

      {/* Summary */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card className="flex items-center gap-3 p-4 max-sm:flex-col max-sm:items-start max-sm:gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-neg/10 text-neg-ink">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold">{accounts.length}</p>
            <p className="text-xs text-muted">Accounts at risk</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 max-sm:flex-col max-sm:items-start max-sm:gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
            <DollarSign className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold">{money(revenue)}</p>
            <p className="text-xs text-muted" title="Each account's ARR multiplied by its risk score">
              Revenue at risk · of {money(totalArr)} ARR
            </p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 max-sm:flex-col max-sm:items-start max-sm:gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-neg/10 text-neg-ink">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold text-neg-ink">{critical}</p>
            <p className="text-xs text-muted">Critical (top 12%) — act now</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4 max-sm:flex-col max-sm:items-start max-sm:gap-2">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-neu/10 text-neu-ink">
            <Activity className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold">{avgRisk}</p>
            <p className="text-xs text-muted">Avg risk score</p>
          </div>
        </Card>
      </div>

      {/* Distribution + drivers + trend */}
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card className="flex items-center gap-4 p-5">
          <Donut
            size={130}
            thickness={18}
            segments={[
              { value: critical, color: 'var(--neg)' },
              { value: high, color: 'var(--neu)' },
              { value: medium, color: 'var(--brand)' },
            ]}
            centerValue={String(accounts.length)}
            centerLabel="at risk"
          />
          <div className="space-y-2 text-sm">
            {(['Critical', 'High', 'Medium'] as RiskTier[]).map((t) => (
              <div key={t} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: TIER[t].dot }} />
                <span className="font-medium">{t}</span>
                <span className="text-muted">
                  {t === 'Critical' ? critical : t === 'High' ? high : medium}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Top risk drivers</p>
          <div className="space-y-2.5">
            {drivers.slice(0, 5).map((d) => (
              <div key={d.theme}>
                <div className="mb-0.5 flex items-center justify-between text-sm">
                  <span>{d.theme}</span>
                  <span className="text-muted">
                    {d.count} · avg {d.avgRisk}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-neg" style={{ width: `${(d.count / maxDriver) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">At-risk signals over time</p>
          <p className="mb-2 text-xs text-muted">Flagged accounts by their latest complaint, last 90 days</p>
          <AreaLine data={trend} color="var(--neg)" height={150} label="Flagged accounts by latest complaint" />
        </Card>
      </div>

      {/* Account list */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <h3 className="font-semibold">At-risk accounts</h3>
          <div className="flex rounded-lg border bg-background p-0.5 max-sm:w-full max-sm:[&>button]:min-h-10 max-sm:[&>button]:flex-1 max-sm:[&>button]:px-1">
            {TIERS.map((t) => (
              <button
                key={t}
                onClick={() => {
                  setTier(t);
                  setPage(0);
                }}
                aria-pressed={tier === t}
                className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${
                  tier === t ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
                }`}
              >
                {t === 'all' ? 'All' : t}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="stack-table w-full text-sm sm:min-w-[860px]">
            <thead>
              <tr className="border-b text-left text-xs text-muted">
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="py-3 font-medium">Risk</th>
                <th className="py-3 font-medium">Momentum</th>
                <th className="py-3 font-medium">Top driver</th>
                <th className="py-3 font-medium">ARR</th>
                <th className="py-3 font-medium">Last touch</th>
                <th className="py-3 pr-4 font-medium">Recommended play</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="st-title px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ReviewMark sentiment={a.sentiment} channel={a.channel} program={a.program} id={a.id} segment={a.segment} sources={vertical} className="h-8 w-8" />
                      <div>
                        <Link
                          href={`/customers?c=${encodeURIComponent(a.customer)}`}
                          className="font-medium hover:text-brand hover:underline"
                        >
                          {a.customer}
                        </Link>
                        <p className="text-xs text-muted">{a.segment}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label="Risk" className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
                        <div className={`h-full rounded-full ${TIER[a.tier].bar}`} style={{ width: `${a.risk}%` }} />
                      </div>
                      <span className="w-6 font-semibold">{a.risk}</span>
                      <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${TIER[a.tier].chip}`}>
                        {a.tier}
                      </span>
                    </div>
                  </td>
                  <td data-label="Momentum" className="py-3">
                    {a.trend === 'rising' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-neg-ink" title="More complaints in the last 3 weeks than the 6 weeks before">
                        <ArrowUp className="h-3.5 w-3.5" /> Rising
                      </span>
                    ) : a.trend === 'easing' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-pos-ink" title="Fewer complaints in the last 3 weeks than the 6 weeks before">
                        <ArrowDown className="h-3.5 w-3.5" /> Easing
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted" title="About the same level of complaints as the 6 weeks before">
                        <ArrowRight className="h-3.5 w-3.5" /> Steady
                      </span>
                    )}
                  </td>
                  <td data-label="Top driver" className="py-3">
                    <span className="rounded-md bg-background px-2 py-0.5 text-xs text-muted">{a.theme}</span>
                  </td>
                  <td data-label="ARR" className="py-3">
                    <span className="font-medium">{money(a.arr)}</span>
                    <span className="block text-xs text-muted">{money(a.expected)} at risk</span>
                  </td>
                  <td data-label="Last touch" className="py-3 text-muted">{relativeTime(a.daysAgo)}</td>
                  <td data-label="Recommended play" className="st-wide max-w-[280px] py-3 pr-4 text-muted">
                    <span className="inline-flex items-start gap-1.5">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                      {a.action}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted">
          <span>
            {filtered.length ? page * PAGE_SIZE + 1 : 0}–{Math.min(filtered.length, (page + 1) * PAGE_SIZE)} of {filtered.length}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="rounded-lg border px-3 py-1.5 font-medium text-foreground disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={page >= pageCount - 1}
              className="rounded-lg border px-3 py-1.5 font-medium text-foreground disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
