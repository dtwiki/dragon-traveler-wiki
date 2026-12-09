import type {
  AffectionBonusStat,
  AffectionReward,
  BattleEnemy,
  HeartTrial,
  HeartTrialBattle,
  HeartTrialQuality,
  HeartTrialShards,
} from '@/features/wiki/affection/types';
import type { Quality } from '@/types/quality';

/** An enemy's level as the game shows it: "100+30" once past level 100. */
export function formatEnemyLevel(enemy: BattleEnemy): string {
  if (enemy.level === undefined) return '—';
  return enemy.post_level
    ? `${enemy.level}+${enemy.post_level}`
    : String(enemy.level);
}

/** Total power of a battle's enemies and wyrm. */
export function battlePower(battle: HeartTrialBattle): number {
  return (
    battle.enemies.reduce((sum, enemy) => sum + enemy.power, 0) +
    (battle.wyrm?.power ?? 0)
  );
}

export function formatBonusStat(stat: AffectionBonusStat): string {
  return `${stat.stat} +${stat.value.toLocaleString()}${stat.percent ? '%' : ''}`;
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
