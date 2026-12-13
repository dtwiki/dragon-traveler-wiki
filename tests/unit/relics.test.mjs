import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStars,
  formatStatValue,
  getRelicTypeLabel,
  getRelicTypeLabels,
} from '../../src/features/wiki/relics/utils.ts';

test('formatStatValue signs values and marks percentages', () => {
  assert.equal(formatStatValue(2.4, true), '+2.4%');
  assert.equal(formatStatValue(4870, false), '+4,870');
});

test('formatStars spells out gold and red stars', () => {
  assert.equal(formatStars(0, false), '—');
  assert.equal(formatStars(3, false), '3★');
  assert.equal(formatStars(6, true), '6★ (red)');
});

test('relic type labels use the localized name and fall back to the type', () => {
  assert.equal(
    getRelicTypeLabel({ type: 'Fated Relic', type_name: '命定圣物' }),
    '命定圣物',
  );
  assert.equal(getRelicTypeLabel({ type: 'Fated Relic' }), 'Fated Relic');
  assert.deepEqual(
    getRelicTypeLabels([
      { type: 'Fated Relic', type_name: '命定圣物' },
      { type: 'Sanctuary Relic' },
      { type: 'Fated Relic', type_name: '命定圣物' },
    ]),
    new Map([
      ['Fated Relic', '命定圣物'],
      ['Sanctuary Relic', 'Sanctuary Relic'],
    ]),
  );
});
