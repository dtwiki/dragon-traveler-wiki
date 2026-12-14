import type {
  AffectionGift,
  AffectionLevel,
} from '@/features/wiki/affection/types';
import type { FactionSlug } from '@/types/faction';

/** Where a running affection total sits on the level table. */
export interface LevelPosition {
  level: number;
  /** Points earned past the start of `level`. */
  pointsIntoLevel: number;
  /** Points still needed for the next level; `null` at the max level. */
  pointsToNext: number | null;
  /** Points beyond what the max level needs; they count for nothing. */
  overflow: number;
}

export interface AffectionPlanInput {
  currentLevel: number;
  pointsIntoLevel: number;
  targetLevel: number;
  /** Affection points from the gifts the player owns. */
  ownedPoints: number;
}

export interface AffectionPlan {
  currentTotal: number;
  targetTotal: number;
  /** Points from the current position to the target level. */
  needed: number;
  ownedPoints: number;
  /** Where the owned gifts take the character. */
  reached: LevelPosition;
  /** Points still missing after the owned gifts. */
  remaining: number;
  /** Owned points left over once the target is reached. */
  surplus: number;
}

/** Gifts worth the same points, with how many of them cover a gap. */
export interface GiftTier {
  points: number;
  gifts: AffectionGift[];
  needed: number;
}

export function sortLevels(levels: AffectionLevel[]): AffectionLevel[] {
  return [...levels].sort((a, b) => a.level - b.level);
}

/** The most points a character can hold inside `level` before levelling up. */
export function maxPointsIntoLevel(
  levels: AffectionLevel[],
  level: number,
): number {
  const sorted = sortLevels(levels);
  const index = sorted.findIndex((entry) => entry.level === level);
  const next = sorted[index + 1];
  if (index < 0 || !next) return 0;
  return Math.max(0, next.points - sorted[index].points - 1);
}

/** Cumulative affection for a level plus the points earned inside it. */
export function totalPoints(
  levels: AffectionLevel[],
  level: number,
  pointsIntoLevel = 0,
): number {
  const entry = levels.find((candidate) => candidate.level === level);
  if (!entry) return 0;
  const partial = Math.min(
    Math.max(0, Math.floor(pointsIntoLevel)),
    maxPointsIntoLevel(levels, level),
  );
  return entry.points + partial;
}

export function levelAtPoints(
  levels: AffectionLevel[],
  total: number,
): LevelPosition {
  const sorted = sortLevels(levels);
  if (sorted.length === 0) {
    return { level: 0, pointsIntoLevel: 0, pointsToNext: null, overflow: 0 };
  }
  let index = 0;
  while (index + 1 < sorted.length && sorted[index + 1].points <= total) {
    index += 1;
  }
  const current = sorted[index];
  const next = sorted[index + 1];
  const pointsIntoLevel = Math.max(0, total - current.points);
  if (!next) {
    return {
      level: current.level,
      pointsIntoLevel: 0,
      pointsToNext: null,
      overflow: pointsIntoLevel,
    };
  }
  return {
    level: current.level,
    pointsIntoLevel,
    pointsToNext: next.points - current.points - pointsIntoLevel,
    overflow: 0,
  };
}

/** Total base points of the gifts owned; `counts` is keyed by gift slug. */
export function giftPoints(
  gifts: AffectionGift[],
  counts: Readonly<Record<string, number>>,
): number {
  return gifts.reduce(
    (sum, gift) =>
      sum + gift.points * Math.max(0, Math.floor(counts[gift.slug] ?? 0)),
    0,
  );
}

/** `null` when the target is not above the current level. */
export function planAffection(
  levels: AffectionLevel[],
  input: AffectionPlanInput,
): AffectionPlan | null {
  const hasLevel = (level: number) =>
    levels.some((entry) => entry.level === level);
  if (
    !hasLevel(input.currentLevel) ||
    !hasLevel(input.targetLevel) ||
    input.targetLevel <= input.currentLevel
  ) {
    return null;
  }
  const currentTotal = totalPoints(
    levels,
    input.currentLevel,
    input.pointsIntoLevel,
  );
  const targetTotal = totalPoints(levels, input.targetLevel);
  const needed = Math.max(0, targetTotal - currentTotal);
  const ownedPoints = Math.max(0, input.ownedPoints);
  return {
    currentTotal,
    targetTotal,
    needed,
    ownedPoints,
    reached: levelAtPoints(levels, currentTotal + ownedPoints),
    remaining: Math.max(0, needed - ownedPoints),
    surplus: Math.max(0, ownedPoints - needed),
  };
}

/** Gift tiers from the most points to the fewest, each with the count that covers `gap`. */
export function giftsToClose(gifts: AffectionGift[], gap: number): GiftTier[] {
  const byPoints = new Map<number, AffectionGift[]>();
  for (const gift of gifts) {
    if (gift.points <= 0) continue;
    byPoints.set(gift.points, [...(byPoints.get(gift.points) ?? []), gift]);
  }
  return [...byPoints.entries()]
    .sort(([a], [b]) => b - a)
    .map(([points, tierGifts]) => ({
      points,
      gifts: tierGifts,
      needed: gap > 0 ? Math.ceil(gap / points) : 0,
    }));
}

export function isFavouriteGift(
  gift: AffectionGift,
  factions: readonly FactionSlug[],
): boolean {
  return gift.faction_slug != null && factions.includes(gift.faction_slug);
}
