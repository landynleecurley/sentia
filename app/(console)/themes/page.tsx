'use client';

import { Suspense, useState } from 'react';
import { BackButton } from '@/components/console/BackButton';
import { useMasterDetail } from '@/components/console/useMasterDetail';
import { TrendingUp, TrendingDown, Hash } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag, SentimentBar } from '@/components/console/ui';
import { Sparkline } from '@/components/charts';
import { RESPONSES, themeStats, relativeTime, scoreLabel } from '@/lib/data';
import { SourceLabel } from '@/components/console/SourceLabel';

const ALL = themeStats(RESPONSES);

function volumeSeries(theme: string, points = 8): number[] {
  const rs = RESPONSES.filter((r) => r.themes.includes(theme));
  const span = Math.ceil(90 / points);
  const out: number[] = [];
  for (let p = points - 1; p >= 0; p--) {
    out.push(rs.filter((r) => r.daysAgo >= p * span && r.daysAgo < (p + 1) * span).length);
  }
  return out;
}

// Deep-link support: /themes?t=<theme> (from the Drivers table and search).
export default function ThemesPage() {
  return (
    <Suspense fallback={<ThemesView picked={null} onSelect={() => {}} onBack={() => {}} />}>
      <ThemesWithParam />
    </Suspense>
  );
}

function ThemesWithParam() {
  const { value, select, back } = useMasterDetail('t');
  const picked = ALL.find((x) => x.theme === value)?.theme ?? null;
  return <ThemesView picked={picked} onSelect={select} onBack={back} />;
}

// Beside each other from lg up; below it, the list or one theme at a time.
function ThemesView({
  picked,
  onSelect,
  onBack,
}: {
  picked: string | null;
  onSelect: (theme: string) => void;
  onBack: () => void;
}) {
  const [sort, setSort] = useState<'volume' | 'attention'>('volume');
  const selected = picked ?? ALL[0].theme;
  const listOnly = picked ? 'max-lg:hidden' : '';

  const themes = [...ALL].sort((a, b) =>
    sort === 'volume' ? b.count - a.count : a.sentiment - b.sentiment,
  );
  const t = ALL.find((x) => x.theme === selected) ?? ALL[0];
  const pct = (n: number) => Math.round((n / (t.count || 1)) * 100);

  // Distinct representative quotes for the selected theme.
  const seen = new Set<string>();
  const quotes = RESPONSES.filter((r) => r.themes.includes(selected)).filter(
    (r) => !seen.has(r.verbatim) && seen.add(r.verbatim),
  );

  const rising = [...ALL].sort((a, b) => b.sentiment - a.sentiment)[0];
  const atRisk = [...ALL].sort((a, b) => a.sentiment - b.sentiment)[0];

  return (
    <div>
      {picked && <BackButton onClick={onBack}>All themes</BackButton>}
      <div className={listOnly}>
      <PageHead
        title="Text Analytics"
        subtitle={`The themes driving your scores, mined from every open-text response. All 90 days · ${RESPONSES.length.toLocaleString()} responses.`}
        actions={
          <div className="flex rounded-lg border bg-card p-0.5">
            {(['volume', 'attention'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSort(s)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${
                  sort === s ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
                }`}
              >
                {s === 'volume' ? 'By volume' : 'Needs attention'}
              </button>
            ))}
          </div>
        }
      />

      </div>

      {/* Summary */}
      <div className={`stat-list mb-4 grid gap-4 sm:grid-cols-3 ${listOnly}`}>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-brand-soft text-brand">
            <Hash className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-semibold">{ALL.length}</p>
            <p className="text-xs text-muted">Themes tracked</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-pos/10 text-pos">
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold">{rising.theme}</p>
            <p className="text-xs text-muted">Most loved · +{rising.sentiment} sentiment</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-neg/10 text-neg">
            <TrendingDown className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold">{atRisk.theme}</p>
            <p className="text-xs text-muted">Needs attention · {atRisk.sentiment} sentiment</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* Theme list */}
        <Card className={`h-fit divide-y overflow-hidden ${listOnly}`}>
          {themes.map((th) => (
            <button
              key={th.theme}
              onClick={() => onSelect(th.theme)}
              className={`flex w-full flex-col gap-2 p-4 text-left transition ${
                selected === th.theme ? 'lg:bg-brand-soft' : 'hover:bg-black/[0.015]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{th.theme}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                    th.sentiment >= 20 ? 'bg-pos/10 text-pos' : th.sentiment <= -20 ? 'bg-neg/10 text-neg' : 'bg-neu/10 text-neu'
                  }`}
                >
                  {th.sentiment > 0 ? '+' : ''}
                  {th.sentiment}
                </span>
              </div>
              <SentimentBar
                positive={(th.positive / th.count) * 100}
                neutral={(th.neutral / th.count) * 100}
                negative={(th.negative / th.count) * 100}
              />
              <span className="text-xs text-muted">{th.count} mentions</span>
            </button>
          ))}
        </Card>

        {/* Theme detail */}
        <div className={`space-y-4 ${picked ? '' : 'max-lg:hidden'}`}>
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">{t.theme}</h2>
                <p className="text-sm text-muted">{t.count} mentions across all channels</p>
              </div>
              <div className="w-40 max-sm:w-full">
                <Sparkline values={volumeSeries(selected)} color="var(--brand)" className="h-10 w-full" />
                <p className="mt-1 text-right text-[11px] text-subtle">volume trend</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                { l: 'Positive', v: pct(t.positive), c: 'text-pos' },
                { l: 'Neutral', v: pct(t.neutral), c: 'text-neu' },
                { l: 'Negative', v: pct(t.negative), c: 'text-neg' },
              ].map((x) => (
                <div key={x.l} className="rounded-lg border p-3">
                  <p className={`text-2xl font-semibold ${x.c}`}>{x.v}%</p>
                  <p className="text-xs text-muted">{x.l}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b p-4">
              <h3 className="font-semibold">Representative verbatims</h3>
            </div>
            <div className="divide-y">
              {quotes.map((r) => (
                <div key={r.id} className="p-4">
                  <p className="text-sm">“{r.verbatim}”</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <SentimentTag sentiment={r.sentiment} />
                    <span className="text-xs text-muted">
                      {r.customer} · {scoreLabel(r)} · <SourceLabel r={r} /> · {relativeTime(r.daysAgo)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
