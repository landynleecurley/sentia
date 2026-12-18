// Where a response came from: the platform (Google, Instagram…) and what kind
// of thing it was there (a review, a comment on our post, a direct message…).
// Resolution goes source first, then channel: a specific platform when the
// vertical listens on one, otherwise a generic mark for the channel. Type-only
// imports keep this file free of the dataset so it can be unit tested on its
// own (sources.test.ts).
import type { Channel, SocialSource } from './data';

// 'App store' is a generic app marketplace (no Apple / Google branding).
export type ResponseSource = SocialSource | 'App store';

export const APP_STORE_PROGRAM = 'App store reviews';

// Platforms that are social networks rather than review sites.
export const SOCIAL_PLATFORMS: readonly SocialSource[] = ['Facebook', 'Instagram', 'TikTok', 'X'];
const isSocial = (s: SocialSource) => SOCIAL_PLATFORMS.includes(s);

/**
 * What the customer did on the platform:
 *  - review:  a rated review on a review site or app store
 *  - post:    a post on our own page (Facebook visitor post)
 *  - comment: a comment or reply under one of our posts or videos
 *  - mention: their own post or video that tags or mentions us
 *  - message: a direct message to our page or account (private)
 */
export type Interaction = 'review' | 'post' | 'comment' | 'message' | 'mention';

export type SourceDetail = {
  platform: ResponseSource | null; // null: the vertical listens on no fitting platform
  kind: Interaction;
  label: string; // short, for lists: "Instagram comment"
  detail: string; // a sentence, for the response itself: "Comment on our Instagram post"
  public: boolean; // false for direct messages
};

type SourceInput = { id: string; channel: Channel; program: string };

const seed = (id: string) => Number(id.replace(/\D/g, '')) || 0;
// Hashes of the id, so neighbouring ids don't land on neighbouring platforms;
// the salt keeps the platform and kind picks independent of each other.
const hash = (n: number, salt: number) => {
  let h = Math.imul(n ^ salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
// The vertical lists platforms most-heard-from first; earlier ones get
// proportionally more feedback (4:3:2:1 for four).
function weightedPick<T>(items: readonly T[], h: number): T {
  const total = (items.length * (items.length + 1)) / 2;
  let x = h % total;
  for (let i = 0; i < items.length; i++) {
    x -= items.length - i;
    if (x < 0) return items[i];
  }
  return items[0];
}

// What each network's listening picks up, weighted by repetition (comments are
// the most common everywhere).
const SOCIAL_KINDS: Record<string, Interaction[]> = {
  Facebook: ['comment', 'comment', 'post', 'message'],
  Instagram: ['comment', 'comment', 'mention', 'message'],
  TikTok: ['comment', 'comment', 'mention'],
  X: ['mention', 'mention', 'comment', 'message'],
};

/**
 * The platform a response was collected on, or null when the channel is ours
 * (email, SMS, in-app, web, phone) or no platform in the vertical's whitelist
 * fits the channel.
 *  - Review channel in the app store program → 'App store'
 *  - other Review → one of the vertical's review sites (Google, Trustpilot…)
 *  - Social → one of the vertical's social networks (Instagram, TikTok…)
 */
export function sourceOf(r: SourceInput, pool: readonly SocialSource[]): ResponseSource | null {
  if (r.channel === 'Review') {
    if (r.program === APP_STORE_PROGRAM) return 'App store';
    const sites = pool.filter((s) => !isSocial(s));
    return sites.length ? weightedPick(sites, hash(seed(r.id), 0x51ed27)) : null;
  }
  if (r.channel === 'Social') {
    const networks = pool.filter(isSocial);
    return networks.length ? weightedPick(networks, hash(seed(r.id), 0x51ed27)) : null;
  }
  return null;
}

const reviewDetail = (p: ResponseSource) =>
  p === 'App store'
    ? 'Review of our app in the app store'
    : p === 'Google'
      ? 'Review on our Google Business Profile'
      : p === 'Amazon'
        ? 'Review on our Amazon product listing'
        : `Review on our ${p} page`;

function describe(p: SocialSource, kind: Interaction): { label: string; detail: string } {
  const video = p === 'TikTok';
  switch (kind) {
    case 'comment':
      return { label: `${p} comment`, detail: `Comment on our ${p} ${video ? 'video' : 'post'}` };
    case 'message':
      return { label: `${p} message`, detail: `Direct message to our ${p} ${p === 'Facebook' ? 'page' : 'account'}` };
    case 'post':
      return { label: `${p} post`, detail: `Post on our ${p} page` };
    case 'mention':
      return video
        ? { label: 'TikTok video', detail: 'TikTok video tagging us' }
        : p === 'X'
          ? { label: 'X post', detail: 'Post on X mentioning us' }
          : { label: `${p} tag`, detail: `${p} post tagging us` };
    default:
      return { label: `${p} review`, detail: reviewDetail(p) };
  }
}

/**
 * Platform and interaction for a response from a public channel (Social or
 * Review), or null for our own channels.
 */
export function sourceDetail(r: SourceInput, pool: readonly SocialSource[]): SourceDetail | null {
  if (!isPublicChannel(r.channel)) return null;
  const platform = sourceOf(r, pool);
  if (r.channel === 'Review') {
    return platform
      ? { platform, kind: 'review', label: `${platform} review`, detail: reviewDetail(platform), public: true }
      : { platform, kind: 'review', label: 'Review', detail: 'Online review', public: true };
  }
  if (!platform) return { platform, kind: 'post', label: 'Social post', detail: 'Social media post', public: true };
  const kinds = SOCIAL_KINDS[platform] ?? ['post'];
  const kind = kinds[hash(seed(r.id), 0x2f6b1d) % kinds.length];
  return { platform, kind, ...describe(platform as SocialSource, kind), public: kind !== 'message' };
}

/** Where a response came from, in a few words: "Email", "Google review", "Instagram message". */
export function sourceLabel(r: SourceInput, pool: readonly SocialSource[]): string {
  return sourceDetail(r, pool)?.label ?? r.channel;
}

// Replies to these channels go out on someone else's platform, so Sentia can't
// send them: the analyst copies the text, posts it there, and marks it.
export const isPublicChannel = (c: Channel) => c === 'Social' || c === 'Review';

// Where to answer it. No response in the demo carries a link to the original
// post, so this is the platform's business console (or inbox, for a direct
// message). App store reviews alternate between the two big stores' consoles.
const CONSOLES: Record<SocialSource, { name: string; url: string }> = {
  Google: { name: 'Google Business Profile', url: 'https://business.google.com/' },
  Trustpilot: { name: 'Trustpilot Business', url: 'https://business.trustpilot.com/' },
  Amazon: { name: 'Amazon Seller Central', url: 'https://sellercentral.amazon.com/' },
  Facebook: { name: 'Meta Business Suite', url: 'https://business.facebook.com/' },
  Instagram: { name: 'Meta Business Suite', url: 'https://business.facebook.com/' },
  TikTok: { name: 'TikTok Studio', url: 'https://www.tiktok.com/tiktokstudio' },
  X: { name: 'X', url: 'https://x.com/' },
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
