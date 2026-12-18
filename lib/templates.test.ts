import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillTemplate, orderTemplates, parseTemplates, BUILT_IN_TEMPLATES } from './templates.ts';

const values = { first_name: 'Noor', location: 'SoleStripe SoHo', brand: 'SoleStripe', agent: 'Avery' };

test('placeholders are filled; unknown ones are left as written', () => {
  assert.equal(fillTemplate('Hi {first_name}, from {agent} at {brand} ({location}).', values), 'Hi Noor, from Avery at SoleStripe (SoleStripe SoHo).');
  assert.equal(fillTemplate('Order {order_id}', values), 'Order {order_id}');
});

test('templates written for the response come first', () => {
  assert.equal(orderTemplates(BUILT_IN_TEMPLATES, { sentiment: 'negative', review: false })[0].id, 'apology');
  assert.equal(orderTemplates(BUILT_IN_TEMPLATES, { sentiment: 'negative', review: true })[0].id, 'public-review');
  assert.equal(orderTemplates(BUILT_IN_TEMPLATES, { sentiment: 'positive', review: false }).length, BUILT_IN_TEMPLATES.length);
});

test('saved templates follow the built-ins and are marked as the analyst\'s own', () => {
  const all = parseTemplates(JSON.stringify([{ id: 'c1', name: 'Mine', body: 'Hi {first_name}' }]));
  assert.equal(all.length, BUILT_IN_TEMPLATES.length + 1);
  assert.equal(all.at(-1)!.custom, true);
  assert.equal(parseTemplates('not json').length, BUILT_IN_TEMPLATES.length);
  assert.equal(parseTemplates(null).length, BUILT_IN_TEMPLATES.length);
});
