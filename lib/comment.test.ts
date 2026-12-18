import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commentParts, commentFlags, topicPieces } from './comment.ts';

const c = (verbatim: string, sentiment: 'positive' | 'neutral' | 'negative', extra: Partial<{ metric: 'NPS' | 'CSAT' | 'CES'; score: number; themes: string[] }> = {}) => ({
  verbatim,
  sentiment,
  metric: extra.metric ?? 'NPS',
  score: extra.score ?? (sentiment === 'positive' ? 10 : sentiment === 'neutral' ? 7 : 3),
  themes: extra.themes ?? [],
});

test('a positive or negative comment is one tone throughout, cut at sentence ends', () => {
  assert.deepEqual(commentParts(c('Smooth from start to finish. No notes.', 'positive')), [
    { text: 'Smooth from start to finish. ', sentiment: 'positive' },
    { text: 'No notes.', sentiment: 'positive' },
  ]);
  assert.deepEqual(commentParts(c('Sole started peeling after three weeks.', 'negative')), [
    { text: 'Sole started peeling after three weeks.', sentiment: 'negative' },
  ]);
});

test('a mixed comment splits into its praise and its complaint', () => {
  const parts = commentParts(c('Good product, a little pricey for what it is.', 'neutral'));
  assert.deepEqual(parts.map((p) => p.sentiment), ['positive', 'negative']);
  assert.equal(parts.map((p) => p.text).join(''), 'Good product, a little pricey for what it is.');
});

test('"but" starts a new clause; a trailing "though" does not', () => {
  assert.deepEqual(
    commentParts(c('Support solved it but I had to explain twice.', 'neutral')).map((p) => p.text),
    ['Support solved it ', 'but I had to explain twice.'],
  );
  assert.equal(commentParts(c('Hard to find someone to help though.', 'neutral')).length, 1);
});

test('flags: complaints need attention, the bottom of the scale is a churn risk, staff praise is recognition', () => {
  assert.deepEqual(commentFlags(c('Seams split the first time I wore them.', 'negative', { score: 2 })), ['attention', 'churn']);
  assert.deepEqual(commentFlags(c('Seams split the first time I wore them.', 'negative', { score: 6 })), ['attention']);
  assert.deepEqual(commentFlags(c("Rude staff and a huge line. Won't be back.", 'negative', { score: 6 })), ['attention', 'churn']);
  assert.deepEqual(commentFlags(c('Good product, a little pricey for what it is.', 'neutral')), ['attention']);
  assert.deepEqual(commentFlags(c('The staff gave honest advice instead of upselling me.', 'positive')), ['recognition']);
  assert.deepEqual(commentFlags(c('Wore them for a month straight and they still look new.', 'positive')), []);
});

test('topic words are marked only for the comment\'s own topics', () => {
  const pieces = topicPieces('Line out the door and only one register open.', ['Wait times']);
  assert.deepEqual(pieces.filter((p) => p.topic).map((p) => p.text), ['Line', 'register']);
  assert.equal(pieces.map((p) => p.text).join(''), 'Line out the door and only one register open.');
  assert.deepEqual(topicPieces('Line out the door.', ['Product quality']), [{ text: 'Line out the door.', topic: null }]);
});

test('a plain fact carries no sentiment, even in a negative or positive comment', () => {
  assert.deepEqual(commentParts(c('Tracking said delivered. It wasn’t.', 'negative')), [
    { text: 'Tracking said delivered. ', sentiment: null },
    { text: 'It wasn’t.', sentiment: 'negative' },
  ]);
  assert.deepEqual(commentParts(c('Return label was in the box already. Why doesn’t everyone do this?', 'positive')).map((p) => p.sentiment), [
    null,
    'positive',
  ]);
  // A sentence with an opinion anywhere in it carries it as a whole.
  assert.deepEqual(commentParts(c('Clean store, short line, helpful people.', 'positive')), [
    { text: 'Clean store, short line, helpful people.', sentiment: 'positive' },
  ]);
});
