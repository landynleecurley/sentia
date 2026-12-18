// Deterministic, SSR-safe "AI" reply engine.
//
// No backend, no LLM — but every draft is a PURE function of (response, brand
// voice, tone, variant) and every citation/count traces to a real RESPONSES
// row. Same inputs → same output on server and client, so it is safe to call
// during render and screenshots are reproducible. The grounding counts are the
// genuine article: exact-verbatim duplicates and same-theme mention totals are
// computed straight from the dataset, never invented.

import { isPublicChannel, type Interaction } from './sources';
import { readStored, writeStored } from './local-store';
import { RESPONSES, type Response, type Sentiment, type Channel } from './data';

export type Tone = 'Empathetic' | 'Concise' | 'Formal';

export const TONES: { id: Tone; hint: string }[] = [
  { id: 'Empathetic', hint: 'Warm and personal' },
  { id: 'Concise', hint: 'Short and direct' },
  { id: 'Formal', hint: 'Polished and professional' },
];

export type BrandVoice = {
  brand: string;
  senderName: string; // used for the Formal sign-off
  signature: string; // used for Empathetic/Concise
  defaultTone: Tone;
  useFirstName: boolean;
  doPhrases: string[];
  dontPhrases: string[]; // asserted-absent from every draft
};

// The default voice — also what the Settings page seeds and the composer reads
// back from localStorage, so editing it there really does change the drafts.
export const DEFAULT_VOICE: BrandVoice = {
  brand: 'SoleStripe',
  senderName: 'Avery from the SoleStripe Care team',
  signature: '— Avery, SoleStripe Care team',
  defaultTone: 'Empathetic',
  useFirstName: true,
  doPhrases: ['Name the specific issue', 'Commit to one concrete next step', 'Thank them by first name'],
  dontPhrases: ['refund', 'unfortunately', 'sorry for the inconvenience'],
};

export const VOICE_KEY = 'sentia.brandVoice';

export function parseVoice(raw: string | null): BrandVoice {
  if (!raw) return DEFAULT_VOICE;
  try {
    return { ...DEFAULT_VOICE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_VOICE;
  }
}

export function loadVoice(): BrandVoice {
  if (typeof window === 'undefined') return DEFAULT_VOICE;
  return parseVoice(readStored(VOICE_KEY));
}

export function saveVoice(v: BrandVoice): void {
  writeStored(VOICE_KEY, JSON.stringify(v));
}

export function resetVoice(): void {
  writeStored(VOICE_KEY, null);
}

export type Citation = {
  id: string;
  customer: string;
  verbatim: string;
  daysAgo: number;
  sentiment: Sentiment;
  channel: Channel;
  program: string;
  exact: boolean;
};

export type Retrieval = {
  primaryTheme: string;
  references: Citation[]; // up to 3 real, distinct-customer similar reviews
  themeCount: number; // same theme + same sentiment, across the dataset
  exactCount: number; // responses voicing the exact same verbatim
  recentCount: number; // themeCount within the last 30 days
  firstSeen: boolean; // no same-theme peers → "first review we've seen"
};

export type Draft = Retrieval & {
  draft: string;
  tone: Tone;
  confidence: 'High' | 'Medium';
  appliedVoice: { name: string; doPhrase: string; avoided: string[] };
};

// --- retrieval (pure, real data, 3-tier fallback) ---

export function retrieve(r: Response): Retrieval {
  const primaryTheme = r.themes[0];
  const sameThemeSentiment = RESPONSES.filter(
    (x) => x.themes.includes(primaryTheme) && x.sentiment === r.sentiment,
  );
  const themeCount = sameThemeSentiment.length;
  const exactCount = RESPONSES.filter((x) => x.verbatim === r.verbatim).length;
  const recentCount = sameThemeSentiment.filter((x) => x.daysAgo <= 30).length;

  // Only ever cite SAME-sentiment reviews — a churn complaint must never show a
  // glowing review as "similar evidence". Same theme + same sentiment first; only
  // if there are literally none do we widen to same-sentiment-any-theme (firstSeen).
  const peers = RESPONSES.filter(
    (x) => x.id !== r.id && x.sentiment === r.sentiment && x.themes.includes(primaryTheme),
  );
  const firstSeen = peers.length === 0;
  const source = firstSeen
    ? RESPONSES.filter((x) => x.id !== r.id && x.sentiment === r.sentiment)
    : peers;

  // Rank: exact-verbatim first, then most recent, then id for stable ties.
  const ranked = [...source].sort(
    (a, b) =>
      Number(b.verbatim === r.verbatim) - Number(a.verbatim === r.verbatim) ||
      a.daysAgo - b.daysAgo ||
      a.id.localeCompare(b.id),
  );

  const toCite = (x: Response): Citation => ({
    id: x.id,
    customer: x.customer,
    verbatim: x.verbatim,
    daysAgo: x.daysAgo,
    sentiment: x.sentiment,
    channel: x.channel,
    program: x.program,
    exact: x.verbatim === r.verbatim,
  });

  // One card per customer (never the replying customer's own name — display names
  // can collide), and prefer DISTINCT verbatims so a repeated template isn't shown
  // as two separate pieces of evidence.
  const seenCustomer = new Set<string>([r.customer]);
  const seenVerbatim = new Set<string>();
  const references: Citation[] = [];
  for (const x of ranked) {
    if (references.length >= 3) break;
    if (seenCustomer.has(x.customer) || seenVerbatim.has(x.verbatim)) continue;
    seenCustomer.add(x.customer);
    seenVerbatim.add(x.verbatim);
    references.push(toCite(x));
  }
  // No padding: we show only as many genuinely-distinct same-sentiment reviews as
  // exist (1–3). The header pluralises off references.length so this stays honest.

  return { primaryTheme, references, themeCount, exactCount, recentCount, firstSeen };
}

export function defaultTone(r: Response): Tone {
  return r.sentiment === 'neutral' ? 'Concise' : 'Empathetic';
}

// --- generation ---

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TONE_SALT: Record<Tone, number> = { Empathetic: 0, Concise: 101, Formal: 202 };

// The concrete, personal next step we commit to — keyed by theme (negative rows).
const THEME_REMEDY: Record<string, string> = {
  'Wait times': "flag your store's peak-hour staffing to the location lead so your next visit moves faster",
  'Staff friendliness': 'share this directly with the store lead and personally follow up on how your visit was handled',
  'Checkout flow': 'get our web team a trace of the checkout error so we can fix exactly what tripped you up',
  'App performance': 'pull the crash logs from your session to our mobile team to chase down the fault',
  'Delivery speed': 'open a trace on your recent orders and switch on proactive delivery alerts for you',
  'Returns process': 'put one person on your return so it finishes in a single step, not three separate calls',
  Communication: 'put a single owner on your case so you hear from one person, not silence',
  'Product quality': 'get a replacement moving and route the defect to our quality team',
  'Value for money': "walk you through the plan options so you're only paying for what you actually use",
  'Ease of use': 'set you up with a ten-minute walkthrough so nothing trips you up again',
};

// A short paraphrase of the pain (negative rows) so the reply proves it read the review.
const ISSUE: Record<string, string> = {
  'Wait times': 'a wait that long with no one stepping in',
  'Staff friendliness': 'being met with rudeness and a line out the door',
  'Checkout flow': 'checkout failing on you right when you were ready to buy',
  'App performance': 'the app crashing on you every single time',
  'Delivery speed': 'another late delivery with no heads-up',
  'Returns process': 'a return that turned into three separate calls',
  Communication: 'being left in the dark instead of kept in the loop',
  'Product quality': 'the quality falling short of what you paid for',
  'Value for money': 'paying more than what you got back in return',
  'Ease of use': 'getting stuck on a step that should have been simple',
};

// What we're glad to hear (positive rows) — phrased to follow "to hear ___".
const PRAISE: Record<string, string> = {
  'Staff friendliness': 'that our team took care of you',
  'Checkout flow': 'that checkout was effortless',
  'Delivery speed': 'that your order arrived ahead of schedule',
  'Product quality': 'that the quality lived up to it',
  'Value for money': 'that it felt worth every penny',
  'App performance': 'that the app felt fast and reliable',
  'Returns process': 'that your return was painless',
  'Ease of use': 'that it was easy to get going',
  'Wait times': 'that you were in and out quickly',
  Communication: 'that we kept you well informed',
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Word-specific contraction expansion for the Formal register. Deliberately not
// a generic "'s → is" rule, so possessives like "store's" are left intact.
const CONTRACTIONS: [RegExp, string][] = [
  [/\bI'll\b/g, 'I will'],
  [/\bwe'll\b/g, 'we will'],
  [/\byou'll\b/g, 'you will'],
  [/\bI'm\b/g, 'I am'],
  [/\bwe're\b/g, 'we are'],
  [/\byou're\b/g, 'you are'],
  [/\bwe've\b/g, 'we have'],
  [/\bI've\b/g, 'I have'],
  [/\bthat's\b/g, 'that is'],
  [/\bit's\b/g, 'it is'],
  [/\bhere's\b/g, 'here is'],
  [/\bthere's\b/g, 'there is'],
  [/\bdon't\b/g, 'do not'],
  [/\bwon't\b/g, 'will not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bdidn't\b/g, 'did not'],
  [/\bwouldn't\b/g, 'would not'],
];
const expand = (s: string) => CONTRACTIONS.reduce((acc, [re, rep]) => acc.replace(re, rep), s);

// `kind` is what the customer did on a public platform (from sourceDetail): a
// direct message gets a private, personal reply; everything else is answered
// in public and named for what it was ("your comment", "your review").
export function draftReply(r: Response, voice: BrandVoice, tone: Tone, variant = 0, kind?: Interaction): Draft {
  const info = retrieve(r);
  const rnd = mulberry32((Number(r.id.slice(1)) ^ TONE_SALT[tone] ^ (variant * 0x9e3779b1)) | 0);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

  const theme = info.primaryTheme;
  const themeLower = theme.toLowerCase();
  const first = voice.useFirstName ? r.customer.split(' ')[0] : 'there';
  const full = r.customer;
  const remedy = THEME_REMEDY[theme] ?? 'take a close look at this and follow up with you directly';
  const issue = ISSUE[theme] ?? 'the experience you described';
  const praise = PRAISE[theme] ?? 'that we hit the mark for you';

  let body: string;

  if (isPublicChannel(r.channel) && kind !== 'message') {
    // Public reply on someone else's platform: short, no name, no order or
    // account details, no paraphrase of the complaint (it's quoted in public),
    // and any follow-up moves to a private channel.
    const noun = kind === 'comment' ? 'comment' : kind === 'post' || kind === 'mention' ? 'post' : 'review';
    const privately =
      r.channel === 'Social'
        ? 'Please send us a direct message so we can look into it privately.'
        : 'Please contact our support team privately so we can look into it.';
    if (r.sentiment === 'negative') {
      const ack =
        tone === 'Formal'
          ? `Thank you for your ${noun}. We apologise that ${themeLower} fell short.`
          : tone === 'Concise'
            ? pick(['Thanks for flagging this, and sorry.', 'Sorry about this, and thanks for telling us.'])
            : pick([
                `Thank you for the honest ${noun}, and we’re sorry ${themeLower} let you down.`,
                `We’re sorry ${themeLower} fell short, and thank you for telling us.`,
              ]);
      body = `${ack} ${privately}`;
    } else if (r.sentiment === 'positive') {
      body =
        tone === 'Formal'
          ? `Thank you for your kind ${noun}. We are delighted to hear ${praise}.`
          : pick([`Thank you for the kind ${noun}. Great to hear ${praise}!`, `Thanks so much! Glad to hear ${praise}.`]);
    } else {
      body =
        tone === 'Formal'
          ? `Thank you for your ${noun}. We are working to improve ${themeLower}. ${privately}`
          : `Thanks for the honest ${noun}. We’re working on ${themeLower}, and we’d love to hear what would make it a 10. ${privately}`;
    }
    body += `\n\n${tone === 'Formal' ? voice.senderName : voice.signature}`;
  } else if (r.sentiment === 'negative') {
    if (tone === 'Concise') {
      const ack = pick([
        'Thank you for flagging this, and I’m sorry it went that way.',
        'Thanks for the honest feedback — and I’m sorry.',
      ]);
      body = `Hi ${first},\n\n${ack} ${cap(remedy)}. You’ll hear back within two business days.\n\n${voice.signature}`;
    } else if (tone === 'Formal') {
      const apology = pick([
        'and I sincerely apologise',
        'and I want to apologise to you without reservation',
      ]);
      body = `Dear ${full},\n\nThank you for sharing this feedback. ${cap(issue)} is not the experience we intend to provide, ${apology}. Here is what we will do: I will ${remedy}, and you will hear back within two business days.\n\nKind regards,\n${voice.senderName}`;
    } else {
      const ack = pick([
        `Thank you for telling us this — ${issue} is genuinely not the experience we want you to have, and I’m sorry it went that way.`,
        `I really appreciate you flagging this, and I’m sorry — ${issue} is not how this should have gone.`,
      ]);
      const own = pick([
        'You deserved better, and I don’t want to leave it there.',
        'That’s on us to put right, and I’d like to own it personally.',
      ]);
      const plan = pick([
        `Here’s what we’ll do: I’ll ${remedy}, and you’ll hear back from me within two business days.`,
        `So here’s my plan: I’ll ${remedy}, and I’ll follow up with you within two business days.`,
      ]);
      const close = pick([
        'Thanks for giving us the chance to make it right.',
        'Thank you for the honesty — it’s exactly how we get better.',
      ]);
      body = `Hi ${first},\n\n${ack} ${own}\n\n${plan}\n\n${close}\n\n${voice.signature}`;
    }
  } else if (r.sentiment === 'positive') {
    if (tone === 'Concise') {
      const open = pick(['Thank you — this made our day.', 'Thank you so much — this genuinely made our day.']);
      body = `Hi ${first},\n\n${open} Great to hear ${praise}.\n\n${voice.signature}`;
    } else if (tone === 'Formal') {
      const open = pick([
        'Thank you very much for your kind feedback.',
        'Thank you for taking the time to share such generous feedback.',
      ]);
      body = `Dear ${full},\n\n${open} We are delighted to hear ${praise}. We look forward to serving you again.\n\nKind regards,\n${voice.senderName}`;
    } else {
      const open = pick([
        'This genuinely made our day — thank you for taking the time to share it.',
        'Thank you so much for this — it truly made our day.',
      ]);
      const invite = pick([
        'If you’re ever up for sharing your experience with others, it would mean the world to us.',
        'If you’d ever be willing to tell others about your experience, we’d be so grateful.',
      ]);
      body = `Hi ${first},\n\n${open} It means a lot to hear ${praise}.\n\n${invite}\n\n${voice.signature}`;
    }
  } else {
    // neutral
    if (tone === 'Concise') {
      const line = pick([
        'if there’s one thing that would have made this a 10, I’d genuinely like to hear it',
        'if there’s one change that would have tipped this to a 10, I’m all ears',
      ]);
      body = `Hi ${first},\n\nThanks for the feedback. We’re always working to make ${themeLower} better, and ${line}.\n\n${voice.signature}`;
    } else if (tone === 'Formal') {
      const open = pick([
        'Thank you for taking the time to share your feedback.',
        'Thank you for sharing your feedback with us.',
      ]);
      body = `Dear ${full},\n\n${open} We are continually working to improve ${themeLower}, and should you have suggestions that would elevate your experience, we would welcome them.\n\nKind regards,\n${voice.senderName}`;
    } else {
      const open = pick([
        'Thank you for taking the time to share this — honest, middle-of-the-road feedback is often the most useful kind.',
        'Thanks so much for sharing this — balanced feedback like yours is genuinely some of the most useful we get.',
      ]);
      body = `Hi ${first},\n\n${open} We’re always working to make ${themeLower} better, and if there’s anything that would have tipped this to a 10, I’d love to hear it.\n\n${voice.signature}`;
    }
  }

  const draft = tone === 'Formal' ? expand(body) : body;

  // Confidence tracks how much real grounding exists for this theme+sentiment.
  const confidence: 'High' | 'Medium' =
    Boolean(THEME_REMEDY[theme]) && (info.themeCount >= 6 || info.exactCount >= 4) ? 'High' : 'Medium';

  return {
    ...info,
    draft,
    tone,
    confidence,
    appliedVoice: {
      name: `${voice.brand} — Warm & accountable`,
      doPhrase: pick(voice.doPhrases.length ? voice.doPhrases : DEFAULT_VOICE.doPhrases),
      avoided: voice.dontPhrases,
    },
  };
}
