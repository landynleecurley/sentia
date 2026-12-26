'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Star,
  ChevronUp,
  ChevronDown,
  CornerUpLeft,
  Bell,
  X,
  Lock,
  Pencil,
} from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';
import { ReviewMark } from '@/components/console/ReviewMark';
import { useCases } from '@/lib/cases-store';
import { factsOf } from '@/lib/response-facts';
import { useFeedback, type ListView, type SortKey, type StatusFilter } from '@/lib/feedback-store';
import {
  RESPONSES,
  minutesOfDay,
  TIME_ZONE_LABEL,
  guestName,
  propertyOf,
  overallScore,
  serviceScore,
  responseDateTime,
  type Response,
} from '@/lib/data';
import { isPhone } from '@/lib/viewport';
import { useVertical } from '@/lib/vertical-context';

const PAGE_SIZE = 25;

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
  const { vertical } = useVertical();
  const router = useRouter();
  // What's been done to each response, and the list's filters, sort and page,
  // live in the shared store so a response's page and this list agree.
  const { starred, read, alerts, closedAlerts, repliedTo, activity, setStarred, setRead, setAlerts, view, setView } = useFeedback();
  const { status, tag, location: locationPick, sortKey, sortDesc, page, showFull } = view;
  const set = (patch: Partial<ListView>) => setView((v) => ({ ...v, ...patch }));
  const setStatus = (status: StatusFilter) => set({ status });
  const setTag = (tag: 'all' | 'starred') => set({ tag });
  const setLocation = (location: string) => set({ location });
  const setPage = (page: number) => set({ page });
  const setShowFull = (showFull: boolean) => set({ showFull });
  // Coming back from a response lands on the row that was opened.
  useEffect(() => {
    const y = Number(sessionStorage.getItem(LIST_SCROLL));
    if (!y) return;
    // After the router's own scroll to the top.
    const frame = requestAnimationFrame(() => {
      sessionStorage.removeItem(LIST_SCROLL);
      window.scrollTo(0, y);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const turnPage = (to: number) => {
    setPage(to);
    if (isPhone()) window.scrollTo(0, 0);
  };
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  // Each response's location: a store number, or Central for reviews posted
  // about the brand rather than one place (Facebook page, Amazon, app stores).
  const locationOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of RESPONSES) m.set(r.id, factsOf(r, vertical)?.location === false ? CENTRAL : propertyOf(r, vertical.stores).number);
    return m;
  }, [vertical]);
  const locationOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of locationOf.values()) counts.set(n, (counts.get(n) ?? 0) + 1);
    const stores = Object.values(vertical.stores)
      .filter((s) => counts.has(s.number))
      .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
      .map((s) => ({ v: s.number, l: `${s.number} · ${s.name} (${counts.get(s.number)!.toLocaleString()})` }));
    const central = counts.get(CENTRAL);
    return [
      { v: 'all', l: `All ${pluralLocation(vertical.labels.location).toLowerCase()}` },
      ...stores,
      ...(central ? [{ v: CENTRAL, l: `Central (${central.toLocaleString()})` }] : []),
    ];
  }, [locationOf, vertical]);
  // Store numbers differ by industry, so a pick from another industry means All.
  const location = locationOptions.some((o) => o.v === locationPick) ? locationPick : 'all';

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    const rows = RESPONSES.filter((r) => {
      if (needle && !`${r.verbatim} ${r.customer}`.toLowerCase().includes(needle)) return false;
      if (location !== 'all' && locationOf.get(r.id) !== location) return false;
      if (tag === 'starred' && !starred.has(r.id)) return false;
      if (status === 'new') return !read.has(r.id) && !repliedTo.has(r.id);
      if (status === 'responded') return repliedTo.has(r.id);
      if (status === 'alerted') return alerts.has(r.id) && !closedAlerts.has(r.id) && !repliedTo.has(r.id);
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
  }, [q, location, locationOf, status, tag, sortKey, sortDesc, starred, read, alerts, closedAlerts, repliedTo]);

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
    set({ query: q });
    if (isPhone()) sessionStorage.setItem(LIST_SCROLL, String(window.scrollY));
    router.push(`/feedback/${r.id}`);
  };

  const setSort = (key: SortKey) => set(key === sortKey ? { sortDesc: !sortDesc } : { sortKey: key, sortDesc: true });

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
      <Card className="mb-4 grid grid-cols-2 gap-3 p-3 sm:flex sm:flex-wrap sm:items-center sm:gap-4 max-sm:[&>label:first-child]:col-span-2">
        <Dropdown
          label={pluralLocation(vertical.labels.location)}
          value={location}
          onChange={(v) => {
            setLocation(v);
            setPage(0);
          }}
          options={locationOptions}
        />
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
        {/* On phones these appear once something is ticked, above the tab bar. */}
        <div
          data-dock={someSelected || undefined}
          className={`ml-auto flex items-center gap-2 max-sm:[&>button]:min-h-11 max-sm:[&>button]:flex-1 ${someSelected ? 'dock' : 'max-sm:hidden'}`}
        >
          {someSelected && <span className="shrink-0 text-sm font-medium sm:hidden">{selected.size} selected</span>}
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
        <table className="stack-table feedback-table w-full border-collapse text-sm sm:min-w-[980px]">
          <thead>
            <tr className="border-b text-center text-xs text-muted">
              <th scope="col" className="st-keep w-10 px-3 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
              </th>
              <th scope="col" className="w-10 py-3">Tag</th>
              <th scope="col" className="py-3 font-medium">{vertical.labels.location} #</th>
              <SortableTh label="Overall Score" short="Score" active={sortKey === 'overall'} desc={sortDesc} onClick={() => setSort('overall')} indicator={sortIndicator('overall')} />
              <th scope="col" className="py-3 font-medium">{vertical.labels.customer}</th>
              <SortableTh label={`Received (${TIME_ZONE_LABEL})`} short="Received" active={sortKey === 'date'} desc={sortDesc} onClick={() => setSort('date')} indicator={sortIndicator('date')} />
              <SortableTh label="Overall Service" short="Service" active={sortKey === 'service'} desc={sortDesc} onClick={() => setSort('service')} indicator={sortIndicator('service')} />
              <th scope="col" className="py-3 font-medium">Comments</th>
              <th scope="col" className="py-3 font-medium">Alert</th>
              <th scope="col" className="py-3 pr-4 font-medium">Activity</th>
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
                const alertState: 'closed' | 'open' | null = replied || closedAlerts.has(r.id)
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
                    aria-label={`Open ${unread ? 'unread ' : ''}response from ${r.customer}`}
                    className="cursor-pointer border-b outline-none transition last:border-0 hover:bg-black/[0.015] focus-visible:bg-brand-soft"
                  >
                    <td className="fb-select px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.customer}`}
                        checked={selected.has(r.id)}
                        onChange={() => toggleSelect(r.id)}
                        className="h-4 w-4 accent-[var(--brand)]"
                      />
                    </td>
                    <td className="fb-star py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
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
                    <td data-label={`${vertical.labels.location} #`} className="fb-store py-3 text-center font-mono text-xs text-muted">
                      {factsOf(r, vertical)?.location === false ? <span className="font-sans">Central</span> : propertyOf(r, vertical.stores).number}
                    </td>
                    <td className="fb-score py-3 text-center">
                      <span className="flex items-center justify-center gap-2">
                        <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} segment={r.segment} sources={vertical} className="h-6 w-6" />
                        <span className="w-5 text-left font-semibold tabular-nums">{overallScore(r)}</span>
                      </span>
                    </td>
                    <td className="fb-name py-3">
                      <span className={`block text-foreground ${unread ? 'font-bold' : 'font-normal'}`}>{guestName(r)}</span>
                    </td>
                    <td className={`fb-date py-3 ${unread ? 'font-bold text-foreground' : 'text-muted'}`}>{responseDateTime(r).dateTime}</td>
                    <td data-label="Service" className="fb-service py-3 text-center font-medium">{svc ?? <span className="text-subtle">—</span>}</td>
                    <td className="fb-comment max-w-[280px] py-3 pr-4">
                      {r.verbatim ? (
                        <p className={`text-foreground ${unread ? 'font-bold' : ''} ${showFull ? '' : 'line-clamp-2 sm:line-clamp-1'}`}>{r.verbatim}</p>
                      ) : (
                        <span className="text-subtle">—</span>
                      )}
                    </td>
                    <td data-label="Alert" className="fb-alert py-3 text-center">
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
                    <td className="fb-reply py-3 pr-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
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
              onClick={() => turnPage(Math.max(0, clampedPage - 1))}
              disabled={clampedPage === 0}
              className="rounded-lg border px-3 py-1.5 font-medium max-sm:min-h-11 max-sm:px-5 transition hover:bg-black/[0.03] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => turnPage(Math.min(pageCount - 1, clampedPage + 1))}
              disabled={clampedPage >= pageCount - 1}
              className="rounded-lg border px-3 py-1.5 font-medium max-sm:min-h-11 max-sm:px-5 transition hover:bg-black/[0.03] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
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
  short,
  active,
  desc,
  onClick,
  indicator,
}: {
  label: string;
  short: string; // on phones
  active: boolean;
  desc: boolean;
  onClick: () => void;
  indicator: React.ReactNode;
}) {
  return (
    <th
      scope="col"
      aria-sort={active ? (desc ? 'descending' : 'ascending') : 'none'}
      className="st-keep py-3 font-medium"
    >
      <button onClick={onClick} className="inline-flex items-center justify-center gap-1 text-center hover:text-foreground">
        <span className="max-sm:hidden">{label}</span>
        <span className="sm:hidden">{short}</span>
        {indicator}
      </button>
    </th>
  );
}


const LIST_SCROLL = 'sentia.feedback.scroll';

// Where reviews that aren't about one location go.
const CENTRAL = 'central';

function pluralLocation(label: string): string {
  return label.endsWith('y') ? `${label.slice(0, -1)}ies` : `${label}s`;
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
          className="w-full min-w-0 sm:min-w-[150px] appearance-none rounded-full border bg-card px-4 py-2 pr-9 text-sm text-foreground outline-none focus:border-brand"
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

