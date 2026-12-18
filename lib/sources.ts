// Where a review came from: the review site or app store it was left on.
// Public feedback in the demo is reviews only (no social posts, comments or
// direct messages). Type-only imports keep this file free of the dataset so it
// can be unit tested on its own (sources.test.ts).
import type { Channel, ReviewSite } from './data';

// 'App store' is a generic app marketplace (no Apple / Google branding).
export type ResponseSource = ReviewSite | 'App store';

export const APP_STORE_PROGRAM = 'App store reviews';

export type SourceDetail = {
  platform: ResponseSource | null; // null: the vertical lists no review site
  label: string; // short, for lists: "Google review"
  detail: string; // a sentence, for the review itself: "Review on our Google Business Profile"
};

type SourceInput = { id: string; channel: Channel; program: string };

const seed = (id: string) => Number(id.replace(/\D/g, '')) || 0;
// A hash of the id, so neighbouring ids don't land on neighbouring sites.
const hash = (n: number) => {
  let h = Math.imul(n ^ 0x51ed27, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
// The vertical lists review sites most-heard-from first; earlier ones get
// proportionally more reviews (5:4:3:2:1 for five).
function weightedPick<T>(items: readonly T[], h: number): T {
  const total = (items.length * (items.length + 1)) / 2;
  let x = h % total;
  for (let i = 0; i < items.length; i++) {
    x -= items.length - i;
    if (x < 0) return items[i];
  }
  return items[0];
}

/**
 * The site a review was left on, or null when the channel is ours (email,
 * SMS, in-app, web, phone) or the vertical lists no review site.
 *  - a review in the app store program → 'App store'
 *  - any other review → one of the vertical's review sites (Google, Yelp…)
 */
export function sourceOf(r: SourceInput, pool: readonly ReviewSite[]): ResponseSource | null {
  if (r.channel !== 'Review') return null;
  if (r.program === APP_STORE_PROGRAM) return 'App store';
  return pool.length ? weightedPick(pool, hash(seed(r.id))) : null;
}

const reviewDetail = (p: ResponseSource) =>
  p === 'App store'
    ? 'Review of our app in the app store'
    : p === 'Google'
      ? 'Review on our Google Business Profile'
      : p === 'Amazon'
        ? 'Review on our Amazon product listing'
        : `Review on our ${p} page`;

/** The review site and its wording for a review, or null for our own channels. */
export function sourceDetail(r: SourceInput, pool: readonly ReviewSite[]): SourceDetail | null {
  if (!isPublicChannel(r.channel)) return null;
  const platform = sourceOf(r, pool);
  return platform
    ? { platform, label: `${platform} review`, detail: reviewDetail(platform) }
    : { platform, label: 'Review', detail: 'Online review' };
}

/** Where a response came from, in a few words: "Email", "SMS", "Google review". */
export function sourceLabel(r: SourceInput, pool: readonly ReviewSite[]): string {
  return sourceDetail(r, pool)?.label ?? r.channel;
}

// Replies to reviews are posted on the review site, so Sentia can't send them:
// the analyst copies the text, posts it there, and marks it.
export const isPublicChannel = (c: Channel) => c === 'Review';

// Where to answer it. No review in the demo carries a link to the original,
// so this is the site's business console. App store reviews alternate between
// the two big stores' consoles.
const CONSOLES: Record<ReviewSite, { name: string; url: string }> = {
  Google: { name: 'Google Business Profile', url: 'https://business.google.com/' },
  Trustpilot: { name: 'Trustpilot Business', url: 'https://business.trustpilot.com/' },
  Amazon: { name: 'Amazon Seller Central', url: 'https://sellercentral.amazon.com/' },
  Facebook: { name: 'Meta Business Suite', url: 'https://business.facebook.com/' },
  Yelp: { name: 'Yelp for Business', url: 'https://biz.yelp.com/' },
  Tripadvisor: { name: 'Tripadvisor Management Center', url: 'https://www.tripadvisor.com/Owners' },
  'Booking.com': { name: 'Booking.com Extranet', url: 'https://admin.booking.com/' },
  Expedia: { name: 'Expedia Partner Central', url: 'https://www.expediapartnercentral.com/' },
  Airbnb: { name: 'Airbnb hosting', url: 'https://www.airbnb.com/hosting' },
  OpenTable: { name: 'OpenTable for restaurants', url: 'https://restaurant.opentable.com/' },
  DoorDash: { name: 'DoorDash Merchant Portal', url: 'https://merchant-portal.doordash.com/' },
};
const APP_CONSOLES = [
  { name: 'App Store Connect', url: 'https://appstoreconnect.apple.com/' },
  { name: 'Google Play Console', url: 'https://play.google.com/console/' },
];

export function replyDestination(s: ResponseSource | null, id: string): { name: string; url: string } | null {
  if (!s) return null;
  if (s === 'App store') return APP_CONSOLES[seed(id) % APP_CONSOLES.length];
  return CONSOLES[s] ?? null;
}
