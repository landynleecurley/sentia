import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSurvey, surveyFor, TOKEN_KEYS, type Survey } from './surveys.ts';
import type { Program } from './data.ts';

const RETAIL = { moment: 'purchase', reasons: ['Product quality', 'Delivery', 'Value for money', 'Checkout & site'] };
const HOTEL = { moment: 'stay', reasons: ['Staff & service', 'Room & facilities', 'Value for money', 'Check-in / out'] };

const SURVEY_PROGRAMS: Program[] = [
  { name: 'Relationship NPS', metric: 'NPS', type: 'Relational' },
  { name: 'Post-purchase NPS', metric: 'NPS', type: 'Transactional' },
  { name: 'Support CSAT', metric: 'CSAT', type: 'Transactional' },
  { name: 'Onboarding CES', metric: 'CES', type: 'Transactional' },
  { name: 'Website feedback', metric: 'CSAT', type: 'Always-on', pausedDaysAgo: 16 },
];

const tokensIn = (s: Survey) => s.questions.flatMap((q) => q.text.match(/\{\{\w+\}\}/g) ?? []);

test('a new survey follows the vertical, not a hotel template', () => {
  const retail = newSurvey(RETAIL);
  assert.equal(retail.name, 'Post-purchase experience survey');
  assert.deepEqual(retail.questions.find((q) => q.type === 'choice')?.options, RETAIL.reasons);
  assert.doesNotMatch(JSON.stringify(retail), /stay|room|check-in/i);
  assert.equal(newSurvey(HOTEL).name, 'Post-stay experience survey');
});

test('every survey program opens its own questionnaire', () => {
  for (const p of SURVEY_PROGRAMS) {
    const s = surveyFor(p, RETAIL);
    assert.ok(s, p.name);
    assert.equal(s.name, p.name);
    assert.ok(s.questions.length > 0, p.name);
  }
});

test('the first question measures the program’s own metric', () => {
  const lead = { NPS: 'nps', CSAT: 'rating', CES: 'effort' } as const;
  for (const p of SURVEY_PROGRAMS) assert.equal(surveyFor(p, RETAIL)!.questions[0].type, lead[p.metric], p.name);
});

test('listening programs have no survey', () => {
  assert.equal(surveyFor({ name: 'App store reviews', metric: 'CSAT', type: 'Listening' }, RETAIL), null);
  assert.equal(surveyFor({ name: 'Review sites & social', metric: 'CSAT', type: 'Listening' }, RETAIL), null);
});

test('skip logic points at a real option, and only known tokens are used', () => {
  for (const s of [newSurvey(RETAIL), ...SURVEY_PROGRAMS.map((p) => surveyFor(p, HOTEL)!)]) {
    for (const q of s.questions) if (q.skip) assert.ok(q.options?.includes(q.skip), `${s.name}: ${q.skip}`);
    for (const t of tokensIn(s)) assert.ok((TOKEN_KEYS as readonly string[]).includes(t), `${s.name}: ${t}`);
    assert.equal(new Set(s.questions.map((q) => q.id)).size, s.questions.length, s.name);
  }
});
