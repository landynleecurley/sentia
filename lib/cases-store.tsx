'use client';

// A tiny shared store so the reply flow and the Cases board are ONE system:
// logging a reply to a case genuinely creates (or resolves) a card the board
// then shows — no more claiming board state that doesn't exist.

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { RESPONSES, type Response } from './data';

export type CaseStatus = 'open' | 'progress' | 'resolved';
export type Priority = 'High' | 'Medium';
export type CaseRecord = {
  id: string;
  response: Response;
  priority: Priority;
  assignee: string;
  status: CaseStatus;
  source: 'seed' | 'reply';
};

const TEAM = ['M. Reyes', 'J. Chen', 'R. Patel', 'S. Okafor'];

export const severe = (r: Response) =>
  (r.metric === 'NPS' && r.score <= 3) ||
  (r.metric === 'CSAT' && r.score === 1) ||
  (r.metric === 'CES' && r.score === 7);

// The board's seeded backlog — the first 15 detractors, C-4801..C-4815.
const SEED: CaseRecord[] = RESPONSES.filter((r) => r.sentiment === 'negative')
  .slice(0, 15)
  .map((r, i) => ({
    id: `C-${4801 + i}`,
    response: r,
    priority: severe(r) ? 'High' : 'Medium',
    assignee: TEAM[i % TEAM.length],
    status: (i % 3 === 0 ? 'open' : i % 3 === 1 ? 'progress' : 'resolved') as CaseStatus,
    source: 'seed',
  }));

const SEED_BY_RESPONSE = new Map(SEED.map((c) => [c.response.id, c]));

// Deterministic, collision-free case id: an existing seed case keeps its id;
// everything else lands in a disjoint C-5000+ range, one id per response.
export function caseIdOf(r: Response): string {
  return SEED_BY_RESPONSE.get(r.id)?.id ?? `C-${5000 + (Number(r.id.slice(1)) - 1000)}`;
}

type Ctx = {
  cases: CaseRecord[];
  move: (id: string, status: CaseStatus) => void;
  logReply: (r: Response) => string;
};

const CasesContext = createContext<Ctx | null>(null);

export function CasesProvider({ children }: { children: ReactNode }) {
  const [cases, setCases] = useState<CaseRecord[]>(SEED);

  const move = useCallback((id: string, status: CaseStatus) => {
    setCases((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c)));
  }, []);

  const logReply = useCallback((r: Response): string => {
    const id = caseIdOf(r);
    setCases((cs) => {
      if (cs.some((c) => c.id === id)) {
        return cs.map((c) => (c.id === id ? { ...c, status: 'resolved' } : c));
      }
      const created: CaseRecord = {
        id,
        response: r,
        priority: severe(r) ? 'High' : 'Medium',
        assignee: 'Avery Rowe',
        status: 'resolved',
        source: 'reply',
      };
      return [created, ...cs];
    });
    return id;
  }, []);

  return <CasesContext.Provider value={{ cases, move, logReply }}>{children}</CasesContext.Provider>;
}

export function useCases(): Ctx {
  const ctx = useContext(CasesContext);
  if (!ctx) throw new Error('useCases must be used within CasesProvider');
  return ctx;
}
