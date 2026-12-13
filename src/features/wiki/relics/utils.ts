import type { Relic, RelicType } from './types';

export function getRelicTypeOrder(
  type: RelicType,
  orderedTypes: readonly RelicType[],
): number {
  const index = orderedTypes.indexOf(type);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

type RelicTypeFields = Pick<Relic, 'type' | 'type_name'>;

/** The label to show for a relic's type: its localized name, else the enUS key. */
export function getRelicTypeLabel(relic: RelicTypeFields): string {
  return relic.type_name || relic.type;
}

/** The label of each relic type found in `relics`, keyed by the enUS type. */
export function getRelicTypeLabels(
  relics: readonly RelicTypeFields[],
): Map<RelicType, string> {
  const labels = new Map<RelicType, string>();
  for (const relic of relics) {
    if (!labels.has(relic.type)) {
      labels.set(relic.type, getRelicTypeLabel(relic));
    }
  }
  return labels;
}

/** A stat value with its sign and unit, e.g. 2.4 → "+2.4%" or 4870 → "+4,870". */
export function formatStatValue(value: number, percent: boolean): string {
  return percent ? `+${value}%` : `+${value.toLocaleString('en-US')}`;
}

/** Star label, e.g. "3★", or "6★ (red)" for red stars, or "—" before any star. */
export function formatStars(stars: number, red: boolean): string {
  if (stars === 0) return '—';
  return red ? `${stars}★ (red)` : `${stars}★`;
}
