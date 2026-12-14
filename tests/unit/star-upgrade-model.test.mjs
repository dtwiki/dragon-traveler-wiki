import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getHeartTrialShardsPerDay,
  getHeartTrialSweeps,
  hasShardChance,
  SHARD_COPIES_PER_5_STAR,
  SHARDS_PER_DUPE,
} from '../../src/features/calculators/star-upgrade/star-upgrade-model.ts';

const quality = (name, sweepable, repeat_shards) => ({
  quality: name,
  sweepable,
  ...(repeat_shards && { repeat_shards }),
});
const full = (quantity) => ({ quantity, chance: 100, boosted_chance: 100 });
const ex = { quantity: 1, chance: 45, boosted_chance: 55 };
const trial = (difficulty, qualities) => ({
  name: `Heart Trial ${difficulty}`,
  slug: `heart_trial_${difficulty}`,
  difficulty,
  unlock_level: 1,
  affection_points: 0,
  characters: [],
  qualities,
  last_updated: 0,
});
const TRIALS = [
  trial(1, [quality('SSR', true, full(2)), quality('SSR EX', false)]),
  trial(2, [quality('SSR', false), quality('SSR EX', true, ex)]),
  trial(3, [quality('SSR', true, full(2)), quality('SSR EX', false)]),
  trial(4, [quality('SSR', false), quality('SSR EX', true, ex)]),
  trial(5, [quality('R', true, full(10)), quality('SSR', true, full(2))]),
];

test('getHeartTrialSweeps lists the sweepable difficulties of a quality', () => {
  assert.deepEqual(
    getHeartTrialSweeps(TRIALS, 'SSR').map((sweep) => sweep.difficulty),
    [1, 3, 5],
  );
  assert.deepEqual(getHeartTrialSweeps(TRIALS, 'SR'), []);
});

test('getHeartTrialShardsPerDay sums one sweep of each difficulty', () => {
  const sweeps = getHeartTrialSweeps(TRIALS, 'SSR');
  assert.equal(getHeartTrialShardsPerDay(sweeps, 'base'), 6);
  assert.equal(getHeartTrialShardsPerDay(sweeps, 'affection20'), 6);
  assert.equal(hasShardChance(sweeps), false);
});

test('getHeartTrialShardsPerDay models SSR EX by its drop chance', () => {
  const sweeps = getHeartTrialSweeps(TRIALS, 'SSR EX');
  assert.equal(hasShardChance(sweeps), true);
  assert.ok(Math.abs(getHeartTrialShardsPerDay(sweeps, 'base') - 0.9) < 1e-9);
  assert.ok(
    Math.abs(getHeartTrialShardsPerDay(sweeps, 'boosted') - 1.1) < 1e-9,
  );
  assert.equal(getHeartTrialShardsPerDay(sweeps, 'affection20'), 2);
});

test('R and SR shard copies count toward 5-star copies', () => {
  assert.equal(SHARD_COPIES_PER_5_STAR.SSR, 1);
  assert.equal(SHARD_COPIES_PER_5_STAR.SR, 2);
  assert.equal(SHARD_COPIES_PER_5_STAR.R, 6);
  assert.equal(SHARDS_PER_DUPE, 60);
});
