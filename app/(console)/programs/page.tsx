import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, MessagesSquare } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';
import { Sparkline } from '@/components/charts';
import {
  RESPONSES,
  PROGRAMS,
  CHANNELS,
  isListening,
  isPaused,
  responseRate,
  programSlug,
  programScoreText,
  programTrend,
  relativeTime,
} from '@/lib/data';

export const metadata: Metadata = {
  title: 'Programs',
  description: 'Survey and listening programs with scores, trends and response rates.',
};

export default function ProgramsPage() {
  const rows = PROGRAMS.map((p) => {
    const rs = RESPONSES.filter((r) => r.program === p.name);
    const channels = CHANNELS.filter((c) => rs.some((r) => r.channel === c)).slice(0, 4);
    return {
      ...p,
      paused: isPaused(p),
      listening: isListening(p),
      count: rs.length,
      score: programScoreText(p.metric, rs),
      rate: responseRate(rs),
      series: programTrend(p, rs).map((t) => t.value),
      channels,
    };
  });

  const active = rows.filter((r) => !r.paused).length;

  return (
    <div>
      <PageHead
        title="Programs"
        subtitle="Your survey and listening programs, over the last 90 days. A paused program keeps the responses it collected before pausing."
        actions={
          <Link
            href="/programs/new"
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> New program
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-3 sm:flex sm:flex-wrap sm:gap-4">
        <Card className="flex items-center gap-3 px-5 py-3 max-sm:flex-col max-sm:items-start max-sm:gap-0 max-sm:px-4">
          <span className="text-2xl font-semibold">{rows.length}</span>
          <span className="text-sm text-muted">programs</span>
        </Card>
        <Card className="flex items-center gap-3 px-5 py-3 max-sm:flex-col max-sm:items-start max-sm:gap-0 max-sm:px-4">
          <span className="text-2xl font-semibold text-pos">{active}</span>
          <span className="text-sm text-muted">active</span>
        </Card>
        <Card className="flex items-center gap-3 px-5 py-3 max-sm:flex-col max-sm:items-start max-sm:gap-0 max-sm:px-4">
          <span className="text-2xl font-semibold">
            {rows.reduce((s, r) => s + r.count, 0).toLocaleString()}
          </span>
          <span className="text-sm text-muted">responses</span>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((p) => (
          <Link key={p.name} href={`/programs/${programSlug(p.name)}`} className="block">
            <Card className="flex h-full flex-col p-5 transition hover:border-brand/60 hover:shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold">{p.name}</h3>
                <p className="mt-0.5 text-xs text-muted">
                  {p.type} · {p.metric}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${p.paused ? 'bg-neu/10 text-neu-ink' : 'bg-pos/10 text-pos-ink'}`}
              >
                {p.paused ? `Paused ${relativeTime(p.pausedDaysAgo!)}` : 'Active'}
              </span>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-3xl font-semibold tracking-tight">{p.score}</p>
                <p className="text-xs text-muted">
                  {p.metric} {p.paused ? 'when paused' : 'now'}
                  {p.metric === 'CES' && ' · lower is better'}
                </p>
              </div>
              <div className="w-28 text-right">
                <Sparkline
                  values={p.series}
                  color="var(--brand)"
                  className="h-9 w-full"
                  label={`${p.metric} trend, ${p.paused ? 'until paused' : 'last 90 days'}`}
                />
                <p className="mt-0.5 text-[11px] text-muted">
                  {p.paused ? 'Trend until paused' : '90-day trend'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4 border-t pt-4 text-sm">
              <span className="flex items-center gap-1.5 text-muted">
                <MessagesSquare className="h-4 w-4" /> {p.count.toLocaleString()}
              </span>
              <span className="text-muted">
                {p.rate === null ? 'Left unprompted, no invitations' : `${p.rate}% response rate`}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.channels.map((c) => (
                <span key={c} className="rounded-md bg-background px-2 py-0.5 text-[11px] text-muted">
                  {c}
                </span>
              ))}
            </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
