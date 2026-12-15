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
  nps,
  csat,
  ces,
  responseRate,
  programSlug,
  type Response,
} from '@/lib/data';

export const metadata: Metadata = {
  title: 'Programs',
  description: 'Survey and always-on listening programs with scores, trends and response rates.',
};

const STATUS: Record<number, { label: string; cls: string }> = {
  0: { label: 'Active', cls: 'bg-pos/10 text-pos' },
  4: { label: 'Paused', cls: 'bg-neu/10 text-neu' },
};

function volume(rs: Response[], points = 8): number[] {
  const span = Math.ceil(90 / points);
  const out: number[] = [];
  for (let p = points - 1; p >= 0; p--) {
    out.push(rs.filter((r) => r.daysAgo >= p * span && r.daysAgo < (p + 1) * span).length);
  }
  return out;
}

function scoreText(metric: string, rs: Response[]) {
  if (metric === 'NPS') {
    const v = nps(rs);
    return v > 0 ? `+${v}` : `${v}`;
  }
  if (metric === 'CSAT') return `${csat(rs).toFixed(1)}/5`;
  return `${ces(rs).toFixed(1)}/7`;
}

export default function ProgramsPage() {
  const rows = PROGRAMS.map((p, i) => {
    const rs = RESPONSES.filter((r) => r.program === p.name);
    const channels = CHANNELS.filter((c) => rs.some((r) => r.channel === c)).slice(0, 4);
    return {
      ...p,
      status: STATUS[i] ?? STATUS[0],
      count: rs.length,
      score: scoreText(p.metric, rs),
      rate: responseRate(rs),
      series: volume(rs),
      channels,
    };
  });

  const active = rows.filter((r) => r.status.label === 'Active').length;

  return (
    <div>
      <PageHead
        title="Programs"
        subtitle="Your survey and always-on listening programs, over the last 90 days. A paused program keeps the responses it collected before pausing."
        actions={
          <Link
            href="/programs/new"
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" /> New program
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-4">
        <Card className="flex items-center gap-3 px-5 py-3">
          <span className="text-2xl font-semibold">{rows.length}</span>
          <span className="text-sm text-muted">programs</span>
        </Card>
        <Card className="flex items-center gap-3 px-5 py-3">
          <span className="text-2xl font-semibold text-pos">{active}</span>
          <span className="text-sm text-muted">active</span>
        </Card>
        <Card className="flex items-center gap-3 px-5 py-3">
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
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${p.status.cls}`}>
                {p.status.label}
              </span>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-3xl font-semibold tracking-tight">{p.score}</p>
                <p className="text-xs text-muted">current {p.metric}</p>
              </div>
              <div className="w-28">
                <Sparkline values={p.series} color="var(--brand)" className="h-9 w-full" />
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4 border-t pt-4 text-sm">
              <span className="flex items-center gap-1.5 text-muted">
                <MessagesSquare className="h-4 w-4" /> {p.count.toLocaleString()}
              </span>
              <span className="text-muted">{p.rate}% response rate</span>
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
