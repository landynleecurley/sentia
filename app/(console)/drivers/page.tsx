import type { Metadata } from 'next';
import Link from 'next/link';
import { ChartColumn, TrendingUp, TrendingDown, DollarSign } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';
import { drivers } from '@/lib/drivers';
import { revenueAtRisk } from '@/lib/risk';
import { ScoreFace } from '@/components/console/ScoreFace';
import { moodFor, NEUTRAL_THRESHOLD, MIN_FACE_DIAMETER, FACE_SCALE } from '@/components/face-mood';

export const metadata: Metadata = {
  title: 'Drivers',
  description: 'Root-cause analysis: which themes move scores, and the revenue at risk behind each.',
};

// Bubble fill follows the same mood as its face: red drags, amber is within
// ±NEUTRAL_THRESHOLD, green lifts.
const MOOD_FILL = { negative: 'var(--neg)', neutral: 'var(--neu)', positive: 'var(--pos)' } as const;
const fillFor = (impact: number) => MOOD_FILL[moodFor(impact)];

// "Communication: drags score by 0.8 points, 248 mentions"
const bubbleLabel = (d: { theme: string; impact: number; count: number }) =>
  `${d.theme}: ${
    d.impact === 0 ? 'no effect on score' : `${d.impact < 0 ? 'drags' : 'lifts'} score by ${Math.abs(d.impact)} points`
  }, ${d.count} mentions`;

const money = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n / 1000)}K`);

export default function DriversPage() {
  const ds = drivers();
  const worst = ds[0];
  const best = [...ds].sort((a, b) => b.impact - a.impact)[0];
  // Only drivers that pull scores down count toward the headline.
  const dragging = ds.filter((d) => d.impact < 0);
  const exposure = dragging.reduce((s, d) => s + d.revenueExposure, 0);
  const totalAtRisk = revenueAtRisk();

  const maxCount = Math.max(...ds.map((d) => d.count), 1);
  const maxImpact = Math.max(...ds.map((d) => Math.abs(d.impact)), 1);

  // scatter geometry (0..100 x, 0..64 y → converted to %). pad keeps points off the edges.
  const W = 100;
  const H = 64;
  const pad = 8;
  const x = (count: number) => pad + (count / maxCount) * (W - pad * 2);
  const y = (impact: number) => H / 2 - (impact / maxImpact) * (H / 2 - pad);
  const topPct = (impact: number) => (y(impact) / H) * 100;

  const tickMax = Math.max(1, Math.floor(maxImpact));
  const ticks: number[] = [];
  for (let t = tickMax; t >= -tickMax; t--) ticks.push(t);

  return (
    <div>
      <PageHead
        title="Root-cause analysis"
        subtitle="What’s actually moving your scores, and the revenue at risk behind each driver. Based on all 90 days of responses."
      />

      {/* Summary */}
      <div className="stat-list mb-4 grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-neg/10 text-neg-ink">
            <TrendingDown className="h-5 w-5" />
          </span>
          <div>
            <p className="flex items-center gap-1.5 font-semibold">
              <ScoreFace sentiment={moodFor(worst.impact)} className="h-4 w-4" />
              {worst.theme}
            </p>
            <p className="text-xs text-muted">Biggest drag · {worst.impact} pts on score</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-pos/10 text-pos-ink">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="flex items-center gap-1.5 font-semibold">
              <ScoreFace sentiment={moodFor(best.impact)} className="h-4 w-4" />
              {best.theme}
            </p>
            <p className="text-xs text-muted">Biggest lift · +{best.impact} pts on score</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
            <DollarSign className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold">{money(exposure)}</p>
            <p className="text-xs text-muted">
              At risk from the {dragging.length} drivers that lower scores ·{' '}
              <Link href="/at-risk" className="text-brand hover:underline">
                of {money(totalAtRisk)} total
              </Link>
            </p>
          </div>
        </Card>
      </div>

      {/* Priority matrix */}
      <Card className="mb-4 p-5">
        <div className="flex flex-wrap items-center gap-x-2">
          <ChartColumn className="h-4 w-4 text-brand" />
          <h3 className="font-semibold">Priority matrix</h3>
          <span className="text-xs text-muted max-sm:w-full">impact on score × how often it’s mentioned</span>
        </div>

        <div className="mt-5 flex gap-1">
          {/* rotated axis title */}
          <div className="flex w-4 shrink-0 items-center justify-center">
            <span className="-rotate-90 whitespace-nowrap text-[10px] font-medium text-muted">Score impact</span>
          </div>

          <div className="min-w-0 flex-1 pl-7">
            <div className="relative h-80 w-full">
              {/* numeric gridlines + labels */}
              {ticks.map((t) => (
                <div key={t} className="pointer-events-none absolute inset-x-0 -translate-y-1/2" style={{ top: `${topPct(t)}%` }}>
                  <div className={t === 0 ? 'h-px bg-subtle/70' : 'h-px bg-line'} />
                  <span className="absolute -left-7 -top-1.5 w-5 text-right text-[9px] font-medium text-muted">
                    {t > 0 ? `+${t}` : t}
                  </span>
                </div>
              ))}

              {ds.map((d, i) => {
                const size = 16 + (d.count / maxCount) * 24;
                const left = Math.min(Math.max(x(d.count) + ((i % 3) - 1) * 2.4, 6), 90);
                const top = topPct(d.impact);
                // keep labels off the top/bottom edges, otherwise alternate to avoid overlap
                const below = top > 82 ? false : top < 18 ? true : i % 2 === 0;
                return (
                  <button
                    type="button"
                    key={d.theme}
                    aria-label={bubbleLabel(d)}
                    className="group absolute z-0 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none hover:z-20 focus:z-20 focus-visible:ring-2 focus-visible:ring-brand"
                    style={{ left: `${left}%`, top: `${top}%` }}
                  >
                    <span
                      className="block rounded-full ring-2 ring-white transition-transform group-hover:scale-110 motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText]"
                      style={{
                        width: size,
                        height: size,
                        background: fillFor(d.impact),
                        opacity: 0.78,
                      }}
                    />
                    {/* Face layer: the Feedback score column's ScoreFace, ~60% of
                        the bubble. A second cue besides colour, drawn over the
                        bubble at full opacity; decorative, since the bubble's
                        aria-label carries the meaning. */}
                    {size >= MIN_FACE_DIAMETER && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 grid place-items-center transition-transform group-hover:scale-110 motion-reduce:transition-none"
                      >
                        <span style={{ width: size * FACE_SCALE, height: size * FACE_SCALE }}>
                          <ScoreFace sentiment={moodFor(d.impact)} className="block h-full w-full" />
                        </span>
                      </span>
                    )}
                    <span
                      aria-hidden
                      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-card/95 px-1 py-0.5 text-[10px] font-medium text-muted opacity-0 shadow-sm ring-1 ring-line transition-opacity duration-150 group-hover:opacity-100 group-focus:opacity-100 ${
                        below ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
                      }`}
                    >
                      {d.theme}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* x-axis + legend */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-2 text-[10px] text-muted">
              <span>← fewer mentions</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 max-sm:order-last max-sm:w-full">
                <span className="flex items-center gap-1">
                  <ScoreFace sentiment="negative" className="h-3.5 w-3.5" /> Drags score
                </span>
                <span className="flex items-center gap-1">
                  <ScoreFace sentiment="positive" className="h-3.5 w-3.5" /> Lifts score
                </span>
                <span className="flex items-center gap-1" title={`Impact smaller than ${NEUTRAL_THRESHOLD} points either way`}>
                  <ScoreFace sentiment="neutral" className="h-3.5 w-3.5" /> Neutral: under ±{NEUTRAL_THRESHOLD} pts
                </span>
                <span className="text-subtle">· bubble size = mention volume</span>
              </span>
              <span>more mentions →</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Ranked drivers */}
      <Card className="overflow-hidden">
        <div className="border-b p-4">
          <div>
            <h3 className="font-semibold">Drivers by score impact</h3>
            <p className="text-xs text-muted">
              Revenue at risk splits each flagged account’s ARR × risk across the themes it complained about,
              so the column adds up to the At-risk total. Drivers that lift scores can still carry some.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="stack-table w-full text-sm sm:min-w-[720px]">
            <thead>
              <tr className="border-b text-left text-xs text-muted">
                <th className="px-4 py-3 font-medium">Driver</th>
                <th className="py-3 font-medium">Mentions</th>
                <th className="py-3 font-medium">Net sentiment</th>
                <th className="py-3 font-medium">Score impact</th>
                <th className="py-3 pr-4 font-medium" title="Share of at-risk revenue (ARR × risk) traced to complaints about this driver">Revenue at risk</th>
              </tr>
            </thead>
            <tbody>
              {ds.map((d) => (
                <tr key={d.theme} className="border-b transition last:border-0 hover:bg-black/[0.015]">
                  <td className="st-title px-4 py-3">
                    <Link
                      href={`/themes?t=${encodeURIComponent(d.theme)}`}
                      className="font-medium hover:text-brand hover:underline"
                    >
                      {d.theme}
                    </Link>
                  </td>
                  <td data-label="Mentions" className="py-3 text-muted">
                    {d.count} <span className="text-subtle">· {d.share}%</span>
                  </td>
                  <td data-label="Net sentiment" className="py-3">
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                        d.sentiment >= 20 ? 'bg-pos/10 text-pos-ink' : d.sentiment <= -20 ? 'bg-neg/10 text-neg-ink' : 'bg-neu/10 text-neu-ink'
                      }`}
                    >
                      {d.sentiment > 0 ? '+' : ''}
                      {d.sentiment}
                    </span>
                  </td>
                  <td data-label="Score impact" className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="relative h-1.5 w-28 rounded-full bg-line">
                        <div
                          className={`absolute top-0 h-full rounded-full ${d.impact >= 0 ? 'bg-pos' : 'bg-neg'}`}
                          style={{
                            left: d.impact >= 0 ? '50%' : `${50 - (Math.abs(d.impact) / maxImpact) * 50}%`,
                            width: `${(Math.abs(d.impact) / maxImpact) * 50}%`,
                          }}
                        />
                        <span className="absolute left-1/2 top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted" />
                      </div>
                      <span className={`w-10 font-semibold ${d.impact >= 0 ? 'text-pos-ink' : 'text-neg-ink'}`}>
                        {d.impact > 0 ? '+' : ''}
                        {d.impact}
                      </span>
                    </div>
                  </td>
                  <td data-label="Revenue at risk" className="py-3 pr-4 font-medium">
                    {d.revenueExposure > 0 ? money(d.revenueExposure) : <span className="text-subtle">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t p-4 text-xs leading-relaxed text-muted">
          <span className="font-medium text-foreground">Score impact</span> is how much a driver’s presence shifts the
          overall score versus its absence — it can diverge from net sentiment. A widely-praised theme can still drag the
          average when its detractors score very low. Select a driver to see its verbatims in Text Analytics.
        </p>
      </Card>
    </div>
  );
}
