import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moodFor, NEUTRAL_THRESHOLD } from './face-mood.ts';

test('the threshold is 0.15', () => {
  assert.equal(NEUTRAL_THRESHOLD, 0.15);
});

test('exact boundaries', () => {
  assert.equal(moodFor(-0.15), 'negative');
  assert.equal(moodFor(0), 'neutral');
  assert.equal(moodFor(0.15), 'positive');
});

test('just inside the neutral band', () => {
  assert.equal(moodFor(-0.149), 'neutral');
  assert.equal(moodFor(0.149), 'neutral');
  assert.equal(moodFor(-0.1), 'neutral');
  assert.equal(moodFor(0.1), 'neutral');
});

test('clear drags and lifts', () => {
  assert.equal(moodFor(-0.8), 'negative');
  assert.equal(moodFor(-3), 'negative');
  assert.equal(moodFor(0.9), 'positive');
  assert.equal(moodFor(3), 'positive');
});
