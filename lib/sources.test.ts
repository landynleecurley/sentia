import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceOf, sourceDetail, sourceLabel, isPublicChannel, replyDestination } from './sources.ts';
import type { ReviewSite } from './data.ts';

const RETAIL: ReviewSite[] = ['Google', 'Trustpilot', 'Amazon', 'Yelp', 'Facebook'];
const HOTEL: ReviewSite[] = ['Google', 'Booking.com', 'Tripadvisor', 'Expedia', 'Airbnb', 'Facebook'];

const ids = Array.from({ length: 400 }, (_, i) => `r${1000 + i}`);
const review = (id: string, program = 'Review sites') => ({ id, channel: 'Review' as const, program });

test('app store reviews resolve to the generic app store, never a brand', () => {
  for (const id of ids) assert.equal(sourceOf(review(id, 'App store reviews'), RETAIL), 'App store');
});

test('other reviews land on one of the vertical’s review sites', () => {
  for (const id of ids) {
    const s = sourceOf(review(id), HOTEL);
    assert.ok(s && (HOTEL as string[]).includes(s), `${id} → ${s}`);
  }
});

test('every site gets reviews, the first-listed the most', () => {
  const counts = new Map<string, number>();
  for (const id of ids) {
    const s = sourceOf(review(id), RETAIL)!;
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  assert.deepEqual([...counts.keys()].sort(), [...RETAIL].sort());
  assert.equal([...counts].sort((a, b) => b[1] - a[1])[0][0], 'Google');
});

test('reviews say which site they were left on', () => {
  for (const id of ids) {
    const d = sourceDetail(review(id), RETAIL)!;
    assert.equal(d.label, `${d.platform} review`);
  }
  const google = ids.map((id) => sourceDetail(review(id), RETAIL)!).find((d) => d.platform === 'Google')!;
  assert.equal(google.detail, 'Review on our Google Business Profile');
  const facebook = ids.map((id) => sourceDetail(review(id), RETAIL)!).find((d) => d.platform === 'Facebook')!;
  assert.equal(facebook.detail, 'Review on our Facebook page');
  assert.equal(sourceDetail(review('r1', 'App store reviews'), RETAIL)!.label, 'App store review');
});

test('our own channels have no platform and keep their channel name', () => {
  for (const channel of ['Email', 'SMS', 'In-app', 'Web', 'Phone'] as const) {
    const r = { id: 'r1', channel, program: 'Support CSAT' };
    assert.equal(sourceOf(r, RETAIL), null);
    assert.equal(sourceDetail(r, RETAIL), null);
    assert.equal(sourceLabel(r, RETAIL), channel);
    assert.equal(isPublicChannel(channel), false);
  }
  assert.equal(isPublicChannel('Review'), true);
});

test('no review site listed falls back to a generic review', () => {
  assert.equal(sourceOf(review('r1'), []), null);
  assert.equal(sourceLabel(review('r1'), []), 'Review');
});

test('reply destinations', () => {
  assert.equal(replyDestination('Facebook', 'r1')?.name, 'Meta Business Suite');
  assert.equal(replyDestination('Google', 'r1')?.name, 'Google Business Profile');
  assert.match(replyDestination('App store', 'r1')!.name, /App Store Connect|Google Play Console/);
  assert.equal(replyDestination(null, 'r1'), null);
});
