'use client';

// The Feedback list and each response's own page share one store, so what you
// do on a response (read it, star it, reply, raise or close an alert, add a
// note) shows in the list when you go back. The list's filters, sort and page
// live here too, so going back lands where you left off. Held in memory for the
// session, like the Cases board.

import { createContext, useCallback, useContext, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { RESPONSES, type Response } from './data';
import type { Tone } from './reply';

export type ActivityEntry = {
  id: number;
  kind: 'reply' | 'note' | 'comment' | 'event';
  tone?: Tone;
  body: string;
  author: string;
  when: string;
  caseId?: string | null;
  postedOn?: string; // set when the reply was posted off-platform and marked here
};

export type StatusFilter = 'all' | 'new' | 'responded' | 'alerted';
export type SortKey = 'date' | 'overall' | 'service';

const idn = (r: Response) => Number(r.id.slice(1));

// Deterministic seeds so New / Starred / Alerted columns aren't empty on load.
const SEED_STARRED = new Set(RESPONSES.filter((r) => idn(r) % 23 === 0).map((r) => r.id));
const SEED_READ = new Set(RESPONSES.filter((r) => idn(r) % 3 === 0).map((r) => r.id));
/** Alerts the system raised when the response came in. */
export const SEED_ALERTS = new Set(
  RESPONSES.filter((r) => r.sentiment === 'negative').filter((_, i) => i % 3 === 0).map((r) => r.id),
);

type SetState<T> = Dispatch<SetStateAction<T>>;

export type ListView = {
  status: StatusFilter;
  tag: 'all' | 'starred';
  location: string;
  sortKey: SortKey;
  sortDesc: boolean;
  page: number;
  showFull: boolean;
  query: string; // the search the list had when a response was opened, to return to
};

type Ctx = {
  starred: Set<string>;
  read: Set<string>;
  alerts: Set<string>;
  closedAlerts: Set<string>;
  repliedTo: Set<string>;
  activity: Record<string, ActivityEntry[]>;
  setStarred: SetState<Set<string>>;
  setRead: SetState<Set<string>>;
  setAlerts: SetState<Set<string>>;
  setClosedAlerts: SetState<Set<string>>;
  setRepliedTo: SetState<Set<string>>;
  addActivity: (id: string, entry: Omit<ActivityEntry, 'id'>) => void;
  view: ListView;
  setView: SetState<ListView>;
};

const FeedbackContext = createContext<Ctx | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [starred, setStarred] = useState<Set<string>>(() => new Set(SEED_STARRED));
  const [read, setRead] = useState<Set<string>>(() => new Set(SEED_READ));
  const [alerts, setAlerts] = useState<Set<string>>(() => new Set(SEED_ALERTS));
  const [closedAlerts, setClosedAlerts] = useState<Set<string>>(() => new Set());
  const [repliedTo, setRepliedTo] = useState<Set<string>>(() => new Set());
  const [activity, setActivity] = useState<Record<string, ActivityEntry[]>>({});
  const [view, setView] = useState<ListView>({
    status: 'all',
    tag: 'all',
    location: 'all',
    sortKey: 'date',
    sortDesc: true,
    page: 0,
    showFull: false,
    query: '',
  });
  const seq = useRef(1);

  const addActivity = useCallback((id: string, entry: Omit<ActivityEntry, 'id'>) => {
    const n = seq.current++;
    setActivity((a) => ({ ...a, [id]: [{ id: n, ...entry }, ...(a[id] ?? [])] }));
  }, []);

  const value = useMemo(
    () => ({
      starred,
      read,
      alerts,
      closedAlerts,
      repliedTo,
      activity,
      setStarred,
      setRead,
      setAlerts,
      setClosedAlerts,
      setRepliedTo,
      addActivity,
      view,
      setView,
    }),
    [starred, read, alerts, closedAlerts, repliedTo, activity, addActivity, view],
  );
  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}

export function useFeedback(): Ctx {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback must be used inside FeedbackProvider');
  return ctx;
}

/** A set with one id added or taken away, as a new set. */
export function toggled(s: Set<string>, id: string, on = !s.has(id)): Set<string> {
  const next = new Set(s);
  if (on) next.add(id);
  else next.delete(id);
  return next;
}
