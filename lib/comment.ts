// Reading one comment closely: which parts of it are praise and which are
// complaints, and what it should flag for the team. Type-only imports keep this
// file free of the dataset so it can be unit tested on its own (comment.test.ts).
import type { MetricType, Sentiment } from './data';

export type CommentPart = { text: string; sentiment: Sentiment | null };

type CommentInput = { verbatim: string; sentiment: Sentiment; metric: MetricType; score: number; themes: string[] };

// Words that tip a clause one way in a mixed (neutral) comment.
const NEGATIVE =
  /\b(slow|clunky|busy|clearer|pricey|not fast|twice|three times|hard to|longer than|hit and miss|vague|runs a little small|beaten up|paid return shipping|split into|different days|could be shorter|wouldn’t|wouldn't|until i refreshed|ten minutes|full five days)\b/i;
const POSITIVE = /\b(good|nice product|worked|works|easier|no complaints|solved|got what i needed|got there|processed|shop again|nice)\b/i;
const MILD = /\b(fine|okay|decent|average|enough|nothing special|not terrible|about what i expected)\b/i;

// Words that make a clause an opinion or a verdict on the experience, either
// way. In a positive or negative comment, a clause with none of them is a plain
// fact ("Tracking said delivered.") and carries no sentiment of its own.
const OPINION = new RegExp(
  [
    // praise
    'great', 'fantastic', 'impress(?:ed|ive)', 'love', 'best', 'easiest', 'easy', 'quick', 'fast', 'friendly', 'helpful',
    'honest(?:ly)?', 'painless', 'intuitive', 'spot on', 'snappier', 'flawless', 'lifesaver', 'no-brainer', 'high-end',
    'premium', 'exceeded', 'clean', 'classy', 'patient', 'smooth(?:er)?', 'no notes', 'no hassle', 'no fuss', 'without any fuss',
    'nice', 'accurate', 'beats', 'genuinely', 'definitely be back', 'big difference', 'remembered', 'early', 'straight away',
    'in and out', 'seconds', 'ten-second', 'first time, every time', 'exactly', 'still look new', 'nothing was damaged',
    'no questions asked', 'why doesn’t everyone', 'surprise', 'free shipping', 'went out of their way', 'two taps',
    'same day', 'two days after', 'under a minute', 'five minutes', 'two minutes', 'before i even', 'covered half',
    'fixed', 'followed up', 'make sure', 'actually arrived', 'clear', 'timely', 'worked',
    // complaints
    'rude', 'nightmare', 'never', 'won[’\']t be back', 'overpriced', 'damaged', 'peeling', 'split the first', 'forever',
    'crash(?:es)?', 'froze', 'erroring', 'gave up', 'broke', 'spinner of death', 'bought elsewhere', 'none of them worked',
    'went wrong', 'emptied itself', 'went through twice', 'confusing', 'couldn[’\']t', 'wasn[’\']t', 'it wasn[’\']t',
    'late', 'zero communication', 'no updates', 'a week later', 'kept moving', 'in the rain', 'missed my event',
    'no one', 'nobody', 'didn[’\']t', 'wouldn[’\']t', 'without fixing', 'in circles', 'rolled their eyes', 'out the door',
    'only one register', 'still hasn[’\']t', 'two weeks', 'dropped', 'had to pay', 'had to call', 'supposed to be free',
    'charged', 'wrong color', 'chased', '40 minutes', '25 minutes', 'three separate calls', 'huge line', 'call dropped',
  ]
    .map((w) => w.replace(/\s+/g, '\\s+'))
    .join('|'),
  'i',
);

function tone(clause: string): Sentiment | null {
  if (NEGATIVE.test(clause)) return 'negative';
  if (MILD.test(clause)) return 'neutral';
  if (POSITIVE.test(clause)) return 'positive';
  return null;
}

/**
 * The comment cut into sentences and clauses, each with the sentiment it
 * carries; the parts join back into the exact comment. Not every part has one:
 * a plain fact ("Tracking said delivered.") is left unmarked (null).
 *  - In a positive or negative comment, a sentence that gives an opinion or a
 *    verdict carries the comment's sentiment.
 *  - A neutral comment is usually mixed ("Good product, a little pricey"), so
 *    each part is read for its own leaning.
 * Neighbouring parts with the same sentiment are joined.
 */
export function commentParts(c: Pick<CommentInput, 'verbatim' | 'sentiment'>): CommentPart[] {
  const text = c.verbatim;
  if (!text) return [];
  // A positive or negative comment is read a sentence at a time. A neutral one
  // is also cut after a comma or a dash, and before "but" / "though".
  const pieces =
    c.sentiment === 'neutral' ? text.split(/(?<=[.!?,;—])\s+|\s+(?=(?:but|though)\s)/) : text.split(/(?<=[.!?])\s+/);
  const read = (p: string): Sentiment | null =>
    c.sentiment === 'neutral' ? tone(p) : OPINION.test(p) ? c.sentiment : null;
  const parts: CommentPart[] = [];
  pieces.forEach((p, i) => {
    const piece = i < pieces.length - 1 ? `${p} ` : p;
    const s = read(p);
    const last = parts[parts.length - 1];
    // A sentence end starts a new part even when the tone carries on, so each
    // sentence keeps its own chip.
    const newSentence = last ? /[.!?]\s*$/.test(last.text) : true;
    if (last && last.sentiment === s && (!newSentence || s === null)) last.text += piece;
    else parts.push({ text: piece, sentiment: s });
  });
  return parts;
}

export type CommentFlag = 'attention' | 'churn' | 'recognition';

export const FLAG_LABEL: Record<CommentFlag, string> = {
  attention: 'Attention needed',
  churn: 'Risk: Churn',
  recognition: 'Recognition',
};

const CHURN = /\b(won['’]t be back|bought elsewhere|gave up|cancel|never)\b/i;
const STAFF = /\b(staff|associate|support|person|team|people)\b/i;

/** The worst score a metric allows, or close to it: a detractor at 0–4, a 1-star CSAT, effort 6–7. */
const lowest = (metric: MetricType, score: number) =>
  metric === 'NPS' ? score <= 4 : metric === 'CSAT' ? score <= 1 : score >= 6;

/**
 * What a comment flags for the team:
 *  - attention: any part of it is a complaint
 *  - churn: a negative comment at the bottom of the scale, or one that says
 *    they're leaving ("won't be back", "bought elsewhere")
 *  - recognition: praise for a person or the staff
 */
export function commentFlags(c: CommentInput): CommentFlag[] {
  const flags: CommentFlag[] = [];
  if (commentParts(c).some((p) => p.sentiment === 'negative')) flags.push('attention');
  if (c.sentiment === 'negative' && (lowest(c.metric, c.score) || CHURN.test(c.verbatim))) flags.push('churn');
  if (c.sentiment === 'positive' && (c.themes.includes('Staff friendliness') || STAFF.test(c.verbatim))) flags.push('recognition');
  return flags;
}

// The words that tie a comment to each of its topics. A comment is only ever
// marked for the topics it was tagged with.
const TOPIC_WORDS: Record<string, RegExp> = {
  'Wait times': /\b(wait(?:ed|ing)?|busy|line|hold(?: music)?|minutes|register|straight away|ready before)\b/gi,
  'Staff friendliness': /\b(staff|associate|rude|helpful|people|patient|honest advice|rolled their eyes|someone to help|person)\b/gi,
  'Checkout flow': /\b(checkout|check out|pay(?:ment)?|card|PayPal|Apple Pay|promo code|cart)\b/gi,
  'Value for money': /\b(price[d]?|pricey|overpriced|sale|free shipping|loyalty points|paid|charged|for the price|price matched)\b/gi,
  'Product quality': /\b(quality|seams|sole|stitching|damaged|peeling|look new|packaging|size guide|sizing|product)\b/gi,
  'Delivery speed': /\b(deliver(?:y|ed)|shipped|courier|arrived|express|tracking|depot|same-day|five days|late)\b/gi,
  'App performance': /\b(app|snappier|crash(?:es)?|froze|load|spinner|log in)\b/gi,
  'Returns process': /\b(returns?|refund|exchange|label|warranty|send it back|swap)\b/gi,
  Communication: /\b(emails?|told|replied|chat|calls?|follow(?:ed)? up|explained|updates|communication|notification|ticket)\b/gi,
  'Ease of use': /\b(easy|easier|filters|search|smooth|two taps|figure out|hard to find|remembered)\b/gi,
};

export type TopicPiece = { text: string; topic: string | null };

/** A stretch of text cut so the words behind each of the comment's topics stand apart. */
export function topicPieces(text: string, topics: string[]): TopicPiece[] {
  const hits: { start: number; end: number; topic: string }[] = [];
  for (const topic of topics) {
    const re = TOPIC_WORDS[topic];
    if (!re) continue;
    for (const m of text.matchAll(re)) hits.push({ start: m.index!, end: m.index! + m[0].length, topic });
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const out: TopicPiece[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.start < at) continue; // overlaps an earlier hit
    if (h.start > at) out.push({ text: text.slice(at, h.start), topic: null });
    out.push({ text: text.slice(h.start, h.end), topic: h.topic });
    at = h.end;
  }
  if (at < text.length) out.push({ text: text.slice(at), topic: null });
  return out;
}
