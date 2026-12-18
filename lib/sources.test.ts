import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceOf, sourceDetail, sourceLabel, isPublicChannel, replyDestination, SOCIAL_PLATFORMS } from './sources.ts';
import type { SocialSource } from './data.ts';

const RETAIL: SocialSource[] = ['Google', 'Trustpilot', 'Amazon', 'Yelp', 'Instagram', 'Facebook', 'TikTok', 'X'];
const HOTEL_LISTENING: SocialSource[] = ['Expedia', 'Booking.com', 'Tripadvisor', 'Google', 'Airbnb', 'Instagram', 'Facebook', 'TikTok'];
const HOTEL: SocialSource[] = ['Expedia', 'Booking.com', 'Tripadvisor', 'Google', 'Airbnb'];

test('app store reviews resolve to the generic app store, never a brand', () => {
  for (let i = 0; i < 50; i++) {
    assert.equal(sourceOf({ id: `R${i}`, channel: 'Review', program: 'App store reviews' }, RETAIL), 'App store');
  }
});

test('social posts only resolve to social networks', () => {
  for (let i = 0; i < 50; i++) {
    const s = sourceOf({ id: `R${i}`, channel: 'Social', program: 'Review sites & social' }, RETAIL);
    assert.ok(s && SOCIAL_PLATFORMS.includes(s as SocialSource), `R${i} → ${s}`);
  }
});

test('reviews outside the app store program use a review site, not a social network or app store', () => {
  for (let i = 0; i < 50; i++) {
    const s = sourceOf({ id: `R${i}`, channel: 'Review', program: 'Review sites & social' }, RETAIL);
    assert.ok(s && s !== 'App store' && !SOCIAL_PLATFORMS.includes(s as SocialSource), `R${i} → ${s}`);
  }
});

test('hotel reviews resolve to hotel review sites', () => {
  for (let i = 0; i < 50; i++) {
    const s = sourceOf({ id: `R${i}`, channel: 'Review', program: 'Review sites & social' }, HOTEL);
    assert.ok(s && (HOTEL as string[]).includes(s), `R${i} → ${s}`);
  }
});

test('no fitting platform falls back to null (generic channel icon)', () => {
  assert.equal(sourceOf({ id: 'R1', channel: 'Social', program: 'Review sites & social' }, HOTEL), null);
  assert.equal(sourceOf({ id: 'R1', channel: 'Review', program: 'Other' }, []), null);
});

test('our own channels have no platform', () => {
  for (const channel of ['Email', 'SMS', 'In-app', 'Web', 'Phone'] as const) {
    assert.equal(sourceOf({ id: 'R1', channel, program: 'Review sites & social' }, RETAIL), null);
    assert.equal(isPublicChannel(channel), false);
  }
  assert.equal(isPublicChannel('Social'), true);
  assert.equal(isPublicChannel('Review'), true);
});

test('reply destinations', () => {
  assert.equal(replyDestination('Facebook', 'R1')?.name, 'Meta Business Suite');
  assert.equal(replyDestination('TikTok', 'R1')?.name, 'TikTok Studio');
  assert.match(replyDestination('App store', 'R1')!.name, /App Store Connect|Google Play Console/);
  assert.equal(replyDestination(null, 'R1'), null);
});

const ids = Array.from({ length: 400 }, (_, i) => `r${1000 + i}`);

test('reviews say which site and that they are reviews', () => {
  for (const id of ids) {
    const d = sourceDetail({ id, channel: 'Review', program: 'Review sites & social' }, RETAIL)!;
    assert.equal(d.kind, 'review');
    assert.equal(d.label, `${d.platform} review`);
    assert.ok(d.public);
  }
  const google = ids
    .map((id) => sourceDetail({ id, channel: 'Review', program: 'Review sites & social' }, RETAIL)!)
    .find((d) => d.platform === 'Google')!;
  assert.equal(google.detail, 'Review on our Google Business Profile');
  const app = sourceDetail({ id: 'r1', channel: 'Review', program: 'App store reviews' }, RETAIL)!;
  assert.equal(app.label, 'App store review');
});

test('social feedback names the network and what it was', () => {
  const seen = new Map<string, Set<string>>();
  for (const id of ids) {
    const d = sourceDetail({ id, channel: 'Social', program: 'Review sites & social' }, RETAIL)!;
    assert.ok(d.platform && SOCIAL_PLATFORMS.includes(d.platform as SocialSource), `${id} → ${d.platform}`);
    assert.notEqual(d.kind, 'review');
    assert.ok(d.label.startsWith(d.platform === 'TikTok' && d.kind === 'mention' ? 'TikTok' : d.platform!), d.label);
    assert.equal(d.public, d.kind !== 'message');
    if (!seen.has(d.platform!)) seen.set(d.platform!, new Set());
    seen.get(d.platform!)!.add(d.kind);
  }
  // Every network turns up, each with more than one kind of interaction.
  assert.deepEqual([...seen.keys()].sort(), ['Facebook', 'Instagram', 'TikTok', 'X']);
  for (const [p, kinds] of seen) assert.ok(kinds.size > 1, `${p}: ${[...kinds]}`);
  assert.ok(!seen.get('TikTok')!.has('message'), 'TikTok has no business inbox here');
});

test('direct messages read as messages to our account', () => {
  const dm = ids
    .map((id) => sourceDetail({ id, channel: 'Social', program: 'Review sites & social' }, RETAIL)!)
    .find((d) => d.kind === 'message' && d.platform === 'Instagram')!;
  assert.equal(dm.label, 'Instagram message');
  assert.equal(dm.detail, 'Direct message to our Instagram account');
});

test('hotels and restaurants hear from social networks too', () => {
  const d = sourceDetail({ id: 'r7', channel: 'Social', program: 'Review sites & social' }, HOTEL_LISTENING)!;
  assert.ok(d.platform && ['Instagram', 'Facebook', 'TikTok'].includes(d.platform));
});

test('labels fall back to the channel for our own channels', () => {
  assert.equal(sourceDetail({ id: 'r1', channel: 'Email', program: 'Support CSAT' }, RETAIL), null);
  assert.equal(sourceLabel({ id: 'r1', channel: 'Email', program: 'Support CSAT' }, RETAIL), 'Email');
  assert.equal(sourceLabel({ id: 'r1', channel: 'Social', program: 'Review sites & social' }, []), 'Social post');
  assert.equal(sourceLabel({ id: 'r1', channel: 'Review', program: 'Review sites & social' }, []), 'Review');
});
