import type { RunestoneAffix, RunestoneSummonLevel } from './types.ts';

/** A fractional bonus as a percentage, e.g. 0.06 → "+6%". */
export function formatBonus(fraction: number): string {
  return `+${Number((fraction * 100).toFixed(2))}%`;
}

/** An affix's values from lowest to highest grade, e.g. "0.1–0.5". */
export function affixRange(affix: RunestoneAffix): string {
  const values = affix.values.map((entry) => entry.value);
  if (values.length === 0) return '—';
  const low = Math.min(...values);
  const high = Math.max(...values);
  return low === high ? `${low}` : `${low}–${high}`;
}

/** Every reward any level offers, in first-seen order, for a level × reward table. */
export function summonRewards(levels: RunestoneSummonLevel[]): string[] {
  const rewards = new Set<string>();
  for (const level of levels) {
    for (const odds of level.odds) rewards.add(odds.reward);
  }
  return [...rewards];
}
