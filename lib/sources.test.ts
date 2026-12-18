import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourceOf, sourceDetail, sourceLabel, isPublicChannel, replyDestination, reviewFacts } from './sources.ts';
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
  assert.equal(sourceDetail(review('r1', 'App store reviews'), RETAIL)!.label, 'Google Play review');
  assert.equal(sourceDetail(review('r2', 'App store reviews'), RETAIL)!.label, 'App Store review');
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
  // Each app review is answered in the console of the store it was left on.
  assert.equal(replyDestination('App store', 'r1')!.name, 'Google Play Console');
  assert.equal(replyDestination('App store', 'r2')!.name, 'App Store Connect');
  assert.equal(replyDestination(null, 'r1'), null);
});

// --- online store and per-site facts ---------------------------------------

const RETAIL_CFG = { reviewSources: RETAIL, onlineSegment: 'International' };
const seg = (id: string, segment: string, program = 'Review sites') => ({ ...review(id, program), segment });
const ctx = (vertical: string, score = 4) => ({
  vertical,
  customer: 'Noor Park',
  score,
  experienced: '03/14/2026',
  nights: 3,
  country: 'Canada',
  orderNoun: vertical === 'hotel' ? 'Stay' : 'Order',
  item: 'Junior Suite',
});

test('online-store reviews are never on a site that reviews a location', () => {
  for (const id of ids) {
    const s = sourceOf(seg(id, 'International'), RETAIL_CFG)!;
    assert.ok(['Trustpilot', 'Amazon', 'Facebook'].includes(s), `${id} → ${s}`);
  }
});

test('physical-store reviews are never Amazon reviews', () => {
  for (const id of ids) assert.notEqual(sourceOf(seg(id, 'Northeast'), RETAIL_CFG), 'Amazon');
});

test('a vertical with no online store keeps every site for every segment', () => {
  const sites = new Set(ids.map((id) => sourceOf(seg(id, 'International'), { reviewSources: HOTEL, onlineSegment: null })));
  assert.equal(sites.size, HOTEL.length);
});

test('sites that never share the customer are never matched to a record', () => {
  for (const id of ids) {
    const f = reviewFacts(seg(id, 'West'), RETAIL_CFG, ctx('clothing-retail'))!;
    if (['Google', 'Yelp', 'Facebook', 'Amazon'].includes(f.site as string)) {
      assert.equal(f.matched, null, `${id} ${f.site}`);
      assert.ok(f.unmatched);
    }
  }
});

test('Trustpilot reviews are matched only when invited', () => {
  const tp = ids.map((id) => reviewFacts(seg(id, 'West'), RETAIL_CFG, ctx('clothing-retail'))!).filter((f) => f.site === 'Trustpilot');
  assert.ok(tp.some((f) => f.matched) && tp.some((f) => !f.matched));
  for (const f of tp) {
    assert.equal(f.badge, f.matched ? 'Verified' : 'Unprompted review');
    assert.equal(f.location, !!f.matched);
  }
});

test('booking sites are matched to the stay and score out of 10', () => {
  for (const id of ids) {
    const f = reviewFacts(seg(id, 'West'), HOTEL, ctx('hotel', 4))!;
    if (f.site === 'Booking.com' || f.site === 'Expedia') {
      assert.ok(f.matched);
      assert.equal(f.rating, '8/10');
    }
  }
});

test('Google asks hotel and restaurant reviewers for sub-ratings, not shoppers', () => {
  const first = (v: string, pool: ReviewSite[]) =>
    ids.map((id) => reviewFacts(seg(id, 'West'), pool, ctx(v))!).find((f) => f.site === 'Google')!;
  const labels = (f: { extras: [string, string][] }) => f.extras.map(([l]) => l);
  assert.ok(labels(first('hotel', HOTEL)).includes('Rooms rating'));
  assert.ok(labels(first('restaurant', ['Google', 'Yelp'])).includes('Food rating'));
  assert.ok(!labels(first('clothing-retail', RETAIL)).some((l) => l.endsWith(' rating')));
});

test('our own channels have no review facts', () => {
  assert.equal(reviewFacts({ id: 'r1', channel: 'Email', program: 'Support CSAT' }, RETAIL_CFG, ctx('clothing-retail')), null);
});

test('a stay matched through a booking site names that site and the booked room', () => {
  for (const id of ids) {
    const f = reviewFacts(seg(id, 'West'), HOTEL, ctx('hotel'))!;
    if (f.site === 'Booking.com' || f.site === 'Expedia' || f.site === 'Airbnb') assert.equal(f.bookedVia, f.site);
    if (f.site === 'Booking.com') assert.deepEqual(f.extras.find(([l]) => l === 'Room type'), ['Room type', 'Junior Suite']);
  }
});
