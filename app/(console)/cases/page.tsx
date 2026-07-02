'use client';

import { useState } from 'react';
import { Play, Check, RotateCcw, AlertTriangle, Inbox, CircleDot, CheckCircle2 } from 'lucide-react';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';
import { RESPONSES, relativeTime, scoreLabel, type Response } from '@/lib/data';

type Status = 'open' | 'progress' | 'resolved';
type Priority = 'High' | 'Medium';
type Case = { id: string; response: Response; priority: Priority; assignee: string; status: Status };

const TEAM = ['M. Reyes', 'J. Chen', 'R. Patel', 'S. Okafor'];
const initials = (name: string) => name.replace('.', '').split(' ').map((w) => w[0]).join('');

const severe = (r: Response) =>
  (r.metric === 'NPS' && r.score <= 3) ||
  (r.metric === 'CSAT' && r.score === 1) ||
  (r.metric === 'CES' && r.score === 7);

const INITIAL: Case[] = RESPONSES.filter((r) => r.sentiment === 'negative')
  .slice(0, 15)
  .map((r, i) => ({
    id: `C-${4801 + i}`,
    response: r,
    priority: severe(r) ? 'High' : 'Medium',
    assignee: TEAM[i % TEAM.length],
    status: (i % 3 === 0 ? 'open' : i % 3 === 1 ? 'progress' : 'resolved') as Status,
  }));

const COLUMNS: { id: Status; label: string; icon: typeof Inbox; dot: string }[] = [
  { id: 'open', label: 'Open', icon: Inbox, dot: 'bg-neu' },
  { id: 'progress', label: 'In progress', icon: CircleDot, dot: 'bg-brand' },
  { id: 'resolved', label: 'Resolved', icon: CheckCircle2, dot: 'bg-pos' },
];

export default function CasesPage() {
  const [cases, setCases] = useState<Case[]>(INITIAL);
  const [highOnly, setHighOnly] = useState(false);

  const move = (id: string, status: Status) =>
    setCases((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c)));

  const shown = highOnly ? cases.filter((c) => c.priority === 'High') : cases;
  const count = (s: Status) => cases.filter((c) => c.status === s).length;
  const overdue = cases.filter((c) => c.status !== 'resolved' && c.response.daysAgo > 4).length;

  return (
    <div>
      <PageHead
        title="Cases"
        subtitle="Close the loop on at-risk experiences before they churn."
        actions={
          <button
            onClick={() => setHighOnly((v) => !v)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
              highOnly ? 'border-brand bg-brand-soft text-brand' : 'hover:bg-black/[0.03]'
            }`}
          >
            High priority only
          </button>
        }
      />

      {/* Stats */}
      <div className="mb-4 grid gap-4 sm:grid-cols-4">
        <Stat label="Open" value={count('open')} icon={Inbox} tone="text-neu" />
        <Stat label="In progress" value={count('progress')} icon={CircleDot} tone="text-brand" />
        <Stat label="Resolved" value={count('resolved')} icon={CheckCircle2} tone="text-pos" />
        <Stat label="SLA at risk" value={overdue} icon={AlertTriangle} tone="text-neg" />
      </div>

      {/* Board */}
      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = shown.filter((c) => c.status === col.id);
          return (
            <div key={col.id} className="rounded-xl border bg-background/60">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  {col.label}
                </span>
                <span className="rounded-full bg-card px-2 py-0.5 text-xs font-medium text-muted">
                  {list.length}
                </span>
              </div>
              <div className="space-y-3 p-3 pt-0">
                {list.length === 0 && (
                  <p className="rounded-lg border border-dashed py-8 text-center text-xs text-subtle">
                    Nothing here
                  </p>
                )}
                {list.map((c) => (
                  <CaseCard key={c.id} c={c} onMove={move} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CaseCard({ c, onMove }: { c: Case; onMove: (id: string, s: Status) => void }) {
  const r = c.response;
  return (
    <div className="rounded-lg border bg-card p-3 shadow-sm">
      <div className="flex items-center justify-between">
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
            c.priority === 'High' ? 'bg-neg/10 text-neg' : 'bg-neu/10 text-neu'
          }`}
        >
          {c.priority}
        </span>
        <span className="text-[11px] text-subtle">
          {c.id} · {relativeTime(r.daysAgo)}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm">“{r.verbatim}”</p>
      <p className="mt-1 text-xs text-muted">
        {r.customer} · {scoreLabel(r)} · {r.channel}
      </p>
      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-[10px] font-bold text-brand">
            {initials(c.assignee)}
          </span>
          {c.assignee}
        </span>
        <div className="flex gap-1">
          {c.status === 'open' && (
            <button
              onClick={() => onMove(c.id, 'progress')}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold hover:border-brand hover:text-brand"
            >
              <Play className="h-3 w-3" /> Start
            </button>
          )}
          {c.status !== 'resolved' ? (
            <button
              onClick={() => onMove(c.id, 'resolved')}
              className="inline-flex items-center gap-1 rounded-md bg-pos/10 px-2 py-1 text-xs font-semibold text-pos hover:bg-pos/20"
            >
              <Check className="h-3 w-3" /> Resolve
            </button>
          ) : (
            <button
              onClick={() => onMove(c.id, 'open')}
              className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold text-muted hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" /> Reopen
            </button>
          )}
        </div>
      </div>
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
