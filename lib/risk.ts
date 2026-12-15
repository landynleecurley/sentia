// Deterministic "predictive" churn-risk scoring over the seeded RESPONSES. The
// score is a transparent, reproducible function of sentiment, score, recency and
// theme severity — a stand-in for a real ML model, but every number is stable.

import { RESPONSES, overallScore, type Response, type Channel, type Sentiment } from './data';

export type RiskTier = 'Critical' | 'High' | 'Medium';

export type AtRiskAccount = {
  id: string;
  customer: string;
  segment: string;
  channel: Channel;
  sentiment: Sentiment;
  score: number; // overall 0–10
  theme: string; // top risk driver
  risk: number; // 0–100
  tier: RiskTier;
  trend: 'up' | 'down' | 'flat';
  arr: number; // annual revenue at risk ($)
  daysAgo: number;
  action: string;
};

const idn = (r: Response) => Number(r.id.slice(1));
const HIGH_RISK_THEMES = new Set(['Communication', 'Value for money', 'Product quality', 'Returns process']);

function riskScore(r: Response): number {
  let s = r.sentiment === 'negative' ? 60 : 35;
  s += (10 - overallScore(r)) * 3; // lower experience → higher risk
  s += r.daysAgo <= 14 ? 12 : r.daysAgo <= 30 ? 6 : 0; // recent pain weighs more
  if (HIGH_RISK_THEMES.has(r.themes[0])) s += 8;
  return Math.max(20, Math.min(98, Math.round(s)));
}
export function tierOf(risk: number): RiskTier {
  return risk >= 75 ? 'Critical' : risk >= 60 ? 'High' : 'Medium';
}
function arrOf(r: Response): number {
  return 5000 + Math.round(((idn(r) * 777) % 75000) / 500) * 500;
}
// Modelled risk momentum. There is no per-account history in the mock, so this
// is derived from recency + sentiment (recent pain builds risk; older/neutral
// signals ease) rather than a measured trajectory — labelled as such in the UI.
function trendOf(r: Response): 'up' | 'down' | 'flat' {
  if (r.sentiment === 'negative') return r.daysAgo <= 21 ? 'up' : 'flat';
  return r.daysAgo <= 21 ? 'flat' : 'down';
}

const ACTION: Record<string, string> = {
  'Wait times': 'Route to the store lead for a service-recovery call',
  'Staff friendliness': 'Escalate to CX lead for a personal apology',
  'Checkout flow': 'Send to web team + follow up with a discount code',
  'App performance': 'Flag to mobile team; offer a credit for the disruption',
  'Delivery speed': 'Proactive delivery-status outreach + expedite next order',
  'Returns process': 'Assign one owner to close the return in a single step',
  Communication: 'Assign an account owner for proactive check-ins',
  'Product quality': 'Ship a replacement and route the defect to QA',
  'Value for money': 'Offer a plan review to align price to usage',
  'Ease of use': 'Book a guided onboarding session',
};

function toAccount(r: Response): AtRiskAccount {
  const risk = riskScore(r);
  return {
    id: r.id,
    customer: r.customer,
    segment: r.segment,
    channel: r.channel,
    sentiment: r.sentiment,
    score: overallScore(r),
    theme: r.themes[0],
    risk,
    tier: tierOf(risk),
    trend: trendOf(r),
    arr: arrOf(r),
    daysAgo: r.daysAgo,
    action: ACTION[r.themes[0]] ?? 'Schedule a proactive check-in',
  };
}

export function atRiskAccounts(): AtRiskAccount[] {
  const candidates = RESPONSES.filter(
    (r) => r.sentiment === 'negative' || (r.sentiment === 'neutral' && overallScore(r) <= 7),
  );
  // One account per customer — keep their highest-risk signal.
  const byCustomer = new Map<string, AtRiskAccount>();
  for (const r of candidates) {
    const acc = toAccount(r);
    const cur = byCustomer.get(r.customer);
    if (!cur || acc.risk > cur.risk) byCustomer.set(r.customer, acc);
  }
  return [...byCustomer.values()].sort((a, b) => b.risk - a.risk || b.arr - a.arr);
}

export function riskDrivers(accounts: AtRiskAccount[]): { theme: string; count: number; avgRisk: number }[] {
  const map = new Map<string, { count: number; sum: number }>();
  for (const a of accounts) {
    const e = map.get(a.theme) ?? { count: 0, sum: 0 };
    e.count++;
    e.sum += a.risk;
    map.set(a.theme, e);
  }
  return [...map.entries()]
    .map(([theme, e]) => ({ theme, count: e.count, avgRisk: Math.round(e.sum / e.count) }))
    .sort((a, b) => b.count - a.count);
}

export function riskTrend(accounts: AtRiskAccount[], points = 8): { label: string; value: number }[] {
  const span = Math.ceil(90 / points);
  const out: { label: string; value: number }[] = [];
  for (let p = points - 1; p >= 0; p--) {
    const lo = p * span;
    const hi = (p + 1) * span;
    out.push({ label: p === 0 ? 'now' : `${hi}d`, value: accounts.filter((a) => a.daysAgo >= lo && a.daysAgo < hi).length });
  }
  return out;
}
