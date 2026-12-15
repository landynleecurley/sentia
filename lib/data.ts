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

// --- presentation helpers for the responses grid + detail (all pure / SSR-safe) ---

const idn = (r: Response) => Number(r.id.slice(1));

export type Store = { id: string; name: string; city: string };

// SoleStripe stores / channels — the retail default (overridable per vertical).
export const RETAIL_STORES: Record<string, Store> = {
  West: { id: 'SS-SD', name: 'SoleStripe San Diego', city: 'San Diego, USA' },
  Northeast: { id: 'SS-SOHO', name: 'SoleStripe SoHo', city: 'New York, USA' },
  Midwest: { id: 'SS-CHI', name: 'SoleStripe Chicago', city: 'Chicago, USA' },
  South: { id: 'SS-ATX', name: 'SoleStripe Austin', city: 'Austin, USA' },
  International: { id: 'SS-COM', name: 'SoleStripe.com', city: 'Online' },
};
export function propertyOf(r: Response, stores: Record<string, Store> = RETAIL_STORES): Store {
  return stores[r.segment] ?? Object.values(stores)[0];
}

export const RETAIL_PRODUCTS = ['Velocity Runner', 'Apex Trainer', 'Court Classic', 'Trailblazer GTX', 'Momentum Elite', 'Retro ’92', 'Cloudstep', 'Street Pro'];
export function productOf(r: Response, products: string[] = RETAIL_PRODUCTS, sizeUnit: string | null = 'US'): string {
  const name = products[idn(r) % products.length];
  return sizeUnit ? `${name} · ${sizeUnit} ${6 + (idn(r) % 8)}` : name;
}

export const RETAIL_FULFILLMENT = ['Standard shipping', 'Express shipping', 'Store pickup', 'Same-day delivery'];
export function fulfillment(r: Response, pool: string[] = RETAIL_FULFILLMENT): string {
  return pool[idn(r) % pool.length];
}

export function orderNumber(r: Response, prefix = 'SS-'): string {
  return `${prefix}${100000 + ((idn(r) * 98765) % 900000)}`;
}

export function guestName(r: Response): string {
  const parts = r.customer.split(' ');
  const first = parts.shift() ?? r.customer;
  return parts.length ? `${parts.join(' ')}, ${first}` : first;
}

// Normalise every metric onto a 0–10 "overall" so one score column reads cleanly.
export function overallScore(r: Response): number {
  if (r.metric === 'NPS') return r.score; // already 0–10
  if (r.metric === 'CSAT') return r.score * 2; // 1–5 → 2–10
  return Math.max(1, 11 - Math.round((r.score / 7) * 10)); // CES: higher = worse → invert
}

// A plausible secondary "service" score, deterministic and sometimes blank.
export function serviceScore(r: Response): number | null {
  if (idn(r) % 4 === 0) return null;
  const base = overallScore(r);
  const delta = ((idn(r) * 31) % 3) - 1; // -1, 0, 1
  return Math.min(10, Math.max(1, base + delta));
}

export function npsSegmentLabel(r: Response): string {
  const s = overallScore(r);
  if (s >= 9) return 'Promoters (9,10)';
  if (s >= 7) return 'Passives (7,8)';
  return 'Detractors (0-6)';
}

const METHOD: Record<Channel, string> = {
  Email: 'Email survey',
  Web: 'Website intercept',
  'In-app': 'In-app survey',
  SMS: 'SMS survey',
  Phone: 'Phone survey',
  Social: 'Social review',
  Review: 'Online review',
};
export function surveyMethod(r: Response): string {
  return METHOD[r.channel];
}

export const RETAIL_ACQUISITION = ['Direct', 'Google Shopping', 'Instagram', 'Marketplace', 'Email campaign', 'Referral'];
export function corpName(r: Response, pool: string[] = RETAIL_ACQUISITION): string {
  return pool[idn(r) % pool.length];
}

const GUEST_COUNTRIES = [
  'United States',
  'Italy',
  'Germany',
  'United Kingdom',
  'Spain',
  'France',
  'Canada',
  'Netherlands',
];
export function guestCountry(r: Response): string {
  return GUEST_COUNTRIES[idn(r) % GUEST_COUNTRIES.length];
}

export function guestEmail(r: Response): string {
  const [first, last] = r.customer.toLowerCase().split(' ');
  return `${first}.${last ?? 'guest'}@example.com`;
}

export function confirmationNo(r: Response): string {
  return String(700000000 + ((idn(r) * 98765) % 99999999));
}

export const RETAIL_LOYALTY = ['New', 'Member', 'Member', 'VIP', 'Insider'];
export function customerType(r: Response, tiers: string[] = RETAIL_LOYALTY): string {
  return tiers[idn(r) % tiers.length];
}

export function nights(r: Response): number {
  return 1 + ((idn(r) * 7) % 7);
}

// Fixed demo "today" so absolute dates are deterministic (no argless new Date()).
const BASE_DATE_MS = Date.UTC(2025, 0, 8, 0, 0, 0);
const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
function fmt(ms: number): { date: string; time: string; dateTime: string } {
  const d = new Date(ms);
  const date = `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${d.getUTCFullYear()}`;
  let h = d.getUTCHours();
  const ap = h < 12 ? 'AM' : 'PM';
  h = h % 12 || 12;
  const time = `${h}:${pad(d.getUTCMinutes())} ${ap}`;
  return { date, time, dateTime: `${date}, ${time}` };
}
function stampMs(r: Response): number {
  const minsOfDay = (idn(r) * 137 + 271) % 1440;
  return BASE_DATE_MS - r.daysAgo * 86_400_000 + minsOfDay * 60_000;
}
export function responseDateTime(r: Response) {
  return fmt(stampMs(r));
}
export function checkoutDate(r: Response): string {
  return fmt(stampMs(r) - nights(r) * 86_400_000).date;
}

// Social / online reviews carry the platform they were imported from. The union
// is a superset across verticals; each vertical config supplies its own whitelist.
export type SocialSource =
  | 'Google'
  | 'Trustpilot'
  | 'Amazon'
  | 'Facebook'
  | 'Instagram'
  | 'Yelp'
  | 'Tripadvisor'
  | 'Booking.com'
  | 'Expedia'
  | 'Airbnb'
  | 'OpenTable'
  | 'DoorDash';

// Default whitelist = clothing / e-commerce retail (the SoleStripe demo).
export const RETAIL_SOURCES: SocialSource[] = ['Google', 'Trustpilot', 'Amazon', 'Facebook', 'Instagram', 'Yelp'];

export function sourceForChannel(
  channel: Channel,
  id: string,
  pool: SocialSource[] = RETAIL_SOURCES,
): SocialSource | null {
  if ((channel !== 'Social' && channel !== 'Review') || pool.length === 0) return null;
  return pool[(Number(id.slice(1)) || 0) % pool.length];
}
export function socialSource(r: Response): SocialSource | null {
  return sourceForChannel(r.channel, r.id);
}

export function programSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
