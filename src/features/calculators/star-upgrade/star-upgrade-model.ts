import type { HeartTrial } from '@/features/wiki/affection/types';
import type { StarTier } from '@/features/wiki/star-levels/types';

export const STAR_TIER_BADGE_COLORS: Record<StarTier, string> = {
  base: 'gray',
  purple: 'grape',
  red: 'red',
  legendary: 'cyan',
  divine: 'orange',
};

export const HEART_TRIAL_QUALITIES = [
  'SSR EX',
  'SSR+',
  'SSR',
  'SR',
  'R',
] as const;

export type HeartTrialQuality = (typeof HEART_TRIAL_QUALITIES)[number];

export const SHARDS_PER_DUPE = 60;

/**
 * Shard copies of R and SR characters are 3- and 4-star copies. By the game's
 * star costs a 5-star copy is two 4-star copies, or six 3-star copies.
 */
export const SHARD_COPIES_PER_5_STAR: Record<HeartTrialQuality, number> = {
  'SSR EX': 1,
  'SSR+': 1,
  SSR: 1,
  SR: 2,
  R: 6,
};

/** Which repeat-shard chance applies: the base, the boosted one at high affection, or Affection 20's 100%. */
export type ShardChance = 'base' | 'boosted' | 'affection20';

export interface HeartTrialSweep {
  difficulty: number;
  quantity: number;
  chance: number;
  boostedChance: number;
}

/** Difficulties a character of `quality` can sweep, with their repeat shards. */
export function getHeartTrialSweeps(
  trials: HeartTrial[],
  quality: HeartTrialQuality,
): HeartTrialSweep[] {
  return trials.flatMap((trial) => {
    const tier = trial.qualities.find((entry) => entry.quality === quality);
    if (!tier?.sweepable || !tier.repeat_shards) return [];
    return [
      {
        difficulty: trial.difficulty,
        quantity: tier.repeat_shards.quantity,
        chance: tier.repeat_shards.chance,
        boostedChance: tier.repeat_shards.boosted_chance,
      },
    ];
  });
}

function sweepChance(sweep: HeartTrialSweep, chance: ShardChance): number {
  if (chance === 'affection20') return 100;
  return chance === 'boosted' ? sweep.boostedChance : sweep.chance;
}

/**
 * Expected shards a day from sweeping every sweepable difficulty once, as each
 * difficulty allows one attempt a day.
 */
export function getHeartTrialShardsPerDay(
  sweeps: HeartTrialSweep[],
  chance: ShardChance,
): number {
  return sweeps.reduce(
    (sum, sweep) => sum + (sweep.quantity * sweepChance(sweep, chance)) / 100,
    0,
  );
}

/** Whether any sweep's drop chance is below 100%, so the chance setting matters. */
export function hasShardChance(sweeps: HeartTrialSweep[]): boolean {
  return sweeps.some((sweep) => sweep.chance < 100);
}
