import type { StarChart, StarChartStat, Wyrmspell } from './types.ts';

/** A stat total as shown on a resonance tier, e.g. "ATK +3%". */
export function formatStarChartStat(stat: StarChartStat): string {
  return `${stat.stat} +${stat.value}${stat.percent ? '%' : ''}`;
}

/** Where a 1-based slot sits on a ring of `count` slots, in percent of the ring's
 * box; slot 1 is at the top and the slots run clockwise. */
export function ringSlotPosition(
  position: number,
  count: number,
  radius = 40,
): { left: number; top: number } {
  const angle = ((position - 1) / count) * 2 * Math.PI - Math.PI / 2;
  return {
    left: Number((50 + radius * Math.cos(angle)).toFixed(2)),
    top: Number((50 + radius * Math.sin(angle)).toFixed(2)),
  };
}

export type StarChartSlot =
  | { kind: 'locked' }
  | { kind: 'unresolved'; slug: string }
  | { kind: 'spell'; spell: Wyrmspell };

/** A slot without a wyrmspell is locked (not released yet); a wyrmspell missing
 * from wyrmspells.json is unresolved, not locked. */
export function resolveStarChartSlot(
  slug: string | null | undefined,
  spells: ReadonlyMap<string, Wyrmspell>,
): StarChartSlot {
  if (!slug) return { kind: 'locked' };
  const spell = spells.get(slug);
  return spell ? { kind: 'spell', spell } : { kind: 'unresolved', slug };
}

export function countLockedSlots(chart: StarChart): number {
  return chart.fringe_wyrmspells.filter((slot) => !slot.wyrmspell_slug).length;
}
