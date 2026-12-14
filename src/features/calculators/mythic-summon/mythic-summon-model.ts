import type { DropRate } from '@/features/calculators/mythic-summon/drop-rates';
import { GUARANTEE_INTERVAL } from './mythic-summon-data.ts';
import type { MythicalSummonMilestone as Milestone } from '@/features/wiki/banners/types';

export function calculateGuaranteedPulls(
  currentPulls: number,
  summons: number,
): number {
  if (summons < 1) {
    return 0;
  }

  const firstGuaranteedPull =
    GUARANTEE_INTERVAL - (currentPulls % GUARANTEE_INTERVAL);

  if (summons < firstGuaranteedPull) {
    return 0;
  }

  return 1 + Math.floor((summons - firstGuaranteedPull) / GUARANTEE_INTERVAL);
}

/**
 * Summons until the next guaranteed shard pull once `summons` more are made.
 * Every GUARANTEE_INTERVAL-th summon is guaranteed, so at a multiple of the
 * interval the summon just made was the guaranteed one and the next is a full
 * interval away.
 */
export function calculateSummonsUntilGuarantee(
  currentPulls: number,
  summons: number,
): number {
  const totalPulls = currentPulls + Math.max(summons, 0);
  return GUARANTEE_INTERVAL - (totalPulls % GUARANTEE_INTERVAL);
}

export function calculateRegularPulls(
  currentPulls: number,
  summons: number,
): number {
  return summons - calculateGuaranteedPulls(currentPulls, summons);
}

export function calculateMilestoneRewards(
  milestones: Milestone[],
  summons: number,
): number {
  return milestones
    .filter((m) => m.summons <= summons)
    .reduce((sum, m) => sum + m.shards, 0);
}

/** Rolls once against a drop table; undefined when the roll misses every entry. */
function pickDrop<T extends DropRate>(rates: T[]): T | undefined {
  const roll = Math.random();
  let cumulative = 0;

  for (const rate of rates) {
    cumulative += rate.chance;
    if (roll < cumulative) {
      return rate;
    }
  }

  return undefined;
}

/** Rolls once against a drop table. Returns 0 if the roll misses every entry. */
export function rollDropTable(rates: DropRate[]): number {
  return pickDrop(rates)?.amount ?? 0;
}

export interface SimulateOnceInputs {
  currentPulls: number;
  numSummons: number;
  shardRates: DropRate[];
  guaranteedShardRates: DropRate[];
  wishingLilyRates: DropRate[];
  substituteDollRates: DropRate[];
  diamondRates: DropRate[];
  milestones: Milestone[];
  wishingLilyBonusMin: number;
  wishingLilyBonusMax: number;
}

export interface SimResult {
  shardsFromDrops: number;
  wishingLilies: number;
  substituteDolls: number;
  diamonds: number;
  milestoneShards: number;
  totalShards: number;
}

export function simulateOnce({
  currentPulls,
  numSummons,
  shardRates,
  guaranteedShardRates,
  wishingLilyRates,
  substituteDollRates,
  diamondRates,
  milestones,
  wishingLilyBonusMin,
  wishingLilyBonusMax,
}: SimulateOnceInputs): SimResult {
  let shardsFromDrops = 0;
  let wishingLilies = 0;
  let substituteDolls = 0;
  let diamonds = 0;

  const bonusLilySpread = wishingLilyBonusMax - wishingLilyBonusMin + 1;
  // A regular summon draws one drop from a single table: shards or one item.
  const summonTable = [
    ...shardRates.map((rate) => ({ ...rate, item: 'shard' as const })),
    ...wishingLilyRates.map((rate) => ({ ...rate, item: 'lily' as const })),
    ...substituteDollRates.map((rate) => ({ ...rate, item: 'doll' as const })),
    ...diamondRates.map((rate) => ({ ...rate, item: 'diamond' as const })),
  ];

  // posInGroup is the position within the current group of summons; the last
  // position draws from the guaranteed shard table.
  let posInGroup = currentPulls % GUARANTEE_INTERVAL;

  for (let i = 0; i < numSummons; i++) {
    if (posInGroup === GUARANTEE_INTERVAL - 1) {
      shardsFromDrops += rollDropTable(guaranteedShardRates);
    } else {
      const drop = pickDrop(summonTable);
      if (drop?.item === 'shard') shardsFromDrops += drop.amount;
      else if (drop?.item === 'lily') wishingLilies += drop.amount;
      else if (drop?.item === 'doll') substituteDolls += drop.amount;
      else if (drop?.item === 'diamond') diamonds += drop.amount;
    }
    wishingLilies +=
      Math.floor(Math.random() * bonusLilySpread) + wishingLilyBonusMin;

    posInGroup = (posInGroup + 1) % GUARANTEE_INTERVAL;
  }

  const milestoneShards =
    calculateMilestoneRewards(milestones, currentPulls + numSummons) -
    calculateMilestoneRewards(milestones, currentPulls);

  return {
    shardsFromDrops,
    wishingLilies,
    substituteDolls,
    diamonds,
    milestoneShards,
    totalShards: shardsFromDrops + milestoneShards,
  };
}

/**
 * Finds the smallest number of summons for which `getValue` reaches `target`,
 * via exponential search + binary search. Returns null when `target` is not
 * reachable within `maxSummons` (getValue is assumed non-decreasing).
 */
export function findSummonsForTarget(
  getValue: (summons: number) => number,
  target: number,
  maxSummons = 1_000_000,
): number | null {
  if (getValue(maxSummons) < target) {
    return null;
  }

  let low = 1;
  let high = 1;

  while (getValue(high) < target && high < maxSummons) {
    high *= 2;
  }
  high = Math.min(high, maxSummons);

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (getValue(mid) >= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }

  return low;
}
