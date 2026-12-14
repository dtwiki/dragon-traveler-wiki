import type { OathValue } from '@/features/wiki/oaths/types';

const STAR_TIERS = ['Purple', 'Red'];

/** A star level as the star upgrade pages name it, e.g. "Purple 3" or "Divinity 2". */
export function formatStarLevel(value: OathValue): string {
  if (value.awakening) return `Divinity ${value.awakening}`;
  if (value.stars <= 6) return `${value.stars} Star`;
  const tier = STAR_TIERS[Math.floor((value.stars - 7) / 6)];
  return tier ? `${tier} ${((value.stars - 7) % 6) + 1}` : 'Rainbow Star';
}

/** Key of a star row shared across qualities. */
export function starKey(value: OathValue): string {
  return `${value.stars}:${value.awakening ?? 0}`;
}

export function formatValueRange(min: number, max?: number): string {
  return max === undefined
    ? `${min.toLocaleString()}+`
    : `${min.toLocaleString()} – ${(max - 1).toLocaleString()}`;
}
