import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateExpectedValue,
  toDropRates,
} from '../../src/features/calculators/mythic-summon/drop-rates.ts';

const RATES = [
  { chance: 0.1, amount: 10 },
  { chance: 0.2, amount: 5 },
];

test('calculateExpectedValue sums chance-weighted amounts', () => {
  assert.equal(calculateExpectedValue(RATES), 0.1 * 10 + 0.2 * 5);
});

test('an empty drop table has zero expected value', () => {
  assert.equal(calculateExpectedValue([]), 0);
});

test('toDropRates turns percent chances into fractions', () => {
  assert.deepEqual(toDropRates([{ quantity: 5, chance: 7 }]), [
    { chance: 0.07, amount: 5 },
  ]);
});
