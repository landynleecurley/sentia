// Deterministic, seeded mock XM dataset so SSR and client render identically.

export type Sentiment = 'positive' | 'neutral' | 'negative';
export type Channel = 'Email' | 'Web' | 'In-app' | 'SMS' | 'Phone' | 'Review';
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
export const CHANNELS: Channel[] = ['Email', 'Web', 'In-app', 'SMS', 'Phone', 'Review'];

export type Program = {
  name: string;
  metric: MetricType;
  type: 'Relational' | 'Transactional' | 'Always-on' | 'Listening';
  // A paused program stopped collecting this many days ago; what it collected
  // before then stays.
  pausedDaysAgo?: number;
};

// Listening programs pick up reviews people leave unprompted on review sites
// and app stores: there is no survey behind them and no invitation to respond to.
export const PROGRAMS: Program[] = [
  { name: 'Relationship NPS', metric: 'NPS', type: 'Relational' },
  { name: 'Post-purchase NPS', metric: 'NPS', type: 'Transactional' },
  { name: 'Support CSAT', metric: 'CSAT', type: 'Transactional' },
  { name: 'Onboarding CES', metric: 'CES', type: 'Transactional' },
  { name: 'Website feedback', metric: 'CSAT', type: 'Always-on', pausedDaysAgo: 16 },
  { name: 'App store reviews', metric: 'CSAT', type: 'Listening' },
  { name: 'Review sites', metric: 'CSAT', type: 'Listening' },
];

export const isListening = (p: Program) => p.type === 'Listening';
export const isPaused = (p: Program) => p.pausedDaysAgo !== undefined;

// Where a comment could have come from. Untagged comments fit any program;
// 'store' ones describe a visit and 'call' ones a phone call, so they only
// turn up in programs that hear about those.
type Setting = 'store' | 'call';

// How each program is distributed: its share of all responses, the channels it
// collects on, the share of invitations that come back (null when nobody was
// invited), how its sentiment leans from the company-wide mix, and which
// settings its comments can describe.
const PROGRAM_MIX: Record<
  string,
  { weight: number; channels: [Channel, number][]; rate: number | null; lean: { pos: number; neg: number }; hears: Setting[] }
> = {
  'Relationship NPS': { weight: 12, channels: [['Email', 70], ['In-app', 20], ['SMS', 10]], rate: 18.4, lean: { pos: -0.05, neg: 0.02 }, hears: ['store', 'call'] },
  'Post-purchase NPS': { weight: 28, channels: [['Email', 50], ['SMS', 30], ['In-app', 20]], rate: 31.7, lean: { pos: 0.06, neg: -0.03 }, hears: ['store'] },
  'Support CSAT': { weight: 20, channels: [['Phone', 45], ['Email', 30], ['SMS', 25]], rate: 42.3, lean: { pos: 0.12, neg: -0.06 }, hears: ['call'] },
  'Onboarding CES': { weight: 10, channels: [['In-app', 75], ['Email', 25]], rate: 26.8, lean: { pos: 0, neg: 0 }, hears: [] },
  'Website feedback': { weight: 18, channels: [['Web', 100]], rate: 6.2, lean: { pos: -0.08, neg: 0.03 }, hears: [] },
  'App store reviews': { weight: 5, channels: [['Review', 100]], rate: null, lean: { pos: 0.02, neg: 0.05 }, hears: [] },
  'Review sites': { weight: 9, channels: [['Review', 100]], rate: null, lean: { pos: -0.14, neg: 0.13 }, hears: ['store', 'call'] },
};

type Verbatim = { t: string; s: Sentiment; th: string[]; at?: Setting };

const POSITIVE: Verbatim[] = [
  { t: 'The rep went out of their way to sort my issue — genuinely impressed.', s: 'positive', th: ['Staff friendliness', 'Communication'] },
  { t: 'Checkout was quick and completely painless.', s: 'positive', th: ['Checkout flow', 'Ease of use'] },
  { t: 'Arrived a day early and the quality is fantastic.', s: 'positive', th: ['Delivery speed', 'Product quality'] },
  { t: "Easiest return I've ever done — no questions asked.", s: 'positive', th: ['Returns process', 'Ease of use'] },
  { t: "Great value for what you pay. I'll definitely be back.", s: 'positive', th: ['Value for money'] },
  { t: 'The app is fast and everything is exactly where I expect it.', s: 'positive', th: ['App performance', 'Ease of use'] },
  { t: 'Friendly team and I was in and out in minutes.', s: 'positive', th: ['Staff friendliness', 'Wait times'], at: 'store' },
  { t: 'Product exceeded expectations — feels genuinely premium.', s: 'positive', th: ['Product quality'] },
  { t: 'Support answered in under a minute. Love that.', s: 'positive', th: ['Wait times', 'Staff friendliness'] },
  { t: 'Really intuitive — setup took me about two minutes.', s: 'positive', th: ['Ease of use'] },
  { t: 'Tracking updates were spot on, I knew exactly when it would land.', s: 'positive', th: ['Communication', 'Delivery speed'] },
  { t: 'Apple Pay at checkout made it a ten-second purchase.', s: 'positive', th: ['Checkout flow'] },
  { t: 'Jess at the front desk remembered my last order. Small thing, big difference.', s: 'positive', th: ['Staff friendliness'], at: 'store' },
  { t: 'Exchanged for a different size in store, took five minutes.', s: 'positive', th: ['Returns process', 'Wait times'], at: 'store' },
  { t: 'The new app update is noticeably snappier.', s: 'positive', th: ['App performance'] },
  { t: 'Third order this year and every one has been flawless.', s: 'positive', th: ['Product quality', 'Delivery speed'] },
  { t: 'The sale price made it a no-brainer, and it still feels high-end.', s: 'positive', th: ['Value for money', 'Product quality'] },
  { t: 'Chat support fixed my address mistake before it shipped. Lifesaver.', s: 'positive', th: ['Communication', 'Staff friendliness'] },
  { t: 'Found what I wanted in two taps with the filters.', s: 'positive', th: ['Ease of use', 'App performance'] },
  { t: 'Same-day delivery actually arrived the same day. Impressive.', s: 'positive', th: ['Delivery speed'] },
  { t: 'Return label was in the box already. Why doesn’t everyone do this?', s: 'positive', th: ['Returns process'] },
  { t: 'The staff gave honest advice instead of upselling me.', s: 'positive', th: ['Staff friendliness', 'Value for money'], at: 'store' },
  { t: 'Refund hit my card two days after drop-off.', s: 'positive', th: ['Returns process', 'Communication'] },
  { t: 'Loyalty points covered half my order — nice surprise.', s: 'positive', th: ['Value for money'] },
  { t: 'Clean store, short line, helpful people. Exactly what you want.', s: 'positive', th: ['Wait times', 'Staff friendliness'], at: 'store' },
  { t: 'Saved card and address meant checkout took seconds.', s: 'positive', th: ['Checkout flow', 'Ease of use'] },
  { t: 'Packaging was great and nothing was damaged.', s: 'positive', th: ['Product quality', 'Delivery speed'] },
  { t: 'They followed up a week later to make sure everything fit. Classy.', s: 'positive', th: ['Communication'] },
  { t: 'The size guide was accurate for once.', s: 'positive', th: ['Product quality', 'Ease of use'] },
  { t: 'Got a real person on the phone straight away.', s: 'positive', th: ['Wait times', 'Communication'], at: 'call' },
  { t: 'Price matched a competitor without any fuss.', s: 'positive', th: ['Value for money', 'Staff friendliness'] },
  { t: 'Wore them for a month straight and they still look new.', s: 'positive', th: ['Product quality'] },
  { t: 'Checkout is so much smoother since the redesign.', s: 'positive', th: ['Checkout flow'] },
  { t: 'Order confirmation, shipping and delivery emails were all clear and timely.', s: 'positive', th: ['Communication', 'Delivery speed'] },
  { t: 'Super easy to swap colors through the app.', s: 'positive', th: ['Returns process', 'App performance'] },
  { t: 'Staff in the Austin store are the best — always patient.', s: 'positive', th: ['Staff friendliness'], at: 'store' },
  { t: 'Quality for the price beats anything at the mall.', s: 'positive', th: ['Value for money', 'Product quality'] },
  { t: 'App remembered my size so I never have to look it up.', s: 'positive', th: ['Ease of use', 'App performance'] },
  { t: 'Pickup order was ready before I even got the notification.', s: 'positive', th: ['Wait times', 'Delivery speed'], at: 'store' },
  { t: 'Support explained the delay honestly and threw in free shipping.', s: 'positive', th: ['Communication', 'Value for money'] },
  { t: 'Smooth from start to finish. No notes.', s: 'positive', th: ['Ease of use'] },
  { t: 'They fixed the stitching under warranty, no hassle.', s: 'positive', th: ['Product quality', 'Returns process'] },
  { t: 'The associate grabbed three sizes so I didn’t have to wait.', s: 'positive', th: ['Staff friendliness', 'Wait times'], at: 'store' },
  { t: 'Checkout with PayPal worked first time, every time.', s: 'positive', th: ['Checkout flow'] },
  { t: 'Fast, friendly and exactly as described.', s: 'positive', th: ['Delivery speed', 'Staff friendliness'] },
];

const NEUTRAL: Verbatim[] = [
  { t: 'It was fine. Nothing special, but no complaints.', s: 'neutral', th: ['Value for money'] },
  { t: 'Decent experience, though the app felt a little slow.', s: 'neutral', th: ['App performance'] },
  { t: 'Got what I needed. Checkout was a bit clunky.', s: 'neutral', th: ['Checkout flow'] },
  { t: 'Okay overall. Delivery was about what I expected.', s: 'neutral', th: ['Delivery speed'] },
  { t: 'Staff were pleasant enough, but the store was busy.', s: 'neutral', th: ['Staff friendliness', 'Wait times'], at: 'store' },
  { t: 'Works, but the return steps could be a lot clearer.', s: 'neutral', th: ['Returns process', 'Communication'] },
  { t: 'Good product, a little pricey for what it is.', s: 'neutral', th: ['Value for money', 'Product quality'] },
  { t: 'Delivery took the full five days. Fine, not fast.', s: 'neutral', th: ['Delivery speed'] },
  { t: 'Had to log in twice but got there in the end.', s: 'neutral', th: ['App performance', 'Ease of use'] },
  { t: 'Nice enough store. Hard to find someone to help though.', s: 'neutral', th: ['Staff friendliness'], at: 'store' },
  { t: 'Return was processed, just took longer than I hoped.', s: 'neutral', th: ['Returns process'] },
  { t: 'Search results were a bit hit and miss.', s: 'neutral', th: ['Ease of use'] },
  { t: 'Shipping emails were vague on the actual delivery day.', s: 'neutral', th: ['Communication', 'Delivery speed'] },
  { t: 'Quality is good, sizing runs a little small.', s: 'neutral', th: ['Product quality'] },
  { t: 'Waited about ten minutes at the register. Not terrible.', s: 'neutral', th: ['Wait times'], at: 'store' },
  { t: 'Promo code wouldn’t apply until I refreshed.', s: 'neutral', th: ['Checkout flow', 'Value for money'] },
  { t: 'Support solved it but I had to explain twice.', s: 'neutral', th: ['Communication', 'Staff friendliness'] },
  { t: 'App is fine, the website is easier to use.', s: 'neutral', th: ['App performance', 'Ease of use'] },
  { t: 'Average experience — I’d shop again if the price is right.', s: 'neutral', th: ['Value for money'] },
  { t: 'Order arrived split into two boxes on different days.', s: 'neutral', th: ['Delivery speed', 'Communication'] },
  { t: 'Product is nice, the box was a bit beaten up.', s: 'neutral', th: ['Product quality', 'Delivery speed'] },
  { t: 'Store pickup worked, the desk was just hard to find.', s: 'neutral', th: ['Ease of use', 'Wait times'], at: 'store' },
  { t: 'Checkout asked for my address three times.', s: 'neutral', th: ['Checkout flow'] },
  { t: 'Fine overall. Hold music could be shorter.', s: 'neutral', th: ['Wait times'], at: 'call' },
  { t: 'Exchange was okay, but I paid return shipping.', s: 'neutral', th: ['Returns process', 'Value for money'] },
];

const NEGATIVE: Verbatim[] = [
  { t: 'Waited 40 minutes and no one even acknowledged me.', s: 'negative', th: ['Wait times', 'Staff friendliness'], at: 'store' },
  { t: 'Way overpriced for the quality you actually get.', s: 'negative', th: ['Value for money', 'Product quality'] },
  { t: 'Returns were a nightmare — it took three separate calls.', s: 'negative', th: ['Returns process', 'Communication'], at: 'call' },
  { t: 'Item arrived damaged and support never replied.', s: 'negative', th: ['Product quality', 'Communication'] },
  { t: "Rude staff and a huge line. Won't be back.", s: 'negative', th: ['Staff friendliness', 'Wait times'], at: 'store' },
  { t: 'Nobody told me it was backordered until I chased them.', s: 'negative', th: ['Communication'] },
  { t: 'Sole started peeling after three weeks.', s: 'negative', th: ['Product quality'] },
  { t: 'On hold for 25 minutes, then the call dropped.', s: 'negative', th: ['Wait times', 'Communication'], at: 'call' },
  { t: 'Refund still hasn’t shown up after two weeks.', s: 'negative', th: ['Returns process'] },
  { t: 'The associate rolled their eyes when I asked for another size.', s: 'negative', th: ['Staff friendliness'], at: 'store' },
  { t: 'Charged me for shipping that was supposed to be free.', s: 'negative', th: ['Value for money', 'Checkout flow'] },
  { t: 'Wrong color arrived and I had to pay to send it back.', s: 'negative', th: ['Returns process', 'Product quality'] },
  { t: 'Chat bot went in circles and never got me to a person.', s: 'negative', th: ['Communication', 'Ease of use'] },
  { t: 'Store said they’d call when my size came in. They didn’t.', s: 'negative', th: ['Communication', 'Staff friendliness'], at: 'store' },
  { t: 'Price dropped a day after I bought and they wouldn’t adjust it.', s: 'negative', th: ['Value for money'] },
  { t: 'Couldn’t figure out how to start a return in the app.', s: 'negative', th: ['Returns process', 'Ease of use'] },
  { t: 'Line out the door and only one register open.', s: 'negative', th: ['Wait times'], at: 'store' },
  { t: 'Seams split the first time I wore them.', s: 'negative', th: ['Product quality'] },
  { t: 'Every page takes forever to load on my phone.', s: 'negative', th: ['App performance'] },
  { t: 'Support closed my ticket without fixing anything.', s: 'negative', th: ['Communication', 'Staff friendliness'] },
];

// Checkout incident (~5–7 weeks ago): payment errors spike, then a fix ships.
const INCIDENT: Verbatim[] = [
  { t: 'Checkout kept erroring on my card — I gave up twice.', s: 'negative', th: ['Checkout flow', 'App performance'] },
  { t: 'The app crashes every single time I open my cart.', s: 'negative', th: ['App performance'] },
  { t: "Confusing site — I genuinely couldn't find how to check out.", s: 'negative', th: ['Checkout flow', 'Ease of use'] },
  { t: 'Payment went through twice and I had to call to get it reversed.', s: 'negative', th: ['Checkout flow', 'Communication'] },
  { t: '“Something went wrong” at the last step, three times in a row.', s: 'negative', th: ['Checkout flow', 'App performance'] },
  { t: 'Cart emptied itself while I was entering my card.', s: 'negative', th: ['Checkout flow', 'App performance'] },
  { t: 'Promo code broke the whole checkout page.', s: 'negative', th: ['Checkout flow'] },
  { t: 'Spinner of death on the pay button. Bought elsewhere.', s: 'negative', th: ['Checkout flow', 'App performance'] },
  { t: 'App froze on the payment screen and logged me out.', s: 'negative', th: ['App performance', 'Ease of use'] },
  { t: 'Tried Apple Pay, card and PayPal. None of them worked.', s: 'negative', th: ['Checkout flow'] },
];

// Emerging issue (last ~3 weeks): a carrier change is slowing deliveries.
const DELIVERY: Verbatim[] = [
  { t: 'Third late delivery in a row and zero communication.', s: 'negative', th: ['Delivery speed', 'Communication'] },
  { t: 'Tracking said delivered. It wasn’t.', s: 'negative', th: ['Delivery speed', 'Communication'] },
  { t: 'Paid for express, got it a week later.', s: 'negative', th: ['Delivery speed', 'Value for money'] },
  { t: 'Package sat at the depot for six days with no updates.', s: 'negative', th: ['Delivery speed', 'Communication'] },
  { t: 'Missed my event because the order showed up late.', s: 'negative', th: ['Delivery speed'] },
  { t: 'New courier left it in the rain on my doorstep.', s: 'negative', th: ['Delivery speed', 'Product quality'] },
  { t: 'Delivery window kept moving every day.', s: 'negative', th: ['Delivery speed', 'Communication'] },
];

const FIRST = ['Avery', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Sam', 'Jamie', 'Alex', 'Devon', 'Quinn', 'Reese', 'Skyler', 'Drew', 'Harper', 'Emerson', 'Kai', 'Noor', 'Mateo', 'Priya', 'Lena', 'Omar', 'Sofia', 'Marcus', 'Hana', 'Diego', 'Zara', 'Elliot', 'Maya', 'Theo'];
const LAST = ['Reyes', 'Chen', 'Patel', 'Okafor', 'Nguyen', 'Silva', 'Kim', 'Brooks', 'Rossi', 'Haddad', 'Ivanov', 'Dubois', 'Meyer', 'Santos', 'Walsh', 'Abbott', 'Flores', 'Bauer', 'Costa', 'Rahman', 'Larsen', 'Moreau', 'Tanaka', 'Osei', 'Novak', 'Garcia', 'Hughes', 'Ali', 'Fischer', 'Park'];

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The demo's "now" is the moment it was built (DEMO_NOW, injected by
// next.config.ts so server and browser agree). Dates are shown as Pacific Time
// wall-clock (the demo brand is based in San Diego), so no timestamp is ever
// later than the build and every visitor sees the same values.
const DEMO_NOW = Number(process.env.DEMO_NOW ?? Date.UTC(2026, 0, 1, 20));
function pacificWallClock(ms: number): { dayMs: number; minutes: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(ms))
      .map((p) => [p.type, p.value]),
  );
  return {
    dayMs: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}
const NOW_PT = pacificWallClock(DEMO_NOW);
const TODAY_MS = NOW_PT.dayMs; // today's Pacific calendar date, as UTC midnight
const NOW_MINUTES = NOW_PT.minutes; // minutes past midnight, Pacific
export const TIME_ZONE_LABEL = 'PT';
const DAY_MS = 86_400_000;

// Expected sentiment mix by day. A checkout incident peaks ~6 weeks ago and is
// fixed; things then improve, except delivery, which is slipping recently.
function mixFor(daysAgo: number): { pos: number; neg: number; incident: number; delivery: number } {
  const incident = Math.max(0, 1 - Math.abs(daysAgo - 42) / 8); // 0..1, peak at 42d
  const recovery = daysAgo < 34 ? (34 - daysAgo) / 34 : 0; // 0..1 toward today
  const delivery = daysAgo < 21 ? (21 - daysAgo) / 21 : 0;
  const neg = 0.16 + incident * 0.2 - recovery * 0.05 + delivery * 0.04;
  const pos = 0.6 - incident * 0.16 + recovery * 0.06 - delivery * 0.03;
  return { pos, neg, incident, delivery };
}

function build(): Response[] {
  const rnd = mulberry32(20261215);
  const int = (lo: number, hi: number) => Math.floor(rnd() * (hi - lo + 1)) + lo;
  const weighted = <T,>(items: [T, number][]): T => {
    const total = items.reduce((s, [, w]) => s + w, 0);
    let x = rnd() * total;
    for (const [v, w] of items) if ((x -= w) < 0) return v;
    return items[items.length - 1][0];
  };
  // A shuffled bag cycles through every verbatim before any repeats, so a page
  // of recent feedback never shows the same comment twice. A draw takes the
  // next comment the program could plausibly hear; the ones it skips stay
  // queued for other programs.
  const bag = (pool: Verbatim[]) => {
    let queue: Verbatim[] = [];
    const shuffled = () => {
      const q = [...pool];
      for (let i = q.length - 1; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [q[i], q[j]] = [q[j], q[i]];
      }
      return q;
    };
    return (hears: Setting[]) => {
      const fits = (v: Verbatim) => !v.at || hears.includes(v.at);
      if (!queue.some(fits)) queue = [...shuffled(), ...queue];
      for (let i = queue.length - 1; ; i--) if (fits(queue[i])) return queue.splice(i, 1)[0];
    };
  };
  const nextPos = bag(POSITIVE);
  const nextNeu = bag(NEUTRAL);
  const nextNeg = bag(NEGATIVE);
  const nextIncident = bag(INCIDENT);
  const nextDelivery = bag(DELIVERY);

  // A fixed customer base: each person keeps one region, and a skewed draw
  // gives regulars several interactions while most appear once or twice.
  const names: string[] = [];
  for (const f of FIRST) for (const l of LAST) names.push(`${f} ${l}`);
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const customers = names.slice(0, 420).map((name) => ({
    name,
    segment: weighted<string>([['West', 26], ['Northeast', 24], ['Midwest', 16], ['South', 18], ['International', 16]]),
  }));
  const programsOn = (d: number) =>
    PROGRAMS.filter((p) => d >= (p.pausedDaysAgo ?? 0)).map((p) => [p, PROGRAM_MIX[p.name].weight] as [Program, number]);

  const scoreFor = (program: Program, s: Sentiment) => {
    const metric = program.metric;
    if (metric === 'NPS') return s === 'positive' ? int(9, 10) : s === 'neutral' ? int(7, 8) : int(0, 6);
    // Public star ratings bunch at the ends: people who bother to post mostly
    // give five stars or one.
    if (metric === 'CSAT' && isListening(program))
      return s === 'positive' ? (rnd() < 0.8 ? 5 : 4) : s === 'neutral' ? 3 : rnd() < 0.8 ? 1 : 2;
    if (metric === 'CSAT') return s === 'positive' ? int(4, 5) : s === 'neutral' ? 3 : int(1, 2);
    return s === 'positive' ? int(1, 2) : s === 'neutral' ? int(3, 4) : int(5, 7); // CES: higher = worse
  };

  const out: Response[] = [];
  // Error diffusion, kept per program, holds each program's daily sentiment mix
  // close to its target, so trend lines tell the story instead of bouncing on
  // small-sample noise.
  const carry = new Map(PROGRAMS.map((p) => [p.name, { pos: rnd() * 0.5, neg: rnd() * 0.5 }]));
  for (let d = 89; d >= 0; d--) {
    const weekday = new Date(TODAY_MS - d * DAY_MS).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const volume = Math.round((weekend ? 8 : 12) + (89 - d) / 30 + rnd() * 3);
    const mix = mixFor(d);
    const programs = programsOn(d);
    for (let k = 0; k < volume; k++) {
      const program = weighted(programs);
      const { lean, hears } = PROGRAM_MIX[program.name];
      const c = carry.get(program.name)!;
      c.pos += mix.pos + lean.pos;
      c.neg += mix.neg + lean.neg;
      let sentiment: Sentiment = 'neutral';
      if (c.neg >= 0.5 && c.neg >= c.pos) {
        sentiment = 'negative';
        c.neg -= 1;
      } else if (c.pos >= 0.5) {
        sentiment = 'positive';
        c.pos -= 1;
      }
      let v: Verbatim;
      if (sentiment === 'positive') v = nextPos(hears);
      else if (sentiment === 'neutral') v = nextNeu(hears);
      else if (rnd() < mix.incident * 0.85) v = nextIncident(hears);
      else if (rnd() < mix.delivery * 0.6) v = nextDelivery(hears);
      else v = nextNeg(hears);

      const customer = customers[Math.floor(Math.pow(rnd(), 1.3) * customers.length)];
      out.push({
        id: `r${1000 + out.length}`,
        daysAgo: d,
        channel: weighted(PROGRAM_MIX[program.name].channels),
        program: program.name,
        metric: program.metric,
        score: scoreFor(program, sentiment),
        sentiment,
        verbatim: v.t,
        themes: v.th,
        customer: customer.name,
        segment: customer.segment,
      });
    }
  }
  return out.sort((a, b) => a.daysAgo - b.daysAgo || Number(b.id.slice(1)) - Number(a.id.slice(1)));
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
export function responseRate(rs: Response[]): number | null {
  // Each program has its own invitation response rate; a mixed set averages
  // them. Unprompted reviews answer no invitation, so they don't
  // count, and a set made only of them has no rate.
  const rates = rs.map((r) => PROGRAM_MIX[r.program]?.rate).filter((x): x is number => x != null);
  if (!rates.length) return null;
  return Math.round((rates.reduce((s, x) => s + x, 0) / rates.length) * 10) / 10;
}

// --- programs ---

export function programScore(metric: MetricType, rs: Response[]): number {
  return metric === 'NPS' ? nps(rs) : metric === 'CSAT' ? csat(rs) : ces(rs);
}

export function programScoreText(metric: MetricType, rs: Response[]): string {
  if (metric === 'NPS') {
    const v = nps(rs);
    return v > 0 ? `+${v}` : `${v}`;
  }
  if (metric === 'CSAT') return `${csat(rs).toFixed(1)}/5`;
  return `${ces(rs).toFixed(1)}/7`;
}

/**
 * A program's score in equal periods across the days it was collecting: the
 * last 90 days, or up to the day it paused. A period with no responses holds
 * the previous value rather than dropping to zero.
 */
export function programTrend(p: Program, rs: Response[], points = 8): { label: string; value: number }[] {
  const start = p.pausedDaysAgo ?? 0;
  const span = Math.ceil((90 - start) / points);
  const out: { label: string; value: number }[] = [];
  for (let i = points - 1; i >= 0; i--) {
    const lo = start + i * span;
    const hi = lo + span;
    const bucket = rs.filter((r) => r.daysAgo >= lo && r.daysAgo < hi);
    const value = bucket.length ? programScore(p.metric, bucket) : (out.at(-1)?.value ?? 0);
    out.push({ label: i > 0 ? `${hi}d` : start ? `${start}d` : 'now', value });
  }
  return out;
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

// `number` is the location's own number (store #, property #), shown in place
// of an order number so a response is traced to where it happened.
export type Store = { id: string; number: string; name: string; city: string };

// SoleStripe stores / channels — the retail default (overridable per vertical).
export const RETAIL_STORES: Record<string, Store> = {
  West: { id: 'SS-SD', number: '101', name: 'SoleStripe San Diego', city: 'San Diego, USA' },
  Northeast: { id: 'SS-SOHO', number: '114', name: 'SoleStripe SoHo', city: 'New York, USA' },
  Midwest: { id: 'SS-CHI', number: '122', name: 'SoleStripe Chicago', city: 'Chicago, USA' },
  South: { id: 'SS-ATX', number: '137', name: 'SoleStripe Austin', city: 'Austin, USA' },
  International: { id: 'SS-COM', number: '900', name: 'SoleStripe.com', city: 'Online' },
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

// The segment a score falls in, named for its own metric: NPS has promoters
// and detractors, CSAT satisfied customers, CES effort (lower is better).
export function scoreSegment(r: Response): [string, string] {
  if (r.metric === 'NPS')
    return ['Net Promoter Segment', r.score >= 9 ? 'Promoter (9–10)' : r.score >= 7 ? 'Passive (7–8)' : 'Detractor (0–6)'];
  if (r.metric === 'CSAT')
    return ['Satisfaction', r.score >= 4 ? 'Satisfied (4–5)' : r.score === 3 ? 'Neutral (3)' : 'Dissatisfied (1–2)'];
  return ['Effort', r.score <= 3 ? 'Low effort (1–3)' : r.score === 4 ? 'Neutral (4)' : 'High effort (5–7)'];
}

const METHOD: Record<Channel, string> = {
  Email: 'Email survey',
  Web: 'Website intercept',
  'In-app': 'In-app survey',
  SMS: 'SMS survey',
  Phone: 'Phone survey',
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

// Annual revenue for an account, stable per customer name (FNV-1a hash), so the
// same customer shows the same ARR on every page.
export function accountArr(name: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  return 5000 + Math.round(((h >>> 0) % 75000) / 500) * 500;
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

// Absolute dates count back from the build date (TODAY_MS above).
const BASE_DATE_MS = TODAY_MS;
const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function fmt(ms: number): { date: string; time: string; dateTime: string; long: string } {
  const d = new Date(ms);
  const date = `${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${d.getUTCFullYear()}`;
  let h = d.getUTCHours();
  const ap = h < 12 ? 'AM' : 'PM';
  h = h % 12 || 12;
  const time = `${h}:${pad(d.getUTCMinutes())} ${ap}`;
  // Written out, for a comment's byline: "December 14, 2026, 3:03 PM".
  const long = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${time}`;
  return { date, time, dateTime: `${date}, ${time}`, long };
}
// Time of day a response arrived, in minutes after midnight Pacific: 7am–10pm
// on past days; today, only times before the build so nothing is in the future.
export function minutesOfDay(r: Response): number {
  const frac = ((idn(r) * 137 + 271) % 900) / 900;
  if (r.daysAgo > 0) return Math.floor(420 + frac * 900);
  const end = Math.max(1, NOW_MINUTES - 5);
  const start = Math.min(420, Math.floor(end / 2));
  return Math.floor(start + frac * (end - start));
}
function stampMs(r: Response): number {
  return BASE_DATE_MS - r.daysAgo * 86_400_000 + minutesOfDay(r) * 60_000;
}
export function responseDateTime(r: Response) {
  return fmt(stampMs(r));
}
export function checkoutDate(r: Response): string {
  return fmt(stampMs(r) - nights(r) * 86_400_000).date;
}

// Online reviews carry the site they were imported from. The union
// is a superset across verticals; each vertical config supplies its own whitelist.
export type ReviewSite =
  | 'Google'
  | 'Trustpilot'
  | 'Amazon'
  | 'Facebook'
  | 'Yelp'
  | 'Tripadvisor'
  | 'Booking.com'
  | 'Expedia'
  | 'Airbnb'
  | 'OpenTable'
  | 'DoorDash';

// Default whitelist = clothing / e-commerce retail (the SoleStripe demo): the
// review sites the brand collects reviews from, most-heard-from first.
// Facebook counts for its page reviews.
export const RETAIL_SOURCES: ReviewSite[] = ['Google', 'Trustpilot', 'Amazon', 'Yelp', 'Facebook'];

export function programSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
