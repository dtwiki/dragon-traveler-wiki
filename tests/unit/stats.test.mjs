import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatPercentBonus,
  formatStat,
  formatStats,
} from '../../src/utils/stats.ts';

test('formatStat shows flat and percent stats', () => {
  assert.equal(
    formatStat({ stat: 'HP', value: 94925, percent: false }),
    `HP +${(94925).toLocaleString()}`,
  );
  assert.equal(
    formatStat({ stat: 'Crit', value: 2.5, percent: true }),
    `Crit +${(2.5).toLocaleString()}%`,
  );
  assert.equal(
    formatStat({ stat: 'ATK', value: 0.25, percent: true }),
    `ATK +${(0.25).toLocaleString()}%`,
  );
});

test('formatStat scales the value and rounds to two decimals', () => {
  assert.equal(
    formatStat({ stat: 'HP', value: 5.78, percent: false }, 1000),
    `HP +${(5780).toLocaleString()}`,
  );
  assert.equal(
    formatStat({ stat: 'ATK', value: 0.422, percent: true }),
    `ATK +${(0.42).toLocaleString()}%`,
  );
});

test('formatStats joins stats and marks an empty bonus', () => {
  assert.equal(
    formatStats([
      { stat: 'PDEF', value: 15, percent: false },
      { stat: 'MDEF', value: 15, percent: false },
    ]),
    'PDEF +15, MDEF +15',
  );
  assert.equal(formatStats([]), '—');
});

test('formatPercentBonus turns fractions into percentages', () => {
  assert.equal(formatPercentBonus(0.06), '+6%');
  assert.equal(formatPercentBonus(0.35), '+35%');
  assert.equal(formatPercentBonus(0.125), '+12.5%');
  assert.equal(formatPercentBonus(0.85), '+85%');
});
