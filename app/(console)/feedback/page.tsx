'use client';

import { Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Star,
  ChevronUp,
  ChevronDown,
  CornerUpLeft,
  Bell,
  Sparkles,
  X,
  RotateCcw,
  Copy,
  Check,
  Send,
  Loader2,
  Lock,
  StickyNote,
  Pencil,
  AlertTriangle,
  CheckCheck,
  ExternalLink,
} from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card, SentimentTag } from '@/components/console/ui';
import { ReviewMark } from '@/components/console/ReviewMark';
import { ScoreFace } from '@/components/console/ScoreFace';
import { useFocusTrap } from '@/components/console/useFocusTrap';
import { useCases } from '@/lib/cases-store';
import {
  RESPONSES,
  minutesOfDay,
  TIME_ZONE_LABEL,
  scoreLabel,
  relativeTime,
  guestName,
  propertyOf,
  overallScore,
  serviceScore,
  responseDateTime,
  checkoutDate,
  npsSegmentLabel,
  surveyMethod,
  corpName,
  orderNumber,
  productOf,
  fulfillment,
  customerType,
  nights,
  guestCountry,
  guestEmail,
  type Response,
} from '@/lib/data';
import {
  draftReply,
  defaultTone,
  loadVoice,
  TONES,
  type BrandVoice,
  type Tone,
} from '@/lib/reply';
import { useVertical } from '@/lib/vertical-context';
import { isPublicChannel, replyDestination, sourceDetail } from '@/lib/sources';
import { SourceLabel } from '@/components/console/SourceLabel';

const idn = (r: Response) => Number(r.id.slice(1));

const PAGE_SIZE = 25;

type ActivityEntry = {
  id: number;
  kind: 'reply' | 'note';
  tone?: Tone;
  body: string;
  author: string;
  when: string;
  caseId?: string | null;
  postedOn?: string; // set when the reply was posted off-platform and marked here
};

type StatusFilter = 'all' | 'new' | 'responded' | 'alerted';
type SortKey = 'date' | 'overall' | 'service';

// Deterministic seeds so New / Starred / Alerted columns aren't empty on load.
const SEED_STARRED = new Set(RESPONSES.filter((r) => idn(r) % 23 === 0).map((r) => r.id));
const SEED_READ = new Set(RESPONSES.filter((r) => idn(r) % 3 === 0).map((r) => r.id));
const SEED_ALERTS = new Set(
  RESPONSES.filter((r) => r.sentiment === 'negative').filter((_, i) => i % 3 === 0).map((r) => r.id),
);

// /feedback?q=<text> (from the top-bar search) filters to matching comments.
// The prerendered HTML shows the unfiltered list; the query applies on the client.
export default function FeedbackPage() {
  return (
    <Suspense fallback={<FeedbackView q="" />}>
      <FeedbackWithQuery />
    </Suspense>
  );
}

function FeedbackWithQuery() {
  const q = useSearchParams().get('q')?.trim() ?? '';
  return <FeedbackView key={q} q={q} />;
}

function FeedbackView({ q }: { q: string }) {
  const { cases } = useCases();
  const caseByResponse = useMemo(() => new Map(cases.map((c) => [c.response.id, c.id])), [cases]);
  const { vertical, orgName } = useVertical();
  const [status, setStatus] = useState<StatusFilter>('all');
  const [tag, setTag] = useState<'all' | 'starred'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDesc, setSortDesc] = useState(true);
  const [page, setPage] = useState(0);
  const [showFull, setShowFull] = useState(false);

  const [starred, setStarred] = useState<Set<string>>(() => new Set(SEED_STARRED));
  const [read, setRead] = useState<Set<string>>(() => new Set(SEED_READ));
  const [alerts, setAlerts] = useState<Set<string>>(() => new Set(SEED_ALERTS));
  const [repliedTo, setRepliedTo] = useState<Set<string>>(() => new Set());
  const [activity, setActivity] = useState<Record<string, ActivityEntry[]>>({});
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [active, setActive] = useState<Response | null>(null);
  const entrySeq = useRef(1);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    const rows = RESPONSES.filter((r) => {
      if (needle && !`${r.verbatim} ${r.customer}`.toLowerCase().includes(needle)) return false;
      if (tag === 'starred' && !starred.has(r.id)) return false;
      if (status === 'new') return !read.has(r.id) && !repliedTo.has(r.id);
      if (status === 'responded') return repliedTo.has(r.id);
      if (status === 'alerted') return alerts.has(r.id);
      return true;
    });
    // Higher = ranks first. For date, newer (smaller daysAgo) ranks higher; the
    // intra-day term mirrors responseDateTime's stamp so ties match the shown time.
    const val = (r: Response) =>
      sortKey === 'date'
        ? -(r.daysAgo * 1440) + minutesOfDay(r)
        : sortKey === 'overall'
          ? overallScore(r)
          : (serviceScore(r) ?? -1);
    rows.sort((a, b) => {
      const d = val(a) - val(b);
      return sortDesc ? -d : d;
    });
    return rows;
  }, [q, status, tag, sortKey, sortDesc, starred, read, alerts, repliedTo]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const clampedPage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(clampedPage * PAGE_SIZE, clampedPage * PAGE_SIZE + PAGE_SIZE);
  const from = filtered.length === 0 ? 0 : clampedPage * PAGE_SIZE + 1;
  const to = Math.min(filtered.length, (clampedPage + 1) * PAGE_SIZE);

  const pageIds = pageRows.map((r) => r.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const someSelected = selected.size > 0;

  const toggleSelectAll = () =>
    setSelected((s) => {
      const next = new Set(s);
      if (allSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  const toggleSelect = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleStar = (id: string) =>
    setStarred((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const markAsRead = () => {
    setRead((s) => new Set([...s, ...selected]));
    setSelected(new Set());
  };
  const assignAlert = () => {
    setAlerts((s) => new Set([...s, ...selected]));
    setSelected(new Set());
  };

  const openRow = (r: Response) => {
    setRead((s) => (s.has(r.id) ? s : new Set(s).add(r.id)));
    setActive(r);
  };

  const addActivity = (id: string, entry: Omit<ActivityEntry, 'id'>) =>
    setActivity((a) => ({ ...a, [id]: [{ id: entrySeq.current++, ...entry }, ...(a[id] ?? [])] }));

  const setSort = (key: SortKey) => {
    if (key === sortKey) setSortDesc((d) => !d);
    else {
      setSortKey(key);
      setSortDesc(true);
    }
  };

  const sortIndicator = (key: SortKey) =>
    key === sortKey ? (
      sortDesc ? (
        <ChevronDown className="h-3.5 w-3.5" />
      ) : (
        <ChevronUp className="h-3.5 w-3.5" />
      )
    ) : (
      <ChevronsUpDownIcon />
    );

  return (
    <div>
      <PageHead title="Feedback" subtitle="Every response, across every channel." />

      {/* Records bar + comment toggles */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Records <span className="font-medium text-foreground">{from}–{to}</span> of{' '}
          <span className="font-medium text-foreground">{filtered.length.toLocaleString()}</span>
          {q && (
            <span className="ml-2 inline-flex items-center gap-1.5 rounded-full bg-brand-soft py-0.5 pl-2.5 pr-1 text-xs font-medium text-brand">
              Matching “{q}”
              <Link href="/feedback" aria-label="Clear search" className="grid h-4 w-4 place-items-center rounded-full hover:bg-brand/15">
                <X className="h-3 w-3" />
              </Link>
            </span>
          )}
        </p>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={showFull}
            onChange={(e) => setShowFull(e.target.checked)}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          Show full comments
        </label>
      </div>

      {/* Toolbar: filters + bulk actions */}
      <Card className="mb-4 flex flex-wrap items-center gap-4 p-3">
        <Dropdown
          label="Statuses"
          value={status}
          onChange={(v) => {
            setStatus(v as StatusFilter);
            setPage(0);
          }}
          options={[
            { v: 'all', l: 'All' },
            { v: 'new', l: 'New' },
            { v: 'responded', l: 'Responded' },
            { v: 'alerted', l: 'Alerted' },
          ]}
        />
        <Dropdown
          label={
            <span className="inline-flex items-center gap-1">
              Tags <Pencil className="h-3 w-3 text-subtle" />
            </span>
          }
          value={tag}
          onChange={(v) => {
            setTag(v as 'all' | 'starred');
            setPage(0);
          }}
          options={[
            { v: 'all', l: 'All' },
            { v: 'starred', l: 'Starred' },
          ]}
        />
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={markAsRead}
            disabled={!someSelected}
            className="rounded-full border px-4 py-1.5 text-sm font-medium transition hover:bg-black/[0.03] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Mark As Read
          </button>
          <button
            onClick={assignAlert}
            disabled={!someSelected}
            className="rounded-full border px-4 py-1.5 text-sm font-medium transition hover:bg-black/[0.03] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Assign Alert
          </button>
        </div>
      </Card>

      {/* Table */}
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted">
              <th scope="col" className="w-10 px-3 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
              </th>
              <th scope="col" className="w-10 py-3">Tag</th>
              <th scope="col" className="py-3 font-medium">{vertical.labels.orderNoun} #</th>
              <SortableTh label="Overall Score" active={sortKey === 'overall'} desc={sortDesc} onClick={() => setSort('overall')} indicator={sortIndicator('overall')} />
              <th scope="col" className="py-3 font-medium">{vertical.labels.customer}</th>
              <SortableTh label={`Received (${TIME_ZONE_LABEL})`} active={sortKey === 'date'} desc={sortDesc} onClick={() => setSort('date')} indicator={sortIndicator('date')} />
              <SortableTh label="Overall Service" active={sortKey === 'service'} desc={sortDesc} onClick={() => setSort('service')} indicator={sortIndicator('service')} />
              <th scope="col" className="py-3 font-medium">Comments</th>
              <th scope="col" className="py-3 font-medium">Alert</th>
              <th scope="col" className="py-3 pr-4 text-right font-medium">Activity</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-24 text-center text-sm text-muted">
                  No responses match your filters.
                </td>
              </tr>
            ) : (
              pageRows.map((r) => {
                const replied = repliedTo.has(r.id);
                const unread = !read.has(r.id) && !replied;
                const svc = serviceScore(r);
                const alertState: 'closed' | 'open' | null = replied
                  ? 'closed'
                  : alerts.has(r.id)
                    ? 'open'
                    : null;
                const acts = activity[r.id]?.length ?? 0;
                return (
                  <tr
                    key={r.id}
                    onClick={() => openRow(r)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openRow(r);
                      }
                    }}
                    tabIndex={0}
                    aria-label={`Open response from ${r.customer}`}
                    className="cursor-pointer border-b outline-none transition last:border-0 hover:bg-black/[0.015] focus-visible:bg-brand-soft"
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.customer}`}
                        checked={selected.has(r.id)}
                        onChange={() => toggleSelect(r.id)}
                        className="h-4 w-4 accent-[var(--brand)]"
                      />
                    </td>
                    <td className="py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        {unread && <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-label="Unread" />}
                        <button
                          onClick={() => toggleStar(r.id)}
                          aria-label={starred.has(r.id) ? 'Remove star' : 'Add star'}
                          aria-pressed={starred.has(r.id)}
                          className="text-subtle transition hover:text-neu"
                        >
                          <Star className={`h-4 w-4 ${starred.has(r.id) ? 'fill-neu text-neu' : ''}`} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 font-mono text-xs text-muted">{orderNumber(r, vertical.orderPrefix)}</td>
                    <td className="py-3">
                      <span className="inline-flex items-center gap-2">
                        <ScoreFace sentiment={r.sentiment} className="h-6 w-6" />
                        <span className="font-semibold">{overallScore(r)}</span>
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`block ${unread ? 'font-semibold' : 'font-medium text-foreground'}`}>{guestName(r)}</span>
                      <span className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-xs text-muted">
                        {isPublicChannel(r.channel) && (
                          <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} sources={vertical.reviewSources} ring="neutral" className="h-4 w-4" />
                        )}
                        <SourceLabel r={r} />
                      </span>
                    </td>
                    <td className="py-3 text-muted">{responseDateTime(r).dateTime}</td>
                    <td className="py-3 font-medium">{svc ?? <span className="text-subtle">—</span>}</td>
                    <td className="max-w-[280px] py-3 pr-4">
                      {r.verbatim ? (
                        <p className={`text-foreground ${showFull ? '' : 'line-clamp-1'}`}>{r.verbatim}</p>
                      ) : (
                        <span className="text-subtle">—</span>
                      )}
                    </td>
                    <td className="py-3">
                      {alertState === 'closed' ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-background px-2 py-1 text-[11px] font-semibold text-muted">
                          <Lock className="h-3 w-3" /> CLOSED
                        </span>
                      ) : alertState === 'open' ? (
                        caseByResponse.has(r.id) ? (
                          <Link
                            href="/cases"
                            onClick={(e) => e.stopPropagation()}
                            title="Open the linked case on the cases board"
                            className="inline-flex items-center gap-1 rounded-md bg-neg/10 px-2 py-1 text-[11px] font-semibold text-neg-ink hover:underline"
                          >
                            <Bell className="h-3 w-3" /> OPEN · {caseByResponse.get(r.id)}
                          </Link>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-neg/10 px-2 py-1 text-[11px] font-semibold text-neg-ink">
                            <Bell className="h-3 w-3" /> OPEN
                          </span>
                        )
                      ) : (
                        <span className="text-subtle">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {acts > 0 && <span className="text-xs text-muted">{acts}</span>}
                        <button
                          onClick={() => openRow(r)}
                          aria-label={`Respond to ${r.customer}`}
                          className={`rounded-md p-1 transition hover:bg-brand-soft ${replied ? 'text-pos-ink' : 'text-brand'}`}
                        >
                          <CornerUpLeft className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </Card>

      {/* Pagination */}
      {filtered.length > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">
            Page {clampedPage + 1} of {pageCount}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(0, clampedPage - 1))}
              disabled={clampedPage === 0}
              className="rounded-lg border px-3 py-1.5 font-medium transition hover:bg-black/[0.03] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(Math.min(pageCount - 1, clampedPage + 1))}
              disabled={clampedPage >= pageCount - 1}
              className="rounded-lg border px-3 py-1.5 font-medium transition hover:bg-black/[0.03] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {active && (
        <ResponseDetail
          response={active}
          replied={repliedTo.has(active.id)}
          alerted={alerts.has(active.id)}
          starred={starred.has(active.id)}
          entries={activity[active.id] ?? []}
          onToggleStar={() => toggleStar(active.id)}
          onAddNote={(body) =>
            addActivity(active.id, { kind: 'note', body, author: `Avery Rowe · ${orgName} CX`, when: 'just now' })
          }
          onReplied={(entry) => {
            setRepliedTo((s) => new Set(s).add(active.id));
            addActivity(active.id, entry);
          }}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}

function ChevronsUpDownIcon() {
  return (
    <span className="inline-flex flex-col text-subtle">
      <ChevronUp className="h-3 w-3 -mb-1" />
      <ChevronDown className="h-3 w-3" />
    </span>
  );
}

function SortableTh({
  label,
  active,
  desc,
  onClick,
  indicator,
}: {
  label: string;
  active: boolean;
  desc: boolean;
  onClick: () => void;
  indicator: React.ReactNode;
}) {
  return (
    <th
      scope="col"
      aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}
      className="py-3 font-medium"
    >
      <button onClick={onClick} className="inline-flex items-center gap-1 hover:text-foreground">
        {label}
        {indicator}
      </button>
    </th>
  );
}

function Dropdown({
  label,
  value,
  onChange,
  options,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  options: { v: string; l: string }[];
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      <span>{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-w-[150px] appearance-none rounded-full border bg-card px-4 py-2 pr-9 text-sm text-foreground outline-none focus:border-brand"
        >
          {options.map((o) => (
            <option key={o.v} value={o.v}>
              {o.l}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
      </div>
    </label>
  );
}

// ---------------------------------------------------------------------------

function ResponseDetail({
  response: r,
  replied,
  alerted,
  starred,
  entries,
  onToggleStar,
  onAddNote,
  onReplied,
  onClose,
}: {
  response: Response;
  replied: boolean;
  alerted: boolean;
  starred: boolean;
  entries: ActivityEntry[];
  onToggleStar: () => void;
  onAddNote: (body: string) => void;
  onReplied: (entry: ActivityEntry) => void;
  onClose: () => void;
}) {
  const { logReply } = useCases();
  const { vertical, orgName } = useVertical();
  const [sending, setSending] = useState(false);
  const requestClose = () => {
    if (!sending) onClose();
  };
  const dialogRef = useFocusTrap<HTMLDivElement>(requestClose);
  const headingId = useId();
  const [responding, setResponding] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const prop = propertyOf(r, vertical.stores);
  const when = responseDateTime(r);
  const effort = r.sentiment === 'negative' ? 'High' : r.sentiment === 'neutral' ? 'Medium' : 'Low';
  const intent = r.sentiment === 'negative' ? 'Churn risk' : r.sentiment === 'positive' ? 'Advocate' : 'Neutral';

  const handleSend = ({
    text,
    tone,
    logToCase,
    ai,
    postedOn,
  }: {
    text: string;
    tone: Tone;
    logToCase: boolean;
    ai: boolean;
    postedOn?: string;
  }) => {
    const caseId = logToCase ? logReply(r) : null;
    const author = `Avery Rowe · ${orgName} CX`;
    // Marking stores who and when, so the case can be resolved with an audit trail.
    const when = postedOn
      ? `${new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Los_Angeles',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }).format(new Date())} PT`
      : 'just now';
    onReplied({
      id: 0, // replaced by parent
      kind: 'reply',
      tone: ai ? tone : undefined,
      body: text,
      author,
      when,
      caseId,
      postedOn,
    });
    setSending(false);
    setResponding(false);
    setBanner(
      postedOn
        ? `Marked as replied on ${postedOn} by Avery Rowe, ${when}${caseId ? ` · logged to case ${caseId}` : ''}.`
        : `Loop closed — reply sent to ${r.customer.split(' ')[0]} on ${r.channel}${
            caseId ? ` · logged to case ${caseId}` : ''
          }.`,
    );
  };

  const stayInfo: [string, React.ReactNode][][] = [
    [
      [vertical.labels.customer, r.customer],
      ['Loyalty tier', customerType(r, vertical.loyalty)],
      ['Email', guestEmail(r)],
      [`${vertical.labels.orderNoun} date`, checkoutDate(r)],
      ['Net Promoter Segment', npsSegmentLabel(r)],
      [vertical.labels.acquisition, corpName(r, vertical.acquisition)],
    ],
    [
      [vertical.labels.orderNumber, orderNumber(r, vertical.orderPrefix)],
      [vertical.labels.item, productOf(r, vertical.products, vertical.sizeUnit)],
      ['Fulfillment', fulfillment(r, vertical.fulfillment)],
      [`${vertical.labels.location} / channel`, prop.name],
      // Public feedback wasn't a survey: say exactly where it was left.
      sourceDetail(r, vertical.reviewSources)
        ? ['Source', sourceDetail(r, vertical.reviewSources)!.detail]
        : ['Survey method', surveyMethod(r)],
      [vertical.labels.units, String(nights(r))],
      ['Country', guestCountry(r)],
    ],
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-black/40 p-0 sm:p-6">
      <button aria-label="Close" onClick={requestClose} className="absolute inset-0" tabIndex={-1} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="relative z-10 my-0 h-fit w-full max-w-5xl rounded-none bg-card shadow-2xl sm:my-auto sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b p-5">
          <div className="flex items-start gap-4">
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1.5">
                <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} sources={vertical.reviewSources} ring="neutral" className="h-9 w-9" />
                <span className="text-lg font-semibold">
                  {overallScore(r)}
                  <span className="text-sm font-normal text-muted">/10</span>
                </span>
              </div>
            </div>
            <div className="border-l pl-4">
              <h2 id={headingId} className="font-semibold">
                {r.customer}
              </h2>
              <p className="text-sm text-muted">
                {vertical.labels.orderNoun} {orderNumber(r, vertical.orderPrefix)} · {prop.name} · {productOf(r, vertical.products, vertical.sizeUnit)}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 text-right">
            <button aria-label="Close" onClick={requestClose} className="rounded-lg p-1 hover:bg-black/5">
              <X className="h-5 w-5" />
            </button>
            <p className="text-xs text-muted">
              {when.date} at {when.time}
            </p>
            <button
              onClick={onToggleStar}
              aria-pressed={starred}
              aria-label={starred ? 'Remove star' : 'Add star'}
              className="text-subtle transition hover:text-neu"
            >
              <Star className={`h-4 w-4 ${starred ? 'fill-neu text-neu' : ''}`} />
            </button>
            <span className="text-xs text-brand">{subscribed ? '1 subscriber' : '0 subscribers'}</span>
          </div>
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 border-b bg-background/40 p-4">
          <button
            onClick={() => {
              setResponding((v) => !v);
              setNoteOpen(false);
            }}
            disabled={replied && !responding}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" /> {replied ? 'Replied' : 'Respond'}
            {!replied && <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            onClick={() => {
              setNoteOpen((v) => !v);
              setResponding(false);
            }}
            className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium text-brand transition hover:bg-black/[0.03]"
          >
            <StickyNote className="h-4 w-4" /> Add Note
          </button>
          <button
            onClick={() => setSubscribed((v) => !v)}
            aria-pressed={subscribed}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition hover:bg-black/[0.03] ${
              subscribed ? 'border-brand bg-brand-soft text-brand' : 'text-brand'
            }`}
          >
            <Bell className="h-4 w-4" /> {subscribed ? 'Subscribed' : 'Subscribe'}
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {banner && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-pos/30 bg-pos/5 p-3 text-sm">
              <Check className="h-5 w-5 shrink-0 text-pos-ink" />
              <span>{banner}</span>
            </div>
          )}

          {/* The comment */}
          {r.verbatim && (
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <SentimentTag sentiment={r.sentiment} />
                <span className="text-xs text-muted">{scoreLabel(r)} · <SourceLabel r={r} long /> · {r.program}</span>
                {alerted && !replied && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-neg/10 px-2 py-0.5 text-[11px] font-semibold text-neg-ink">
                    <Bell className="h-3 w-3" /> Alert open
                  </span>
                )}
              </div>
              <blockquote className="rounded-xl border bg-background p-4 text-[15px] leading-relaxed">
                “{r.verbatim}”
              </blockquote>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {r.themes.map((t) => (
                  <span key={t} className="rounded-md bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Respond composer */}
          {responding && (
            <ReplyComposer
              response={r}
              onSend={handleSend}
              onCancel={() => setResponding(false)}
              onSendingChange={setSending}
            />
          )}

          {/* Add note */}
          {noteOpen && (
            <div className="rounded-xl border bg-background p-4">
              <label htmlFor="note-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                Internal note
              </label>
              <textarea
                id="note-input"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
                placeholder="Add a note for your team…"
                className="w-full resize-none rounded-lg border bg-card p-3 text-sm outline-none focus:border-brand"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button
                  onClick={() => {
                    setNoteText('');
                    setNoteOpen(false);
                  }}
                  className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-black/[0.03]"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const t = noteText.trim();
                    if (!t) return;
                    onAddNote(t);
                    setNoteText('');
                    setNoteOpen(false);
                  }}
                  className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110"
                >
                  Save note
                </button>
              </div>
            </div>
          )}

          {/* Order details */}
          <section>
            <h3 className="mb-3 text-base font-semibold">{vertical.labels.detailTitle}</h3>
            <div className="grid gap-x-10 gap-y-0 sm:grid-cols-2">
              {stayInfo.map((col, i) => (
                <div key={i}>
                  {col.map(([label, value]) => (
                    <InfoRow key={label} label={label} value={value} />
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* AI insights */}
          <section>
            <h3 className="mb-3 flex items-center gap-1.5 text-base font-semibold">
              <Sparkles className="h-4 w-4 text-brand" /> AI insights
            </h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { l: 'Sentiment', v: r.sentiment[0].toUpperCase() + r.sentiment.slice(1) },
                { l: 'Customer effort', v: effort },
                { l: 'Intent', v: intent },
              ].map((x) => (
                <div key={x.l} className="rounded-lg border p-3">
                  <p className="text-[11px] uppercase tracking-wide text-muted">{x.l}</p>
                  <p className="mt-0.5 text-sm font-semibold">{x.v}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Activity */}
          <section>
            <h3 className="mb-3 text-base font-semibold">Activity</h3>
            {entries.length === 0 ? (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted">
                No activity yet. Use Respond to send a reply, or Add Note for your team.
              </p>
            ) : (
              <div className="space-y-5">
                {entries.map((e) => (
                  <ActivityRow key={e.id} entry={e} property={prop} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b py-2.5 text-sm last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function ActivityRow({ entry: e, property }: { entry: ActivityEntry; property: { id: string; name: string } }) {
  if (e.kind === 'note') {
    return (
      <div className="flex gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-neu/10 text-neu-ink">
          <StickyNote className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">Note added</p>
          <p className="text-xs text-muted">
            {e.when} · {e.author}
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm text-foreground">{e.body}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-white">
        <CornerUpLeft className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {e.postedOn ? `Marked as replied on ${e.postedOn}` : `Reply Sent${e.tone ? ` · ${e.tone}` : ''} — Thank You`}
        </p>
        <p className="text-xs text-muted">
          {e.when} · {e.author}
          {e.caseId ? (
            <>
              {' · '}
              <Link href="/cases" className="font-medium text-brand hover:underline">
                logged to case {e.caseId} · Resolved
              </Link>
            </>
          ) : null}
        </p>
        {e.postedOn ? (
          <p className="mt-2 text-sm text-muted">Posted publicly:</p>
        ) : (
          <p className="mt-2 text-sm">
            <span className="text-muted">Subject:</span> Re: your recent stay — {property.name}
          </p>
        )}
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-brand">{e.body}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

type Stage = 'compose' | 'confirm' | 'sending';

function ReplyComposer({
  response: r,
  onSend,
  onCancel,
  onSendingChange,
}: {
  response: Response;
  onSend: (args: { text: string; tone: Tone; logToCase: boolean; ai: boolean; postedOn?: string }) => void;
  onCancel: () => void;
  onSendingChange: (sending: boolean) => void;
}) {
  const { vertical } = useVertical();
  const [voice] = useState<BrandVoice>(() => loadVoice());
  const [tone, setTone] = useState<Tone>(() => defaultTone(r));
  const [variant, setVariant] = useState(0);
  const [generated, setGenerated] = useState(false);
  // Social and Review replies are posted on the platform, not sent from Sentia.
  // A direct message is answered privately, in the platform's inbox.
  const offPlatform = isPublicChannel(r.channel);
  const src = sourceDetail(r, vertical.reviewSources);
  const source = src?.platform ?? null;
  const kind = src?.kind;
  const isDm = kind === 'message';
  const pool = vertical.reviewSources;
  const gen = useMemo(
    () => draftReply(r, voice, tone, variant, sourceDetail(r, pool)?.kind),
    [r, voice, tone, variant, pool],
  );
  const dest = replyDestination(source, r.id);
  const where =
    source === 'App store' ? 'the app store' : (source ?? (r.channel === 'Social' ? 'the social network' : 'the review site'));
  const conflicts = gen.appliedVoice.avoided.filter((p) => r.verbatim.toLowerCase().includes(p.toLowerCase()));

  const [text, setText] = useState('');
  const [dirty, setDirty] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [stage, setStage] = useState<Stage>('compose');
  const [groundingOpen, setGroundingOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [logToCase, setLogToCase] = useState(r.sentiment === 'negative');
  const [pendingReplace, setPendingReplace] = useState<null | { tone?: Tone; regen?: boolean; generate?: boolean }>(null);

  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const groundingId = useId();
  const frozen = stage !== 'compose';

  // Reveal only runs once the analyst opts into AI generation. State updates are
  // scheduled on the next frame (and then the interval), never synchronously in
  // the effect body.
  useEffect(() => {
    if (!generated) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = gen.draft.length;
    const step = Math.max(2, Math.ceil(total / 70));
    const frame = window.requestAnimationFrame(() => {
      setText(gen.draft);
      setDirty(false);
      if (reduce) {
        setRevealed(total);
        setRevealing(false);
        return;
      }
      setRevealed(0);
      setRevealing(true);
      let i = 0;
      intervalRef.current = window.setInterval(() => {
        i = Math.min(total, i + step);
        setRevealed(i);
        if (i >= total) {
          if (intervalRef.current) window.clearInterval(intervalRef.current);
          intervalRef.current = null;
          setRevealing(false);
        }
      }, 16);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [gen.draft, generated]);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  const stopReveal = () => {
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    intervalRef.current = null;
    setRevealed(gen.draft.length);
    setRevealing(false);
  };

  const generate = () => {
    if (frozen) return;
    if (text.trim()) return setPendingReplace({ generate: true });
    setGenerated(true);
  };
  const changeTone = (t: Tone) => {
    if (t === tone || revealing || frozen) return;
    if (dirty) return setPendingReplace({ tone: t });
    setTone(t);
    setVariant(0);
  };
  const bumpVariant = () => {
    let v = variant;
    for (let i = 0; i < 20; i++) {
      v += 1;
      if (draftReply(r, voice, tone, v, kind).draft !== gen.draft) break;
    }
    setVariant(v);
  };
  const regenerate = () => {
    if (revealing || frozen) return;
    if (dirty) return setPendingReplace({ regen: true });
    bumpVariant();
  };
  const applyReplace = () => {
    if (!pendingReplace) return;
    if (pendingReplace.generate) {
      setGenerated(true);
    } else if (pendingReplace.tone) {
      setTone(pendingReplace.tone);
      setVariant(0);
    } else {
      bumpVariant();
    }
    setPendingReplace(null);
  };
  const copy = () => {
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      /* ignore */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };
  const send = () => {
    setStage('sending');
    onSendingChange(true);
    const postedOn = offPlatform ? where : undefined;
    timeoutRef.current = window.setTimeout(() => onSend({ text, tone, logToCase, ai: generated, postedOn }), 650);
  };

  const first = r.customer.split(' ')[0];
  const canSend = text.trim().length > 0 && !revealing;

  return (
    <div className="rounded-2xl border border-brand/30 bg-brand-soft/30 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          {generated ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-brand" /> AI draft
              {dirty && (
                <span className="ml-1 rounded-full bg-card px-2 py-0.5 text-[10px] font-medium normal-case text-muted">
                  Edited
                </span>
              )}
            </>
          ) : (
            <>
              <CornerUpLeft className="h-3.5 w-3.5 text-brand" /> Your reply
            </>
          )}
        </p>
        {generated && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              gen.confidence === 'High' ? 'bg-brand-soft text-brand' : 'bg-neu/10 text-neu-ink'
            }`}
          >
            {gen.confidence} confidence
          </span>
        )}
      </div>

      {/* Grounding — only once AI has drafted */}
      {generated && (
        <div className="mt-3 overflow-hidden rounded-xl border bg-card">
          <button
            onClick={() => setGroundingOpen((o) => !o)}
            aria-expanded={groundingOpen}
            aria-controls={groundingId}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
          >
            <span className="text-xs font-semibold">Grounded in your data</span>
            <ChevronDown className={`h-4 w-4 text-muted transition ${groundingOpen ? 'rotate-180' : ''}`} />
          </button>
          {groundingOpen && (
            <div id={groundingId} className="space-y-3 border-t p-3.5">
              <p className="text-[13px] leading-relaxed text-muted">
                {gen.firstSeen ? (
                  <>
                    This is the first review we’ve seen about “{gen.primaryTheme}” — drafted from your{' '}
                    <span className="font-medium text-foreground">{voice.brand}</span> brand voice.
                  </>
                ) : (
                  <>
                    Drafted from <span className="font-medium text-foreground">{voice.brand}</span> brand voice +{' '}
                    {gen.references.length} similar review{gen.references.length === 1 ? '' : 's'} about “{gen.primaryTheme}”.
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                  {gen.themeCount} mentions of {gen.primaryTheme}
                </span>
                {gen.exactCount > 1 && (
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                    Exact wording seen {gen.exactCount}×
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {gen.references.map((c, i) => (
                  <div
                    key={c.id}
                    className="animate-rise rounded-lg border bg-background p-2.5"
                    style={{ animationDelay: `${i * 90}ms` }}
                  >
                    <div className="flex items-start gap-2">
                      <ReviewMark sentiment={c.sentiment} channel={c.channel} program={c.program} id={c.id} sources={vertical.reviewSources} className="h-7 w-7" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px]">“{c.verbatim}”</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                          <span>{c.customer}</span>·<span>{relativeTime(c.daysAgo)}</span>
                          {c.exact && (
                            <span className="rounded bg-brand-soft px-1.5 py-0.5 font-medium text-brand">exact match</span>
                          )}
                          {c.sentiment !== r.sentiment && <SentimentTag sentiment={c.sentiment} />}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-2.5 text-[11px] leading-relaxed text-muted">
                <p>
                  <span className="font-medium text-foreground">Voice:</span> {gen.appliedVoice.name} · {gen.appliedVoice.doPhrase}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-1">
                  <span className="font-medium text-foreground">Avoided:</span>
                  {gen.appliedVoice.avoided.map((a) => (
                    <span key={a} className="text-muted line-through decoration-muted/50">
                      {a}
                    </span>
                  ))}
                  <Link href="/settings" className="ml-auto font-medium text-brand hover:underline">
                    Edit in Settings
                  </Link>
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {conflicts.length > 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-neu/30 bg-neu/10 px-3 py-2 text-xs text-neu-ink">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            This customer mentions {conflicts.map((c) => `“${c}”`).join(', ')}, which your brand voice never says. The
            draft avoids {conflicts.length === 1 ? 'it' : 'them'}, so check the reply still answers what they asked.
          </span>
        </p>
      )}

      {/* Draft / your reply */}
      <div className="mt-3">
        {generated && revealing ? (
          <div className="min-h-[8rem] whitespace-pre-line rounded-xl border bg-card p-4 text-[15px] leading-relaxed">
            {gen.draft.slice(0, revealed)}
            <span aria-hidden className="caret-blink ml-0.5 inline-block h-[1.1em] w-0.5 -translate-y-0.5 bg-brand align-middle" />
          </div>
        ) : (
          <textarea
            aria-label="Reply"
            value={text}
            readOnly={frozen}
            placeholder={`Write your reply to ${first}, or generate one with AI…`}
            onChange={(e) => {
              setText(e.target.value);
              setDirty(true);
            }}
            rows={Math.min(16, Math.max(6, text.split('\n').length + 1))}
            className="w-full resize-none rounded-xl border bg-card p-4 text-[15px] leading-relaxed outline-none focus:border-brand read-only:opacity-80"
          />
        )}
        {generated && revealing && (
          <button onClick={stopReveal} className="mt-1.5 text-xs font-medium text-muted hover:text-foreground">
            Skip animation
          </button>
        )}
        {generated && !revealing && (
          <p className="sr-only" role="status" aria-live="polite">
            AI reply drafted: {text}
          </p>
        )}
      </div>

      {/* Generate CTA (before AI) OR tone + regenerate (after AI) */}
      {!generated ? (
        <div className="mt-3">
          <button
            onClick={generate}
            disabled={frozen}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand bg-card py-2.5 text-sm font-semibold text-brand transition hover:bg-brand-soft disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" /> Generate with AI
          </button>
          <p className="mt-1.5 text-center text-[11px] text-muted">
            Writes a brand-voice reply grounded in similar reviews — you can edit it before sending.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <p id={`${groundingId}-tone`} className="mb-1.5 text-xs font-medium text-muted">
              Tone
            </p>
            <div role="radiogroup" aria-labelledby={`${groundingId}-tone`} className="flex rounded-lg border bg-card p-0.5">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={tone === t.id}
                  onClick={() => changeTone(t.id)}
                  disabled={revealing || frozen}
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition disabled:opacity-50 ${
                    tone === t.id ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
                  }`}
                >
                  {t.id}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <button
              onClick={regenerate}
              disabled={revealing || frozen}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border bg-card py-2 text-sm font-medium transition hover:bg-black/[0.03] disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" /> Regenerate
            </button>
            <button
              onClick={copy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border bg-card py-2 text-sm font-medium transition hover:bg-black/[0.03]"
            >
              {copied ? <Check className="h-4 w-4 text-pos-ink" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {copied ? 'Copied to clipboard' : ''}
          </p>
        </>
      )}

      {pendingReplace && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-neu/40 bg-neu/5 p-3 text-sm">
          <span>
            {pendingReplace.generate
              ? 'Replace your reply with an AI-generated draft?'
              : 'Replace your edits with a fresh draft?'}
          </span>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setPendingReplace(null)} className="rounded-md px-2.5 py-1 text-sm font-medium text-muted hover:text-foreground">
              Keep
            </button>
            <button onClick={applyReplace} className="rounded-md bg-brand px-2.5 py-1 text-sm font-semibold text-white hover:brightness-110">
              Replace
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 border-t pt-4">
        {stage === 'confirm' ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">
              {offPlatform ? `Mark this ${src?.label ?? r.channel} as replied?` : `Send reply to ${first} via ${r.channel}?`}
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={logToCase}
                onChange={(e) => setLogToCase(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand)]"
              />
              Log to a case and mark it resolved
            </label>
            <p className="text-[11px] leading-relaxed text-muted">
              {offPlatform
                ? `Do this after you’ve ${isDm ? 'sent' : 'posted'} the reply on ${where}. Sentia records who marked it and when.`
                : 'Replies are reviewed by you before they leave Sentia — we never auto-send.'}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setStage('compose')} className="flex-1 rounded-lg border bg-card py-2.5 text-sm font-semibold hover:bg-black/[0.03]">
                Back
              </button>
              <button
                onClick={send}
                className="flex flex-[2] items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                {offPlatform ? (
                  <>
                    <CheckCheck className="h-4 w-4" /> Mark as replied
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Send
                  </>
                )}
              </button>
            </div>
          </div>
        ) : offPlatform ? (
          <div className="space-y-2.5">
            <p className="text-xs text-muted">
              {isDm
                ? `Direct messages are answered in ${where}’s inbox, so this can’t be sent from Sentia. Copy the reply, send it there, then mark it as replied.`
                : `Replies on ${where} are public and can’t be sent from Sentia. Copy the reply, post it there, then mark it as replied.`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onCancel}
                disabled={stage === 'sending'}
                className="rounded-lg border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-black/[0.03] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={copy}
                disabled={!canSend || stage === 'sending'}
                className="flex items-center justify-center gap-1.5 rounded-lg border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-black/[0.03] disabled:opacity-50"
              >
                {copied ? <Check className="h-4 w-4 text-pos-ink" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy reply'}
              </button>
              {dest && (
                <a
                  href={dest.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-black/[0.03]"
                >
                  <ExternalLink className="h-4 w-4" /> Open in {dest.name}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
              <button
                onClick={() => setStage('confirm')}
                disabled={!canSend || stage === 'sending'}
                aria-busy={stage === 'sending'}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                {stage === 'sending' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : (
                  <>
                    <CheckCheck className="h-4 w-4" /> Mark as replied
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              disabled={stage === 'sending'}
              className="rounded-lg border bg-card px-4 py-3 text-sm font-semibold hover:bg-black/[0.03] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={() => setStage('confirm')}
              disabled={!canSend || stage === 'sending'}
              aria-busy={stage === 'sending'}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {stage === 'sending' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Send reply
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
