import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateExpectedValue } from '../../src/features/calculators/mythic-summon/drop-rates.ts';
import {
  buildMythicSummonRates,
  itemRatesFor,
  WISHING_LILY_BONUS_MAX,
  WISHING_LILY_BONUS_MIN,
} from '../../src/features/calculators/mythic-summon/mythic-summon-data.ts';
import {
  calculateGuaranteedPulls,
  calculateMilestoneRewards,
  calculateRegularPulls,
  calculateSummonsUntilGuarantee,
  findSummonsForTarget,
  rollDropTable,
  simulateOnce,
} from '../../src/features/calculators/mythic-summon/mythic-summon-model.ts';

// Shaped like data/<lang>/mythical-summon.json.
const SUMMON = {
  name: 'Mythical Summon',
  slug: 'mythical_summon',
  shard_drops: [
    { quantity: 5, chance: 7 },
    { quantity: 3, chance: 13 },
    { quantity: 2, chance: 6 },
    { quantity: 1, chance: 14 },
  ],
  item_drops: [
    { resource_slug: 'wishing_lily', quantity: 30, chance: 1.5 },
    { resource_slug: 'wishing_lily', quantity: 10, chance: 18.5 },
    {
      resource_slug: '6_star_substitute_doll_fragment',
      quantity: 5,
      chance: 39.4,
    },
    { resource_slug: 'diamond', quantity: 3000, chance: 0.6 },
  ],
  guaranteed_shard_drops: [
    { quantity: 5, chance: 17.5 },
    { quantity: 3, chance: 32.5 },
    { quantity: 2, chance: 15 },
    { quantity: 1, chance: 35 },
  ],
  milestones: [
    { summons: 30, shards: 3 },
    { summons: 10, shards: 2 },
  ],
  last_updated: 0,
};
const RATES = buildMythicSummonRates(SUMMON);
const MILESTONES = RATES.milestones;
const SIM_INPUTS = {
  shardRates: RATES.shardRates,
  guaranteedShardRates: RATES.guaranteedShardRates,
  wishingLilyRates: itemRatesFor(RATES, 'wishing_lily'),
  substituteDollRates: itemRatesFor(RATES, '6_star_substitute_doll_fragment'),
  diamondRates: itemRatesFor(RATES, 'diamond'),
  milestones: MILESTONES,
  wishingLilyBonusMin: WISHING_LILY_BONUS_MIN,
  wishingLilyBonusMax: WISHING_LILY_BONUS_MAX,
};

test('buildMythicSummonRates groups item drops and sorts milestones', () => {
  assert.deepEqual(
    [...RATES.itemRates.keys()],
    ['wishing_lily', '6_star_substitute_doll_fragment', 'diamond'],
  );
  assert.deepEqual(itemRatesFor(RATES, 'wishing_lily'), [
    { chance: 0.015, amount: 30 },
    { chance: 0.185, amount: 10 },
  ]);
  assert.deepEqual(itemRatesFor(RATES, 'missing'), []);
  assert.deepEqual(
    MILESTONES.map((m) => m.summons),
    [10, 30],
  );
});

test('calculateGuaranteedPulls counts one guaranteed pull per completed group of 5', () => {
  assert.equal(calculateGuaranteedPulls(0, 4), 0);
  assert.equal(calculateGuaranteedPulls(0, 5), 1);
  assert.equal(calculateGuaranteedPulls(0, 9), 1);
  assert.equal(calculateGuaranteedPulls(0, 10), 2);
  // Starting mid-group: 3 pulls in, next guarantee is 2 pulls away.
  assert.equal(calculateGuaranteedPulls(3, 1), 0);
  assert.equal(calculateGuaranteedPulls(3, 2), 1);
});

test('calculateSummonsUntilGuarantee counts to the next guaranteed summon', () => {
  assert.equal(calculateSummonsUntilGuarantee(0, 0), 5);
  assert.equal(calculateSummonsUntilGuarantee(0, 3), 2);
  assert.equal(calculateSummonsUntilGuarantee(0, 5), 5);
  assert.equal(calculateSummonsUntilGuarantee(0, 9), 1);
  assert.equal(calculateSummonsUntilGuarantee(0, 100), 5);
});

test('calculateSummonsUntilGuarantee with no summons counts from the current pulls', () => {
  assert.equal(calculateSummonsUntilGuarantee(3, 0), 2);
  assert.equal(calculateSummonsUntilGuarantee(5, 0), 5);
  assert.equal(calculateSummonsUntilGuarantee(4, 0), 1);
  assert.equal(calculateSummonsUntilGuarantee(2, 3), 5);
});

test('calculateRegularPulls is the complement of guaranteed pulls', () => {
  assert.equal(calculateRegularPulls(0, 10), 8);
  assert.equal(calculateRegularPulls(3, 2), 1);
});

test('calculateMilestoneRewards sums shards for reached milestones only', () => {
  assert.equal(calculateMilestoneRewards(MILESTONES, 0), 0);
  assert.equal(calculateMilestoneRewards(MILESTONES, 10), 2);
  assert.equal(calculateMilestoneRewards(MILESTONES, 29), 2);
  assert.equal(calculateMilestoneRewards(MILESTONES, 30), 5);
});

test('rollDropTable always returns an amount from a table that sums to 1', () => {
  const rates = [
    { chance: 0.5, amount: 10 },
    { chance: 0.5, amount: 20 },
  ];
  for (let i = 0; i < 200; i++) {
    const result = rollDropTable(rates);
    assert.ok(result === 10 || result === 20);
  }
});

test('findSummonsForTarget finds the smallest input reaching a monotonic target', () => {
  assert.equal(
    findSummonsForTarget((summons) => summons * 2, 10),
    5,
  );
  assert.equal(
    findSummonsForTarget((summons) => summons, 1),
    1,
  );
});

test('findSummonsForTarget returns null when the target is unreachable within the cap', () => {
  assert.equal(
    findSummonsForTarget(() => 0, 1, 1000),
    null,
  );
});

test('simulateOnce milestone shards match the deterministic milestone formula', () => {
  const result = simulateOnce({
    currentPulls: 0,
    numSummons: 30,
    ...SIM_INPUTS,
  });
  assert.equal(
    result.milestoneShards,
    calculateMilestoneRewards(MILESTONES, 30),
  );
  assert.equal(
    result.totalShards,
    result.shardsFromDrops + result.milestoneShards,
  );
});

test('simulateOnce wishing lilies always include the per-summon bonus range', () => {
  const numSummons = 20;
  const result = simulateOnce({
    currentPulls: 0,
    numSummons,
    ...SIM_INPUTS,
  });
  assert.ok(result.wishingLilies >= numSummons * WISHING_LILY_BONUS_MIN);
});

// Cross-checks the Monte-Carlo simulator against the closed-form expected
// value math used by the page, per the code review's suggestion that the two
// independently-verifiable calculations should agree.
test('simulateOnce average over many runs converges to the closed-form expected value', () => {
  const currentPulls = 0;
  const numSummons = 50;
  const runs = 4000;

  const guaranteedPulls = calculateGuaranteedPulls(currentPulls, numSummons);
  const regularPulls = calculateRegularPulls(currentPulls, numSummons);
  const expectedShards =
    calculateExpectedValue(RATES.shardRates) * regularPulls +
    calculateExpectedValue(RATES.guaranteedShardRates) * guaranteedPulls +
    calculateMilestoneRewards(MILESTONES, numSummons);

  let totalShardsSum = 0;
  for (let i = 0; i < runs; i++) {
    const result = simulateOnce({
      currentPulls,
      numSummons,
      ...SIM_INPUTS,
    });
    totalShardsSum += result.totalShards;
  }

  const averageShards = totalShardsSum / runs;
  // Generous tolerance: this is a statistical convergence check, not an exact
  // equality, and shard amounts are small integers with visible variance.
  assert.ok(
    Math.abs(averageShards - expectedShards) < 1.5,
    `expected average ~${expectedShards}, got ${averageShards}`,
  );
});

test('simulateOnce gives a regular summon one drop from the whole table', () => {
  const result = simulateOnce({
    ...SIM_INPUTS,
    currentPulls: 0,
    numSummons: 1,
    shardRates: [{ chance: 1, amount: 4 }],
    wishingLilyRates: [{ chance: 1, amount: 100 }],
    wishingLilyBonusMin: 0,
    wishingLilyBonusMax: 0,
  });
  assert.equal(result.shardsFromDrops, 4);
  assert.equal(result.wishingLilies, 0);
});
