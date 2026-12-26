'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Play, Check, RotateCcw, AlertTriangle, Inbox, CircleDot, CheckCircle2, Sparkles, X } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import { ReviewMark } from '@/components/console/ReviewMark';
import { useFocusTrap } from '@/components/console/useFocusTrap';
import { useVertical } from '@/lib/vertical-context';
import { relativeTime, scoreLabel } from '@/lib/data';
import { useCases, type CaseRecord, type CaseStatus } from '@/lib/cases-store';
import { SourceLabel } from '@/components/console/SourceLabel';

const initials = (name: string) => name.replace('.', '').split(' ').map((w) => w[0]).join('');

const COLUMNS: { id: CaseStatus; label: string; icon: typeof Inbox; dot: string }[] = [
  { id: 'open', label: 'Open', icon: Inbox, dot: 'bg-neu' },
  { id: 'progress', label: 'In progress', icon: CircleDot, dot: 'bg-brand' },
  { id: 'resolved', label: 'Resolved', icon: CheckCircle2, dot: 'bg-pos' },
];

export default function CasesPage() {
  const { cases, move } = useCases();
  const [highOnly, setHighOnly] = useState(false);
  const [sort, setSort] = useState<'newest' | 'oldest' | 'priority'>('newest');
  // Below lg the board shows one column at a time.
  const [column, setColumn] = useState<CaseStatus>('open');
  const [selId, setSelId] = useState<string | null>(null);
  const sel = selId ? (cases.find((c) => c.id === selId) ?? null) : null;

  const filteredCases = highOnly ? cases.filter((c) => c.priority === 'High') : cases;
  const shown = [...filteredCases].sort((a, b) =>
    sort === 'oldest'
      ? b.response.daysAgo - a.response.daysAgo
      : sort === 'priority'
        ? (a.priority === 'High' ? 0 : 1) - (b.priority === 'High' ? 0 : 1) || b.response.daysAgo - a.response.daysAgo
        : a.response.daysAgo - b.response.daysAgo,
  );
  const count = (s: CaseStatus) => shown.filter((c) => c.status === s).length;
  const overdue = shown.filter((c) => c.status !== 'resolved' && c.response.daysAgo > 4).length;

  return (
    <div>
      <PageHead
        title="Cases"
        subtitle="Close the loop on at-risk experiences before they churn."
        actions={
          <>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort cases"
            className="rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-brand"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first (SLA)</option>
            <option value="priority">High priority first</option>
          </select>
          <button
            onClick={() => setHighOnly((v) => !v)}
            aria-pressed={highOnly}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
              highOnly ? 'border-brand bg-brand-soft text-brand' : 'hover:bg-black/[0.03]'
            }`}
          >
            High priority only
          </button>
          </>
        }
      />

      {/* Stats */}
      <div className="mb-4 hidden gap-4 sm:grid sm:grid-cols-4">
        <Stat label="Open" value={count('open')} icon={Inbox} tone="text-neu" />
        <Stat label="In progress" value={count('progress')} icon={CircleDot} tone="text-brand" />
        <Stat label="Resolved" value={count('resolved')} icon={CheckCircle2} tone="text-pos" />
        <Stat label="SLA at risk (open 5+ days)" value={overdue} icon={AlertTriangle} tone="text-neg" />
      </div>

      {/* Column picker, in place of the side-by-side board */}
      <div role="group" aria-label="Case status" className="mb-3 flex rounded-lg border bg-card p-0.5 lg:hidden">
        {COLUMNS.map((col) => (
          <button
            key={col.id}
            onClick={() => setColumn(col.id)}
            aria-pressed={column === col.id}
            className={`min-h-11 flex-1 rounded-md text-sm font-medium transition ${column === col.id ? 'bg-brand text-white' : 'text-muted'}`}
          >
            {col.label} <span className="tabular-nums opacity-80">{count(col.id)}</span>
          </button>
        ))}
      </div>
      {overdue > 0 && (
        <p className="mb-3 flex items-center gap-1.5 text-sm text-neg-ink sm:hidden">
          <AlertTriangle className="h-4 w-4" /> {overdue} {overdue === 1 ? 'case' : 'cases'} at risk of missing SLA (open 5+ days)
        </p>
      )}

      {/* Board */}
      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = shown.filter((c) => c.status === col.id);
          return (
            <div key={col.id} className={`rounded-xl lg:border lg:bg-background/60 ${column === col.id ? '' : 'max-lg:hidden'}`}>
              <div className="hidden items-center justify-between px-4 py-3 lg:flex">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  {col.label}
                </span>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-medium text-muted">
                  {list.length}
                </span>
              </div>
              <div className="space-y-3 lg:p-3 lg:pt-0">
                {list.length === 0 && (
                  <p className="rounded-lg border border-dashed py-8 text-center text-xs text-subtle">
                    Nothing here
                  </p>
                )}
                {list.map((c) => (
                  <CaseCard key={c.id} c={c} onMove={move} onOpen={() => setSelId(c.id)} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {sel && <CaseDetail c={sel} onClose={() => setSelId(null)} onMove={move} />}
    </div>
  );
}

function CaseCard({
  c,
  onMove,
  onOpen,
}: {
  c: CaseRecord;
  onMove: (id: string, s: CaseStatus) => void;
  onOpen: () => void;
}) {
  const r = c.response;
  return (
    <div
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Open case ${c.id}`}
      className="cursor-pointer rounded-lg border bg-card p-3 shadow-sm outline-none transition hover:border-brand/50 hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <div className="flex items-center justify-between">
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
            c.priority === 'High' ? 'bg-neg/10 text-neg' : 'bg-neu/10 text-neu'
          }`}
        >
          {c.priority}
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-subtle">
          {c.source === 'reply' && (
            <span className="inline-flex items-center gap-0.5 rounded bg-brand-soft px-1.5 py-0.5 font-semibold text-brand">
              <Sparkles className="h-3 w-3" /> AI reply
            </span>
          )}
          {c.id} · {relativeTime(r.daysAgo)}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm">“{r.verbatim}”</p>
      <p className="mt-1 text-xs text-muted">
        {r.customer} · {scoreLabel(r)} · <SourceLabel r={r} />
      </p>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
            {initials(c.assignee)}
          </span>
          {c.assignee}
        </span>
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          {c.status === 'open' && (
            <button
              onClick={() => onMove(c.id, 'progress')}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs max-sm:min-h-11 max-sm:px-3 font-semibold hover:border-brand hover:text-brand"
            >
              <Play className="h-3 w-3" /> Start
            </button>
          )}
          {c.status !== 'resolved' ? (
            <button
              onClick={() => onMove(c.id, 'resolved')}
              className="inline-flex items-center gap-1 rounded-md bg-pos/10 px-2 py-1 text-xs max-sm:min-h-11 max-sm:px-3 font-semibold text-pos hover:bg-pos/20"
            >
              <Check className="h-3 w-3" /> Resolve
            </button>
          ) : (
            <>
              <span className="mr-auto text-xs text-pos-ink" title="Time from case opened to resolved">
                Resolved in {resolveHours(c.id)}h
              </span>
              <button
                onClick={() => onMove(c.id, 'open')}
                className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs max-sm:min-h-11 max-sm:px-3 font-semibold text-muted hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" /> Reopen
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Deterministic demo time-to-resolve, in hours.
const resolveHours = (id: string) => 2 + ((Number(id.replace(/\D/g, '')) * 7) % 30);

const STATUS_LABEL: Record<CaseStatus, string> = { open: 'Open', progress: 'In progress', resolved: 'Resolved' };

function CaseDetail({
  c,
  onClose,
  onMove,
}: {
  c: CaseRecord;
  onClose: () => void;
  onMove: (id: string, s: CaseStatus) => void;
}) {
  const r = c.response;
  const { vertical } = useVertical();
  const ref = useFocusTrap<HTMLElement>(onClose);
  const effort = r.sentiment === 'negative' ? 'High' : r.sentiment === 'neutral' ? 'Medium' : 'Low';
  const intent = r.sentiment === 'negative' ? 'Churn risk' : r.sentiment === 'positive' ? 'Advocate' : 'Neutral';

  return (
    <div className="fixed inset-0 z-50">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/40" tabIndex={-1} />
      <aside
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={`Case ${c.id}`}
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-card shadow-2xl"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b px-5">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold">Case {c.id}</h2>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                c.priority === 'High' ? 'bg-neg/10 text-neg-ink' : 'bg-neu/10 text-neu-ink'
              }`}
            >
              {c.priority}
            </span>
          </div>
          <button aria-label="Close" onClick={onClose} className="-mr-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-black/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="flex items-center gap-3">
            <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} segment={r.segment} sources={vertical} className="h-11 w-11" />
            <div>
              <p className="font-medium">{r.customer}</p>
              <p className="text-xs text-muted">
                <SourceLabel r={r} /> · {r.segment} · {relativeTime(r.daysAgo)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <span className="rounded-lg bg-background px-3 py-1.5 text-sm font-semibold">{scoreLabel(r)}</span>
            <SentimentTag sentiment={r.sentiment} />
          </div>

          <blockquote className="mt-4 rounded-xl border bg-background p-4 text-[15px] leading-relaxed">
            “{r.verbatim}”
          </blockquote>

          <div className="mt-5">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
              <Sparkles className="h-3.5 w-3.5 text-brand" /> AI analysis
            </p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { l: 'Sentiment', v: r.sentiment[0].toUpperCase() + r.sentiment.slice(1) },
                { l: 'Effort', v: effort },
                { l: 'Intent', v: intent },
              ].map((x) => (
                <div key={x.l} className="rounded-lg border p-2.5">
                  <p className="text-[11px] uppercase tracking-wide text-muted">{x.l}</p>
                  <p className="mt-0.5 text-sm font-semibold">{x.v}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Themes</p>
            <div className="flex flex-wrap gap-1.5">
              {r.themes.map((t) => (
                <span key={t} className="rounded-md bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-2 rounded-xl border p-4 text-sm">
            {[
              ['Status', STATUS_LABEL[c.status]],
              ['Priority', c.priority],
              ['Assignee', c.assignee],
              ['Source', c.source === 'reply' ? 'AI reply' : 'Detractor alert'],
            ].map(([l, v]) => (
              <div key={l} className="flex justify-between">
                <span className="text-muted">{l}</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
          </div>

          <Link
            href={`/customers?c=${encodeURIComponent(r.customer)}`}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
          >
            View customer profile →
          </Link>
        </div>

        <div className="shrink-0 border-t p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex gap-2">
            {c.status === 'open' && (
              <button
                onClick={() => onMove(c.id, 'progress')}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold hover:bg-black/[0.03]"
              >
                <Play className="h-4 w-4" /> Start
              </button>
            )}
            {c.status !== 'resolved' ? (
              <button
                onClick={() => onMove(c.id, 'resolved')}
                className="flex flex-[2] items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Check className="h-4 w-4" /> Mark resolved
              </button>
            ) : (
              <button
                onClick={() => onMove(c.id, 'open')}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold hover:bg-black/[0.03]"
              >
                <RotateCcw className="h-4 w-4" /> Reopen
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof Inbox;
  tone: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className={`grid h-10 w-10 place-items-center rounded-lg bg-background ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-2xl font-semibold">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </Card>
  );
}
