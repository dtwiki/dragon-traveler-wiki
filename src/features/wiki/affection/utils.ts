import type {
  AffectionBonusStat,
  AffectionReward,
} from '@/features/wiki/affection/types';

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
