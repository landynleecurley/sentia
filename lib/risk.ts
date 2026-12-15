// Deterministic "predictive" churn-risk scoring over the seeded RESPONSES. A
// transparent stand-in for a real model: each customer's score combines every
// signal they've sent, so it spreads across the range and ranks accounts.
//
//   pain   = Σ recency-weighted severity of negative / lukewarm responses
//   relief = Σ recency-weighted positive responses (a recovered customer)
//   risk   = logistic(saturating pain − relief), 1–99
//
// Tiers are by rank (Critical ≈ top 12%), and "revenue at risk" is
// probability-weighted: ARR × risk. Drivers split that same figure by theme.

import {
  RESPONSES,
  accountArr,
  overallScore,
  type Response,
  type Channel,
  type Sentiment,
} from './data';

export type RiskTier = 'Critical' | 'High' | 'Medium';
export type Momentum = 'rising' | 'easing' | 'steady';

export type AtRiskAccount = {
  id: string; // the account's strongest risk signal (a response id)
  customer: string;
  segment: string;
  channel: Channel;
  program: string;
  sentiment: Sentiment;
  score: number; // overall 0–10 of the strongest signal
  theme: string; // top risk driver
  risk: number; // 1–99
  tier: RiskTier;
  trend: Momentum;
  arr: number; // annual revenue ($)
  expected: number; // probability-weighted revenue at risk: arr × risk
  daysAgo: number; // most recent signal
  action: string;
  themeWeights: Record<string, number>; // share of this account's risk per theme (sums to 1)
};

const HIGH_RISK_THEMES = new Set(['Communication', 'Value for money', 'Product quality', 'Returns process']);
const HALF_LIFE_DAYS = 21;
const decay = (daysAgo: number) => Math.pow(0.5, daysAgo / HALF_LIFE_DAYS);

const isPain = (r: Response) => r.sentiment === 'negative' || (r.sentiment === 'neutral' && overallScore(r) <= 7);
function severity(r: Response): number {
  return (10 - overallScore(r)) / 10 + (HIGH_RISK_THEMES.has(r.themes[0]) ? 0.15 : 0);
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

function scoreAccount(customer: string, rs: Response[]): AtRiskAccount | null {
  const pains = rs.filter(isPain);
  if (!pains.length) return null;

  let pain = 0;
  let relief = 0;
  let recent = 0; // pain in the last 3 weeks
  let earlier = 0; // pain 3–9 weeks ago
  const byTheme: Record<string, number> = {};
  for (const r of rs) {
    const w = decay(r.daysAgo);
    if (isPain(r)) {
      const p = w * severity(r);
      pain += p;
      if (r.daysAgo < 21) recent += severity(r);
      else if (r.daysAgo < 63) earlier += severity(r);
      // Split this signal's weight across the themes it mentions.
      for (const t of r.themes) byTheme[t] = (byTheme[t] ?? 0) + p / r.themes.length;
    } else if (r.sentiment === 'positive') {
      relief += w * 0.45;
    }
  }

  // Saturating pain (repeat complaints add less each time) keeps the top of the
  // range from piling up, so the highest-risk accounts stay distinguishable.
  const x = 3.4 * (1 - Math.exp(-pain / 1.4)) - 1.2 * relief - 1.1;
  const risk = Math.max(1, Math.min(99, Math.round(100 / (1 + Math.exp(-1.9 * x)))));

  // The strongest single signal explains the account and picks the play.
  const top = [...pains].sort((a, b) => decay(b.daysAgo) * severity(b) - decay(a.daysAgo) * severity(a))[0];
  const totalTheme = Object.values(byTheme).reduce((a, b) => a + b, 0) || 1;
  const themeWeights = Object.fromEntries(Object.entries(byTheme).map(([t, v]) => [t, v / totalTheme]));
  const arr = accountArr(customer);
  const trend: Momentum =
    recent > earlier * 1.25 + 0.1 ? 'rising' : recent < earlier * 0.6 ? 'easing' : 'steady';
  const latestPain = Math.min(...pains.map((r) => r.daysAgo));

  return {
    id: top.id,
    customer,
    segment: top.segment,
    channel: top.channel,
    program: top.program,
    sentiment: top.sentiment,
    score: overallScore(top),
    theme: top.themes[0],
    risk,
    tier: 'Medium', // assigned by rank below
    trend,
    arr,
    expected: Math.round((arr * risk) / 100 / 100) * 100,
    daysAgo: latestPain,
    action: ACTION[top.themes[0]] ?? 'Schedule a proactive check-in',
    themeWeights,
  };
}

// Accounts below this risk aren't flagged at all.
const FLAG_FLOOR = 25;

let cache: AtRiskAccount[] | null = null;
export function atRiskAccounts(): AtRiskAccount[] {
  if (cache) return cache;
  const byCustomer = new Map<string, Response[]>();
  for (const r of RESPONSES) {
    const list = byCustomer.get(r.customer);
    if (list) list.push(r);
    else byCustomer.set(r.customer, [r]);
  }
  const accounts = [...byCustomer.entries()]
    .map(([name, rs]) => scoreAccount(name, rs))
    .filter((a): a is AtRiskAccount => !!a && a.risk >= FLAG_FLOOR)
    .sort((a, b) => b.risk - a.risk || b.arr - a.arr);
  // Rank-based tiers so "Critical" stays a short, actionable list.
  const n = accounts.length;
  accounts.forEach((a, i) => {
    a.tier = i < Math.ceil(n * 0.12) ? 'Critical' : i < Math.ceil(n * 0.4) ? 'High' : 'Medium';
  });
  cache = accounts;
  return accounts;
}

export function revenueAtRisk(accounts: AtRiskAccount[] = atRiskAccounts()): number {
  return accounts.reduce((s, a) => s + a.expected, 0);
}

// Probability-weighted revenue at risk, split by theme. Sums to revenueAtRisk().
export function revenueAtRiskByTheme(accounts: AtRiskAccount[] = atRiskAccounts()): Map<string, number> {
  const out = new Map<string, number>();
  for (const a of accounts) {
    for (const [t, w] of Object.entries(a.themeWeights)) out.set(t, (out.get(t) ?? 0) + a.expected * w);
  }
  return out;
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

// New at-risk signals per period across the 90-day window.
export function riskTrend(accounts: AtRiskAccount[], points = 9): { label: string; value: number }[] {
  const span = Math.ceil(90 / points);
  const out: { label: string; value: number }[] = [];
  for (let p = points - 1; p >= 0; p--) {
    const lo = p * span;
    const hi = (p + 1) * span;
    out.push({ label: p === 0 ? 'now' : `${hi}d`, value: accounts.filter((a) => a.daysAgo >= lo && a.daysAgo < hi).length });
  }
  return out;
}
