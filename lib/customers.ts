// A unified "Total Experience" profile per customer — every response stitched
// into one drillable timeline, with the closed-loop actions (case, AI reply,
// resolution) synthesized deterministically for negative interactions.

import {
  RESPONSES,
  overallScore,
  guestCountry,
  guestEmail,
  relativeTime,
  scoreLabel,
  type Response,
  type Sentiment,
} from './data';

const idn = (r: Response) => Number(r.id.slice(1));
const r1 = (n: number) => Math.round(n * 10) / 10;

export type CustomerProfile = {
  name: string;
  segment: string;
  country: string;
  email: string;
  interactions: Response[]; // most recent first
  count: number;
  latest: Response;
  sentiment: Sentiment; // latest
  scoreAvg: number; // lifetime avg overall 0–10
  nps: number; // lifetime NPS-like
  negatives: number;
  arr: number;
};

export function customers(): CustomerProfile[] {
  const map = new Map<string, Response[]>();
  for (const r of RESPONSES) {
    const arr = map.get(r.customer);
    if (arr) arr.push(r);
    else map.set(r.customer, [r]);
  }
  const out: CustomerProfile[] = [...map.entries()].map(([name, rs]) => {
    const sorted = [...rs].sort((a, b) => a.daysAgo - b.daysAgo);
    const latest = sorted[0];
    const n = sorted.length;
    const prom = sorted.filter((r) => overallScore(r) >= 9).length;
    const det = sorted.filter((r) => overallScore(r) <= 6).length;
    return {
      name,
      segment: latest.segment,
      country: guestCountry(latest),
      email: guestEmail(latest),
      interactions: sorted,
      count: n,
      latest,
      sentiment: latest.sentiment,
      scoreAvg: r1(sorted.reduce((a, r) => a + overallScore(r), 0) / n),
      nps: Math.round(((prom - det) / n) * 100),
      negatives: sorted.filter((r) => r.sentiment === 'negative').length,
      arr: 5000 + Math.round(((idn(latest) * 777) % 75000) / 500) * 500,
    };
  });
  return out.sort((a, b) => b.count - a.count || a.latest.daysAgo - b.latest.daysAgo);
}

export type TimelineEvent = {
  id: string;
  kind: 'response' | 'case' | 'reply' | 'resolved';
  daysAgo: number;
  when: string;
  response: Response;
  title: string;
  detail?: string;
};

// Build a single reverse-chronological timeline: each response, plus the
// closed-loop actions we take on negative feedback (case → reply → resolved).
export function timeline(p: CustomerProfile): TimelineEvent[] {
  const first = p.name.split(' ')[0];
  const ev: TimelineEvent[] = [];
  for (const r of p.interactions) {
    const isReview = r.channel === 'Social' || r.channel === 'Review';
    ev.push({
      id: `${r.id}-resp`,
      kind: 'response',
      daysAgo: r.daysAgo,
      when: relativeTime(r.daysAgo),
      response: r,
      title: `${isReview ? 'Online review' : 'Survey response'} · ${scoreLabel(r)}`,
      detail: `“${r.verbatim}”`,
    });
    if (r.sentiment === 'negative') {
      const cId = `C-${5000 + (idn(r) - 1000)}`;
      ev.push({
        id: `${r.id}-case`,
        kind: 'case',
        daysAgo: r.daysAgo - 0.1,
        when: relativeTime(r.daysAgo),
        response: r,
        title: 'Case opened',
        detail: `Flagged churn-risk · ${r.themes[0]} · ${cId}`,
      });
      ev.push({
        id: `${r.id}-reply`,
        kind: 'reply',
        daysAgo: Math.max(0, r.daysAgo - 1),
        when: relativeTime(Math.max(0, r.daysAgo - 1)),
        response: r,
        title: 'AI reply sent',
        detail: `Brand-voice response to ${first} via ${r.channel}`,
      });
      ev.push({
        id: `${r.id}-res`,
        kind: 'resolved',
        daysAgo: Math.max(0, r.daysAgo - 2),
        when: relativeTime(Math.max(0, r.daysAgo - 2)),
        response: r,
        title: 'Loop closed',
        detail: 'Case marked resolved',
      });
    }
  }
  return ev.sort((a, b) => a.daysAgo - b.daysAgo);
}
