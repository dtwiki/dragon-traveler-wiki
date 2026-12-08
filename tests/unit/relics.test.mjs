import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStars,
  formatStatValue,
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
