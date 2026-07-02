// Deterministic, seeded mock XM dataset so SSR and client render identically.

export type Sentiment = 'positive' | 'neutral' | 'negative';
export type Channel = 'Email' | 'Web' | 'In-app' | 'SMS' | 'Phone' | 'Social' | 'Review';
export type MetricType = 'NPS' | 'CSAT' | 'CES';

export type Response = {
  id: string;
  daysAgo: number; // 0..89 — relative so it's SSR-safe (no new Date())
  channel: Channel;
  program: string;
  metric: MetricType;
  score: number;
  sentiment: Sentiment;
  verbatim: string;
  themes: string[];
  customer: string;
  segment: string;
};

export const THEMES = [
  'Wait times',
  'Staff friendliness',
  'Checkout flow',
  'Value for money',
  'Product quality',
  'Delivery speed',
  'App performance',
  'Returns process',
  'Communication',
  'Ease of use',
];

export const SEGMENTS = ['West', 'Northeast', 'Midwest', 'South', 'International'];
export const CHANNELS: Channel[] = ['Email', 'Web', 'In-app', 'SMS', 'Phone', 'Social', 'Review'];

export const PROGRAMS: { name: string; metric: MetricType; type: string }[] = [
  { name: 'Relationship NPS', metric: 'NPS', type: 'Relational' },
  { name: 'Post-purchase NPS', metric: 'NPS', type: 'Transactional' },
  { name: 'Support CSAT', metric: 'CSAT', type: 'Transactional' },
  { name: 'Onboarding CES', metric: 'CES', type: 'Transactional' },
  { name: 'Website feedback', metric: 'CSAT', type: 'Always-on' },
  { name: 'App store review', metric: 'CSAT', type: 'Always-on' },
];

const VERBATIMS: { t: string; s: Sentiment; th: string[] }[] = [
  { t: 'The rep went out of their way to sort my issue — genuinely impressed.', s: 'positive', th: ['Staff friendliness', 'Communication'] },
  { t: 'Checkout was quick and completely painless.', s: 'positive', th: ['Checkout flow', 'Ease of use'] },
  { t: 'Arrived a day early and the quality is fantastic.', s: 'positive', th: ['Delivery speed', 'Product quality'] },
  { t: "Easiest return I've ever done — no questions asked.", s: 'positive', th: ['Returns process', 'Ease of use'] },
  { t: "Great value for what you pay. I'll definitely be back.", s: 'positive', th: ['Value for money'] },
  { t: 'The app is fast and everything is exactly where I expect it.', s: 'positive', th: ['App performance', 'Ease of use'] },
  { t: 'Friendly team and I was in and out in minutes.', s: 'positive', th: ['Staff friendliness', 'Wait times'] },
  { t: 'Product exceeded expectations — feels genuinely premium.', s: 'positive', th: ['Product quality'] },
  { t: 'Support answered in under a minute. Love that.', s: 'positive', th: ['Wait times', 'Staff friendliness'] },
  { t: 'Really intuitive — setup took me about two minutes.', s: 'positive', th: ['Ease of use'] },
  { t: 'It was fine. Nothing special, but no complaints.', s: 'neutral', th: ['Value for money'] },
  { t: 'Decent experience, though the app felt a little slow.', s: 'neutral', th: ['App performance'] },
  { t: 'Got what I needed. Checkout was a bit clunky.', s: 'neutral', th: ['Checkout flow'] },
  { t: 'Okay overall. Delivery was about what I expected.', s: 'neutral', th: ['Delivery speed'] },
  { t: 'Staff were pleasant enough, but the store was busy.', s: 'neutral', th: ['Staff friendliness', 'Wait times'] },
  { t: 'Works, but the return steps could be a lot clearer.', s: 'neutral', th: ['Returns process', 'Communication'] },
  { t: 'Waited 40 minutes and no one even acknowledged me.', s: 'negative', th: ['Wait times', 'Staff friendliness'] },
  { t: 'Checkout kept erroring on my card — I gave up twice.', s: 'negative', th: ['Checkout flow', 'App performance'] },
  { t: 'Third late delivery in a row and zero communication.', s: 'negative', th: ['Delivery speed', 'Communication'] },
  { t: 'The app crashes every single time I open my cart.', s: 'negative', th: ['App performance'] },
  { t: 'Way overpriced for the quality you actually get.', s: 'negative', th: ['Value for money', 'Product quality'] },
  { t: 'Returns were a nightmare — it took three separate calls.', s: 'negative', th: ['Returns process', 'Communication'] },
  { t: 'Item arrived damaged and support never replied.', s: 'negative', th: ['Product quality', 'Communication'] },
  { t: "Rude staff and a huge line. Won't be back.", s: 'negative', th: ['Staff friendliness', 'Wait times'] },
  { t: 'Nobody told me it was backordered until I chased them.', s: 'negative', th: ['Communication'] },
  { t: "Confusing site — I genuinely couldn't find how to check out.", s: 'negative', th: ['Checkout flow', 'Ease of use'] },
];

const FIRST = ['Avery', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Sam', 'Jamie', 'Alex', 'Devon', 'Quinn', 'Reese', 'Skyler', 'Drew', 'Harper', 'Emerson', 'Kai', 'Noor', 'Mateo', 'Priya'];
const LAST = ['Reyes', 'Chen', 'Patel', 'Okafor', 'Nguyen', 'Silva', 'Kim', 'Brooks', 'Rossi', 'Haddad', 'Ivanov', 'Dubois', 'Meyer', 'Santos', 'Walsh', 'Abbott', 'Flores', 'Bauer', 'Costa', 'Rahman'];

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(): Response[] {
  const rnd = mulberry32(20260702);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const int = (lo: number, hi: number) => Math.floor(rnd() * (hi - lo + 1)) + lo;
  const wchannel = (): Channel => {
    const w = rnd();
    if (w < 0.24) return 'Email';
    if (w < 0.44) return 'Web';
    if (w < 0.62) return 'In-app';
    if (w < 0.74) return 'SMS';
    if (w < 0.85) return 'Phone';
    if (w < 0.94) return 'Social';
    return 'Review';
  };
  const scoreFor = (metric: MetricType, s: Sentiment) => {
    if (metric === 'NPS') return s === 'positive' ? int(9, 10) : s === 'neutral' ? int(7, 8) : int(0, 6);
    if (metric === 'CSAT') return s === 'positive' ? int(4, 5) : s === 'neutral' ? 3 : int(1, 2);
    return s === 'positive' ? int(1, 2) : s === 'neutral' ? int(3, 4) : int(5, 7); // CES: higher = worse
  };

  const out: Response[] = [];
  for (let i = 0; i < 160; i++) {
    const roll = rnd();
    const sentiment: Sentiment = roll < 0.62 ? 'positive' : roll < 0.84 ? 'neutral' : 'negative';
    const v = pick(VERBATIMS.filter((x) => x.s === sentiment));
    const program = pick(PROGRAMS);
    out.push({
      id: `r${(1000 + i).toString()}`,
      daysAgo: int(0, 89),
      channel: wchannel(),
      program: program.name,
      metric: program.metric,
      score: scoreFor(program.metric, sentiment),
      sentiment,
      verbatim: v.t,
      themes: v.th,
      customer: `${pick(FIRST)} ${pick(LAST)}`,
      segment: pick(SEGMENTS),
    });
  }
  return out.sort((a, b) => a.daysAgo - b.daysAgo);
}

export const RESPONSES: Response[] = build();

// --- selectors ---

export function inRange(days: number, segment = 'All'): Response[] {
  return RESPONSES.filter((r) => r.daysAgo < days && (segment === 'All' || r.segment === segment));
}
export function priorRange(days: number, segment = 'All'): Response[] {
  return RESPONSES.filter(
    (r) => r.daysAgo >= days && r.daysAgo < days * 2 && (segment === 'All' || r.segment === segment),
  );
}

export function nps(rs: Response[]): number {
  const n = rs.filter((r) => r.metric === 'NPS');
  if (!n.length) return 0;
  const prom = n.filter((r) => r.score >= 9).length;
  const det = n.filter((r) => r.score <= 6).length;
  return Math.round(((prom - det) / n.length) * 100);
}
export function csat(rs: Response[]): number {
  const c = rs.filter((r) => r.metric === 'CSAT');
  if (!c.length) return 0;
  return Math.round((c.reduce((s, r) => s + r.score, 0) / c.length) * 10) / 10;
}
export function ces(rs: Response[]): number {
  const c = rs.filter((r) => r.metric === 'CES');
  if (!c.length) return 0;
  return Math.round((c.reduce((s, r) => s + r.score, 0) / c.length) * 10) / 10;
}
export function sentimentSplit(rs: Response[]): { positive: number; neutral: number; negative: number } {
  const t = rs.length || 1;
  return {
    positive: Math.round((rs.filter((r) => r.sentiment === 'positive').length / t) * 100),
    neutral: Math.round((rs.filter((r) => r.sentiment === 'neutral').length / t) * 100),
    negative: Math.round((rs.filter((r) => r.sentiment === 'negative').length / t) * 100),
  };
}
export function responseRate(rs: Response[]): number {
  // plausible, stable mock: ~32% of invitations respond
  return Math.round((rs.length / (rs.length * 3.12)) * 1000) / 10;
}

export function npsTrend(rs: Response[], points = 8): { label: string; value: number }[] {
  const maxDays = Math.max(...rs.map((r) => r.daysAgo), points);
  const span = Math.ceil((maxDays + 1) / points);
  const out: { label: string; value: number }[] = [];
  for (let p = points - 1; p >= 0; p--) {
    const lo = p * span;
    const hi = (p + 1) * span;
    const bucket = rs.filter((r) => r.daysAgo >= lo && r.daysAgo < hi);
    out.push({ label: p === 0 ? 'now' : `${hi}d`, value: nps(bucket) });
  }
  return out;
}

export function channelCounts(rs: Response[]): { channel: Channel; count: number }[] {
  return CHANNELS.map((channel) => ({ channel, count: rs.filter((r) => r.channel === channel).length }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

export type ThemeStat = {
  theme: string;
  count: number;
  positive: number;
  neutral: number;
  negative: number;
  sentiment: number; // net sentiment -100..100
};
export function themeStats(rs: Response[]): ThemeStat[] {
  return THEMES.map((theme) => {
    const t = rs.filter((r) => r.themes.includes(theme));
    const positive = t.filter((r) => r.sentiment === 'positive').length;
    const negative = t.filter((r) => r.sentiment === 'negative').length;
    const neutral = t.filter((r) => r.sentiment === 'neutral').length;
    const count = t.length;
    return {
      theme,
      count,
      positive,
      neutral,
      negative,
      sentiment: count ? Math.round(((positive - negative) / count) * 100) : 0,
    };
  })
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function relativeTime(daysAgo: number): string {
  if (daysAgo <= 0) return 'today';
  if (daysAgo === 1) return 'yesterday';
  if (daysAgo < 7) return `${daysAgo}d ago`;
  if (daysAgo < 30) return `${Math.floor(daysAgo / 7)}w ago`;
  return `${Math.floor(daysAgo / 30)}mo ago`;
}

export function scoreLabel(r: Response): string {
  if (r.metric === 'NPS') return `NPS ${r.score}`;
  if (r.metric === 'CSAT') return `CSAT ${r.score}/5`;
  return `CES ${r.score}/7`;
}
