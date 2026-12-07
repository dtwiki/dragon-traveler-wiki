import assert from 'node:assert/strict';
import test from 'node:test';
import {
  affixRange,
  formatBonus,
  summonRewards,
} from '../../src/features/wiki/runestones/utils.ts';

test('formatBonus turns fractions into percentages', () => {
  assert.equal(formatBonus(0.06), '+6%');
  assert.equal(formatBonus(0.35), '+35%');
  assert.equal(formatBonus(0.125), '+12.5%');
});

test('affixRange spans the lowest and highest grade', () => {
  const values = (...entries) =>
    entries.map((value, index) => ({ grade: index + 1, value }));
  assert.equal(
    affixRange({ stat: 'HP', values: values(0.1, 0.3, 0.5) }),
    '0.1–0.5',
  );
  assert.equal(affixRange({ stat: 'HP', values: values(2) }), '2');
  assert.equal(affixRange({ stat: 'HP', values: [] }), '—');
});

test('summonRewards lists every reward once in first-seen order', () => {
  const level = (...rewards) => ({
    name: 'L',
    slug: 'l',
    level: 1,
    slots_required: 0,
    draws_required: 0,
    odds: rewards.map((reward) => ({ reward, chance: 1 })),
    last_updated: 0,
  });
  assert.deepEqual(
    summonRewards([level('Tier 1', 'Dust'), level('Tier 6', 'Dust', 'Scroll')]),
    ['Tier 1', 'Dust', 'Tier 6', 'Scroll'],
  );
});
