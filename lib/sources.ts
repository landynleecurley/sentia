// Where a review came from: the review site or app store it was left on.
// Public feedback in the demo is reviews only (no social posts, comments or
// direct messages). Type-only imports keep this file free of the dataset so it
// can be unit tested on its own (sources.test.ts).
import type { Channel, ReviewSite } from './data';

// 'App store' covers both app marketplaces; appPlatform says which one.
export type ResponseSource = ReviewSite | 'App store';
export type AppPlatform = 'App Store' | 'Google Play';

export const APP_STORE_PROGRAM = 'App store reviews';

export type SourceDetail = {
  platform: ResponseSource | null; // null: the vertical lists no review site
  mark: ResponseSource | AppPlatform | null; // the logo: the app store itself for app reviews
  label: string; // short, for lists: "Google review"
  detail: string; // a sentence, for the review itself: "Review on our Google Business Profile"
};

type SourceInput = { id: string; channel: Channel; program: string; segment?: string };

// What a response's review site is picked from: the vertical's sites, most-heard-
// from first, and the segment that is an online-only store (retail's website),
// whose reviews can't be on a site that reviews one physical location. A bare
// list means no online store.
export type ReviewConfig = { reviewSources: readonly ReviewSite[]; onlineSegment?: string | null };
type Reviews = readonly ReviewSite[] | ReviewConfig;
const configOf = (x: Reviews): ReviewConfig => ('reviewSources' in x ? x : { reviewSources: x as readonly ReviewSite[] });

// Sites whose reviews are about the brand or a product, not one location.
const BRAND_WIDE: readonly ReviewSite[] = ['Trustpilot', 'Amazon', 'Facebook'];

const seed = (id: string) => Number(id.replace(/\D/g, '')) || 0;

/** Which store an app review was left on: Apple's App Store or Google Play. */
export const appPlatform = (id: string): AppPlatform => (seed(id) % 2 === 0 ? 'App Store' : 'Google Play');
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
export function sourceOf(r: SourceInput, reviews: Reviews): ResponseSource | null {
  if (r.channel !== 'Review') return null;
  if (r.program === APP_STORE_PROGRAM) return 'App store';
  const { reviewSources: all, onlineSegment } = configOf(reviews);
  // A review of the online store can't be on a site that reviews a location
  // (Google, Yelp…), and an Amazon review isn't about a physical store.
  const online = r.segment === onlineSegment;
  const fits = onlineSegment ? all.filter((s) => (online ? BRAND_WIDE.includes(s) : s !== 'Amazon')) : all;
  const pool = fits.length ? fits : all;
  return pool.length ? weightedPick(pool, hash(seed(r.id))) : null;
}

const reviewDetail = (p: ResponseSource | AppPlatform) =>
  p === 'App Store' || p === 'Google Play'
    ? `Review of our app on ${p === 'App Store' ? 'the App Store' : 'Google Play'}`
    : p === 'Google'
      ? 'Review on our Google Business Profile'
      : p === 'Amazon'
        ? 'Review on our Amazon product listing'
        : `Review on our ${p} page`;

/** The review site and its wording for a review, or null for our own channels. */
export function sourceDetail(r: SourceInput, pool: Reviews): SourceDetail | null {
  if (!isPublicChannel(r.channel)) return null;
  const platform = sourceOf(r, pool);
  const mark = platform === 'App store' ? appPlatform(r.id) : platform;
  return mark
    ? { platform, mark, label: `${mark} review`, detail: reviewDetail(mark) }
    : { platform, mark, label: 'Review', detail: 'Online review' };
}

/** Where a response came from, in a few words: "Email", "SMS", "Google review". */
export function sourceLabel(r: SourceInput, pool: Reviews): string {
  return sourceDetail(r, pool)?.label ?? r.channel;
}

// Replies to reviews are posted on the review site, so Sentia can't send them:
// the analyst copies the text, posts it there, and marks it.
export const isPublicChannel = (c: Channel) => c === 'Review';

// Where to answer it. No review in the demo carries a link to the original,
// so this is the site's business console. An app review is answered in its
// store's console.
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
const APP_CONSOLES: Record<AppPlatform, { name: string; url: string }> = {
  'App Store': { name: 'App Store Connect', url: 'https://appstoreconnect.apple.com/' },
  'Google Play': { name: 'Google Play Console', url: 'https://play.google.com/console/' },
};

export function replyDestination(s: ResponseSource | null, id: string): { name: string; url: string } | null {
  if (!s) return null;
  if (s === 'App store') return APP_CONSOLES[appPlatform(id)];
  return CONSOLES[s] ?? null;
}

// --- What each review site actually tells the business -----------------------
// A review is much thinner than a survey response: a display name, a rating, a
// date and whatever the site asks reviewers on top. Only some sites tie it to an
// order or stay (an invited Trustpilot review, a Booking.com stay, an OpenTable
// reservation…); only then can it be matched to our own customer record.

export type ReviewContext = {
  vertical: string; // 'clothing-retail' | 'hotel' | 'restaurant'
  customer: string; // full name in our records
  score: number; // the 1–5 rating
  experienced: string; // MM/DD/YYYY of the order, stay or visit
  nights: number; // length of a stay
  country: string;
  orderNoun: string; // Order / Stay / Visit
  item: string; // what was bought or booked (the room, for a stay)
};

export type ReviewFacts = {
  site: ResponseSource;
  reviewer: string; // the name the site shows
  rating: string; // as the site shows it: "4/5", "8/10", "Recommends"
  badge: string | null; // the site's own label: "Verified", "Unprompted review"…
  location: boolean; // the review is about one of our locations
  item: boolean; // the product is known (an Amazon verified purchase)
  matched: string | null; // how it ties to our customer record, when it does
  bookedVia: ResponseSource | null; // the site the order or stay itself came through
  fulfillment: string | null; // how it was served, when the site fixes that (DoorDash: delivery)
  unmatched: string | null; // why it doesn't, when it doesn't
  extras: [string, string][]; // the site's own questions and details
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthYear = (mdy: string) => {
  const [m, , y] = mdy.split('/');
  return `${MONTHS[Number(m) - 1]} ${y}`;
};
const firstName = (n: string) => n.split(' ')[0];
const firstInitial = (n: string) => {
  const [f, l] = n.split(' ');
  return l ? `${f} ${l[0]}.` : f;
};
// A 1–5 sub-rating near the overall one, different per question.
const near = (score: number, h: number, k: number) => Math.min(5, Math.max(1, score + (((h >>> (k * 3)) % 3) - 1)));
const pick = <T,>(items: readonly T[], h: number, k = 0) => items[(h >>> (k * 4)) % items.length];

export function reviewFacts(r: SourceInput, reviews: Reviews, c: ReviewContext): ReviewFacts | null {
  const site = sourceOf(r, reviews);
  if (!site) return null;
  const h = hash(seed(r.id) + 7919);
  const hotel = c.vertical === 'hotel';
  const restaurant = c.vertical === 'restaurant';
  const order = c.orderNoun.toLowerCase();
  const stars = `${c.score}/5`;
  const when = monthYear(c.experienced);
  const stay: [string, string] = ['Stay', `${c.nights} ${c.nights === 1 ? 'night' : 'nights'} · ${when}`];
  const subs = (names: string[]): [string, string][] => names.map((n, k) => [`${n} rating`, `${near(c.score, h, k)}/5`]);
  const base = { site, rating: stars, badge: null, location: true, item: false, matched: null, bookedVia: null, fulfillment: null, unmatched: null, extras: [] };
  const noShare = (who: string) => `${who} doesn't share who left a review or what they bought.`;

  switch (site) {
    case 'Google':
      return {
        ...base,
        reviewer: c.customer,
        unmatched: noShare('Google'),
        extras: [
          ...(h % 3 === 0 ? [['Reviewer', `Local Guide · Level ${3 + (h % 6)}`] as [string, string]] : []),
          ...(hotel ? subs(['Rooms', 'Service', 'Location']) : []),
          ...(restaurant
            ? [...subs(['Food', 'Service', 'Atmosphere']), ['Service type', pick(['Dine in', 'Takeout', 'Delivery'], h)] as [string, string]]
            : []),
        ],
      };
    case 'Yelp':
      return { ...base, reviewer: firstInitial(c.customer), unmatched: noShare('Yelp') };
    case 'Tripadvisor':
      return {
        ...base,
        reviewer: firstInitial(c.customer),
        unmatched: noShare('Tripadvisor'),
        extras: [
          [hotel ? 'Date of stay' : 'Date of visit', when],
          ['Trip type', pick(['Business', 'Couples', 'Family', 'Friends', 'Solo'], h)],
          ...(hotel ? subs(['Rooms', 'Service', 'Location']) : restaurant ? subs(['Food', 'Service', 'Value']) : []),
        ],
      };
    case 'Facebook':
      return {
        ...base,
        reviewer: c.customer,
        rating: c.score >= 4 ? 'Recommends' : "Doesn't recommend",
        location: false,
        unmatched: noShare('Facebook'),
      };
    case 'Trustpilot': {
      const invited = h % 5 < 3;
      return {
        ...base,
        reviewer: c.customer,
        badge: invited ? 'Verified' : 'Unprompted review',
        location: invited,
        matched: invited ? `Invited by email after the ${order}` : null,
        unmatched: invited ? null : `Left unprompted on Trustpilot, so it isn't tied to an ${order}.`,
        extras: [
          ['Date of experience', c.experienced],
          ['Reviewer country', c.country],
        ],
      };
    }
    case 'Amazon': {
      const verified = h % 5 < 4;
      return {
        ...base,
        reviewer: c.customer,
        badge: verified ? 'Verified Purchase' : null,
        location: false,
        item: verified,
        unmatched: "Amazon doesn't share which order a review came from.",
      };
    }
    case 'Booking.com':
    case 'Expedia':
      // Both score out of 10, and only guests who stayed can review.
      return {
        ...base,
        reviewer: firstName(c.customer),
        rating: `${c.score * 2}/10`,
        badge: site === 'Booking.com' ? 'Verified review' : 'Verified traveler',
        matched: `Booked through ${site}`,
        bookedVia: site,
        extras: [
          stay,
          ['Room type', c.item],
          ['Trip type', pick(['Leisure', 'Business'], h, 1)],
          ['Traveler type', pick(['Couple', 'Family', 'Solo traveler', 'Group of friends'], h, 2)],
          ...(site === 'Booking.com' ? [['Reviewer country', c.country] as [string, string]] : []),
        ],
      };
    case 'Airbnb':
      return {
        ...base,
        reviewer: firstName(c.customer),
        matched: 'Booked through Airbnb',
        bookedVia: site,
        extras: [stay, ...subs(['Cleanliness', 'Check-in', 'Communication', 'Value'])],
      };
    case 'OpenTable':
      return {
        ...base,
        reviewer: firstInitial(c.customer),
        badge: 'Verified diner',
        matched: 'Reservation through OpenTable',
        bookedVia: site,
        fulfillment: 'Dine-in',
        extras: [['Dined on', c.experienced], ...subs(['Food', 'Service', 'Ambience', 'Value'])],
      };
    case 'DoorDash':
      return {
        ...base,
        reviewer: firstInitial(c.customer),
        matched: 'DoorDash order',
        bookedVia: site,
        fulfillment: 'Delivery',
        extras: [['Ordered on', c.experienced]],
      };
    case 'App store':
      return {
        ...base,
        reviewer: `${c.customer.split(' ')[0].toLowerCase()}${10 + (h % 90)}`,
        location: false,
        unmatched: "App stores don't share who left a review.",
        extras: [
          ['Platform', appPlatform(r.id)],
          ['App version', `4.${8 + (h % 5)}.${h % 4}`],
        ],
      };
  }
}
