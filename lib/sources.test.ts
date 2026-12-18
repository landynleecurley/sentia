import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceOf, isPublicChannel, replyDestination, sourceNoun } from './sources.ts';
import type { SocialSource } from './data.ts';

const RETAIL: SocialSource[] = ['Google', 'Trustpilot', 'Amazon', 'Facebook', 'Instagram', 'Yelp'];
const HOTEL: SocialSource[] = ['Expedia', 'Booking.com', 'Tripadvisor', 'Google', 'Airbnb'];

test('app store reviews resolve to the generic app store, never a brand', () => {
  for (let i = 0; i < 50; i++) {
    assert.equal(sourceOf({ id: `R${i}`, channel: 'Review', program: 'App store reviews' }, RETAIL), 'App store');
  }
});

test('social posts only resolve to social networks', () => {
  for (let i = 0; i < 50; i++) {
    const s = sourceOf({ id: `R${i}`, channel: 'Social', program: 'Review sites & social' }, RETAIL);
    assert.ok(s === 'Facebook' || s === 'Instagram', `R${i} → ${s}`);
  }
});

test('reviews outside the app store program use a review site, not a social network or app store', () => {
  for (let i = 0; i < 50; i++) {
    const s = sourceOf({ id: `R${i}`, channel: 'Review', program: 'Review sites & social' }, RETAIL);
    assert.ok(s && !['Facebook', 'Instagram', 'App store'].includes(s), `R${i} → ${s}`);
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

test('reply destinations and nouns', () => {
  assert.equal(replyDestination('Facebook', 'R1')?.name, 'Meta Business Suite');
  assert.match(replyDestination('App store', 'R1')!.name, /App Store Connect|Google Play Console/);
  assert.equal(replyDestination(null, 'R1'), null);
  assert.equal(sourceNoun('Facebook', 'Social'), 'Facebook post');
  assert.equal(sourceNoun('App store', 'Review'), 'App store review');
  assert.equal(sourceNoun(null, 'Social'), 'Social post');
});
