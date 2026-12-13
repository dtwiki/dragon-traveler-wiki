import type { Stat } from '../types/stat.ts';

/** A stat bonus, e.g. "HP +5,780" or "ATK +3%"; `scale` multiplies the raw value. */
export function formatStat(stat: Stat, scale = 1): string {
  const value = Math.round(stat.value * scale * 100) / 100;
  return `${stat.stat} +${value.toLocaleString()}${stat.percent ? '%' : ''}`;
}

/** Stat bonuses joined with commas, or "—" when there are none. */
export function formatStats(stats: Stat[]): string {
  return stats.map((stat) => formatStat(stat)).join(', ') || '—';
}

/** A fractional bonus as a percentage, e.g. 0.06 → "+6%". */
export function formatPercentBonus(fraction: number): string {
  return `+${Number((fraction * 100).toFixed(2))}%`;
}
