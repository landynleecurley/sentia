import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pencil, MessagesSquare, ChevronRight } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import { AreaLine } from '@/components/charts';
import { ReviewMark } from '@/components/console/ReviewMark';
import {
  RESPONSES,
  PROGRAMS,
  CHANNELS,
  nps,
  csat,
  ces,
  responseRate,
  sentimentSplit,
  scoreLabel,
  relativeTime,
  programSlug,
  type Response,
  type MetricType,
} from '@/lib/data';

export function generateStaticParams() {
  return PROGRAMS.map((p) => ({ slug: programSlug(p.name) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: PROGRAMS.find((p) => programSlug(p.name) === slug)?.name ?? 'Program' };
}

const scoreOf = (metric: MetricType, rs: Response[]) =>
  metric === 'NPS' ? nps(rs) : metric === 'CSAT' ? csat(rs) : ces(rs);

const scoreText = (metric: MetricType, rs: Response[]) => {
  if (metric === 'NPS') {
    const v = nps(rs);
    return v > 0 ? `+${v}` : `${v}`;
  }
  if (metric === 'CSAT') return `${csat(rs).toFixed(1)}/5`;
  return `${ces(rs).toFixed(1)}/7`;
};

export default async function ProgramDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = PROGRAMS.find((p) => programSlug(p.name) === slug);
  if (!program) notFound();

  const rs = RESPONSES.filter((r) => r.program === program.name);
  const sent = sentimentSplit(rs);
  const channels = CHANNELS.map((c) => ({ channel: c, count: rs.filter((r) => r.channel === c).length })).filter((c) => c.count > 0);
  const maxChan = Math.max(...channels.map((c) => c.count), 1);

  // metric trend over 90 days
  const span = Math.ceil(90 / 8);
  const trend = [];
  for (let p = 7; p >= 0; p--) {
    const lo = p * span;
    const hi = (p + 1) * span;
    const b = rs.filter((r) => r.daysAgo >= lo && r.daysAgo < hi);
    trend.push({ label: p === 0 ? 'now' : `${hi}d`, value: scoreOf(program.metric, b) });
  }

  const seen = new Set<string>();
  const recent = [...rs]
    .sort((a, b) => a.daysAgo - b.daysAgo)
    .filter((r) => (seen.has(r.verbatim) ? false : seen.add(r.verbatim)))
    .slice(0, 5);

  return (
    <div>
      <Link href="/programs" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ChevronRight className="h-4 w-4 rotate-180" /> Programs
      </Link>
      <PageHead
        title={program.name}
        subtitle={`${program.type} program · ${program.metric}`}
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-pos/10 px-3 py-2 text-sm font-medium text-pos-ink">
              <span className="h-2 w-2 rounded-full bg-pos" /> Active
            </span>
            <Link
              href="/programs/new"
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <Pencil className="h-4 w-4" /> Edit survey
            </Link>
          </>
        }
      />

      {/* KPIs */}
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Current {program.metric}</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{scoreText(program.metric, rs)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Responses</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{rs.length.toLocaleString()}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Response rate</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{responseRate(rs)}%</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Positive</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-pos-ink">{sent.positive}%</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold">{program.metric} trend</h3>
          <p className="text-xs text-muted">Rolling score over the last 90 days</p>
          <div className="mt-4">
            <AreaLine data={trend} color="var(--brand)" height={200} />
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold">By channel</h3>
          <div className="mt-4 space-y-2.5">
            {channels.map((c) => (
              <div key={c.channel} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-sm">{c.channel}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(c.count / maxChan) * 100}%` }} />
                </div>
                <span className="w-8 shrink-0 text-right text-sm text-muted">{c.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent responses */}
      <Card className="mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b p-4">
          <h3 className="flex items-center gap-2 font-semibold">
            <MessagesSquare className="h-4 w-4 text-brand" /> Recent responses
          </h3>
          <Link href="/feedback" className="text-sm font-medium text-brand hover:underline">
            View all feedback
          </Link>
        </div>
        <div className="divide-y">
          {recent.map((r) => (
            <div key={r.id} className="flex items-start gap-3 p-4">
              <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} className="h-8 w-8" />
              <div className="min-w-0 flex-1">
                <p className="text-sm">“{r.verbatim}”</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <SentimentTag sentiment={r.sentiment} />
                  <span className="text-xs text-muted">
                    {r.customer} · {scoreLabel(r)} · {r.channel} · {relativeTime(r.daysAgo)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
