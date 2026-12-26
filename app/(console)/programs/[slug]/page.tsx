import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pencil, MessagesSquare, ChevronRight } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import { AreaLine } from '@/components/charts';
import { VerticalReviewMark } from '@/components/console/VerticalReviewMark';
import {
  RESPONSES,
  PROGRAMS,
  CHANNELS,
  isListening,
  isPaused,
  responseRate,
  sentimentSplit,
  scoreLabel,
  relativeTime,
  programSlug,
  programScoreText,
  programTrend,
} from '@/lib/data';
import { SourceLabel } from '@/components/console/SourceLabel';

export function generateStaticParams() {
  return PROGRAMS.map((p) => ({ slug: programSlug(p.name) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: PROGRAMS.find((p) => programSlug(p.name) === slug)?.name ?? 'Program' };
}

export default async function ProgramDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const program = PROGRAMS.find((p) => programSlug(p.name) === slug);
  if (!program) notFound();

  const rs = RESPONSES.filter((r) => r.program === program.name);
  const sent = sentimentSplit(rs);
  const channels = CHANNELS.map((c) => ({ channel: c, count: rs.filter((r) => r.channel === c).length })).filter((c) => c.count > 0);
  const maxChan = Math.max(...channels.map((c) => c.count), 1);

  const trend = programTrend(program, rs);
  const paused = isPaused(program);
  const listening = isListening(program);
  const rate = responseRate(rs);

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
        subtitle={`${listening ? 'Listening program: reviews people leave unprompted' : `${program.type} survey`} · ${program.metric}`}
        actions={
          <>
            {paused ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-neu/10 px-3 py-2 text-sm font-medium text-neu-ink">
                <span className="h-2 w-2 rounded-full bg-neu" /> Paused {relativeTime(program.pausedDaysAgo!)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-pos/10 px-3 py-2 text-sm font-medium text-pos-ink">
                <span className="h-2 w-2 rounded-full bg-pos" /> Active
              </span>
            )}
            {!listening && (
              <Link
                href={`/programs/${slug}/edit`}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Pencil className="h-4 w-4" /> Edit survey
              </Link>
            )}
          </>
        }
      />

      {/* KPIs */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card className="p-4 sm:p-5">
          <p className="text-sm font-medium text-muted">
            {program.metric} {paused ? 'when paused' : 'now'}
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{programScoreText(program.metric, rs)}</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-sm font-medium text-muted">Responses</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{rs.length.toLocaleString()}</p>
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-sm font-medium text-muted">Response rate</p>
          {rate === null ? (
            <>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-muted">n/a</p>
              <p className="mt-1 text-xs text-muted">Reviews are left unprompted</p>
            </>
          ) : (
            <p className="mt-1 text-3xl font-semibold tracking-tight">{rate}%</p>
          )}
        </Card>
        <Card className="p-4 sm:p-5">
          <p className="text-sm font-medium text-muted">Positive</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-pos-ink">{sent.positive}%</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h3 className="font-semibold">{program.metric} trend</h3>
          <p className="text-xs text-muted">
            {paused
              ? `Score over the days it was collecting, until it paused ${relativeTime(program.pausedDaysAgo!)}`
              : 'Score over the last 90 days'}
            {program.metric === 'CES' && ' · lower is better'}
          </p>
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
              <VerticalReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} segment={r.segment} className="h-8 w-8" />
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
  );
}
