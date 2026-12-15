// Deterministic customer-journey analytics, derived from the same seeded
// RESPONSES. Each response is placed in exactly one journey stage by its primary
// theme, so stage stats are real and never double-count.

import { RESPONSES, overallScore, type Response } from './data';

export type JourneyStage = { key: string; label: string; blurb: string; themes: string[] };

export const STAGES: JourneyStage[] = [
  { key: 'discover', label: 'Discover', blurb: 'Finding the right pair', themes: ['Value for money'] },
  { key: 'browse', label: 'Browse & app', blurb: 'Site, app, and product browsing', themes: ['Ease of use', 'App performance'] },
  { key: 'purchase', label: 'Checkout', blurb: 'Cart and checkout', themes: ['Checkout flow'] },
  { key: 'product', label: 'Product', blurb: 'The shoes themselves', themes: ['Product quality'] },
  { key: 'delivery', label: 'Delivery', blurb: 'Shipping and arrival', themes: ['Delivery speed'] },
  { key: 'support', label: 'Support & returns', blurb: 'Help, staff, and returns', themes: ['Staff friendliness', 'Wait times', 'Communication', 'Returns process'] },
];

const THEME_STAGE = new Map<string, string>();
for (const s of STAGES) for (const t of s.themes) THEME_STAGE.set(t, s.key);

export function stageOf(r: Response): string | undefined {
  return THEME_STAGE.get(r.themes[0]);
}

type StageLike = { key: string; label: string; blurb: string; themes: string[] };
function themeMap(stages: StageLike[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const s of stages) for (const t of s.themes) m.set(t, s.key);
  return m;
}

export function stageResponses(key: string, rows: Response[] = RESPONSES, stages: StageLike[] = STAGES): Response[] {
  const m = themeMap(stages);
  return rows.filter((r) => m.get(r.themes[0]) === key);
}

export type Health = 'strong' | 'watch' | 'risk';

export type StageStat = {
  key: string;
  label: string;
  blurb: string;
  count: number;
  score: number; // avg overall 0–10
  positive: number;
  neutral: number;
  negative: number;
  posPct: number;
  neuPct: number;
  negPct: number;
  nps: number;
  health: Health;
  topThemes: { theme: string; count: number }[];
};

function healthOf(score: number, negPct: number): Health {
  if (score < 6 || negPct >= 30) return 'risk';
  if (score < 7.5 || negPct >= 15) return 'watch';
  return 'strong';
}

export function journeyStages(rows: Response[] = RESPONSES, stages: StageLike[] = STAGES): StageStat[] {
  const m = themeMap(stages);
  return stages.map((s) => {
    const rs = rows.filter((r) => m.get(r.themes[0]) === s.key);
    const n = rs.length || 1;
    const positive = rs.filter((r) => r.sentiment === 'positive').length;
    const neutral = rs.filter((r) => r.sentiment === 'neutral').length;
    const negative = rs.filter((r) => r.sentiment === 'negative').length;
    const score = Math.round((rs.reduce((a, r) => a + overallScore(r), 0) / n) * 10) / 10;
    const prom = rs.filter((r) => overallScore(r) >= 9).length;
    const det = rs.filter((r) => overallScore(r) <= 6).length;
    const negPct = Math.round((negative / n) * 100);
    return {
      key: s.key,
      label: s.label,
      blurb: s.blurb,
      count: rs.length,
      score,
      positive,
      neutral,
      negative,
      posPct: Math.round((positive / n) * 100),
      neuPct: Math.round((neutral / n) * 100),
      negPct,
      nps: Math.round(((prom - det) / n) * 100),
      health: healthOf(score, negPct),
      topThemes: s.themes
        .map((t) => ({ theme: t, count: rs.filter((r) => r.themes.includes(t)).length }))
        .sort((a, b) => b.count - a.count),
    };
  });
}

export function stageSeries(key: string, rows: Response[] = RESPONSES, stages: StageLike[] = STAGES, days = 90, points = 8): number[] {
  const rs = stageResponses(key, rows, stages);
  const span = Math.ceil(days / points);
  const out: number[] = [];
  for (let p = points - 1; p >= 0; p--) {
    out.push(rs.filter((r) => r.daysAgo >= p * span && r.daysAgo < (p + 1) * span).length);
  }
  return out;
}
