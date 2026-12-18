// Where a response came from, for its icon and for replying. Resolution goes
// source first, then channel: a specific platform when we know it, otherwise
// a generic mark for the channel. Type-only imports keep this file free of the
// dataset so it can be unit tested on its own (sources.test.ts).
import type { Channel, SocialSource } from './data';

// 'App store' is a generic app marketplace (no Apple / Google branding).
export type ResponseSource = SocialSource | 'App store';

export const APP_STORE_PROGRAM = 'App store reviews';

// Platforms that are social networks rather than review sites.
export const SOCIAL_PLATFORMS: readonly SocialSource[] = ['Facebook', 'Instagram'];
const isSocial = (s: SocialSource) => SOCIAL_PLATFORMS.includes(s);

type SourceInput = { id: string; channel: Channel; program: string };

const seed = (id: string) => Number(id.replace(/\D/g, '')) || 0;

/**
 * The platform a response was collected on, or null when the channel is ours
 * (email, SMS, in-app, web, phone) or no platform in the vertical's whitelist
 * fits the channel.
 *  - Review channel in the app store program → 'App store'
 *  - other Review → one of the vertical's review sites (Google, Trustpilot…)
 *  - Social → one of the vertical's social networks (Facebook, Instagram)
 */
export function sourceOf(r: SourceInput, pool: readonly SocialSource[]): ResponseSource | null {
  if (r.channel === 'Review') {
    if (r.program === APP_STORE_PROGRAM) return 'App store';
    const sites = pool.filter((s) => !isSocial(s));
    return sites.length ? sites[seed(r.id) % sites.length] : null;
  }
  if (r.channel === 'Social') {
    const networks = pool.filter(isSocial);
    return networks.length ? networks[seed(r.id) % networks.length] : null;
  }
  return null;
}

// Replies to these channels are posted on someone else's platform, so Sentia
// can't send them: the analyst copies the text, posts it there, and marks it.
export const isPublicChannel = (c: Channel) => c === 'Social' || c === 'Review';

export const sourceNoun = (s: ResponseSource | null, channel: Channel) =>
  s && SOCIAL_PLATFORMS.includes(s as SocialSource) ? `${s} post` : s ? `${s} review` : channel === 'Social' ? 'Social post' : 'Review';

// Where to answer it. No response in the demo carries a link to the original
// post, so this is the platform's business console. App store reviews alternate
// between the two big stores' consoles.
const CONSOLES: Record<SocialSource, { name: string; url: string }> = {
  Google: { name: 'Google Business Profile', url: 'https://business.google.com/' },
  Trustpilot: { name: 'Trustpilot Business', url: 'https://business.trustpilot.com/' },
  Amazon: { name: 'Amazon Seller Central', url: 'https://sellercentral.amazon.com/' },
  Facebook: { name: 'Meta Business Suite', url: 'https://business.facebook.com/' },
  Instagram: { name: 'Meta Business Suite', url: 'https://business.facebook.com/' },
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
