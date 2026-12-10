import type {
  AffectionReward,
  HeartTrial,
  HeartTrialBattle,
  HeartTrialQuality,
  HeartTrialShards,
} from '@/features/wiki/affection/types';
import type { Quality } from '@/types/quality';

/** Total power of a battle's enemies and wyrm. */
export function battlePower(battle: HeartTrialBattle): number {
  return (
    battle.enemies.reduce((sum, enemy) => sum + enemy.power, 0) +
    (battle.wyrm?.power ?? 0)
  );
}

/** Group rewards by the level they unlock at, in ascending level order. */
export function groupRewardsByLevel(
  rewards: AffectionReward[],
): [number, AffectionReward[]][] {
  const byLevel = new Map<number, AffectionReward[]>();
  for (const reward of rewards) {
    const group = byLevel.get(reward.level) ?? [];
    group.push(reward);
    byLevel.set(reward.level, group);
  }
  return [...byLevel.entries()].sort(([a], [b]) => a - b);
}

export function formatRepeatShards(shards: HeartTrialShards): string {
  const label = `${shards.quantity} shard${shards.quantity === 1 ? '' : 's'}`;
  if (shards.chance >= 100) return label;
  const boost =
    shards.boosted_chance > shards.chance
      ? `, ${shards.boosted_chance}% at high affection`
      : '';
  return `${label} (${shards.chance}%${boost})`;
}

/** The difficulties `characterSlug` fights, each paired with the row for its quality. */
export function heartTrialsForCharacter(
  trials: HeartTrial[],
  characterSlug: string,
  quality: Quality,
): { trial: HeartTrial; tier: HeartTrialQuality }[] {
  return trials.flatMap((trial) => {
    if (!trial.characters.includes(characterSlug)) return [];
    const tier = trial.qualities.find((entry) => entry.quality === quality);
    return tier ? [{ trial, tier }] : [];
  });
}
