import { buildStarLevels } from '../wiki/star-levels/star-levels.ts';
import type { StarTierData } from '../wiki/star-levels/types.ts';
import type { SharedStats } from './simulator-model.ts';

/** Base stats per stat-screen field, as the mined stat files name them. */
interface BaseStats {
  attack: number;
  hp: number;
  pdef: number;
  mdef: number;
}

export interface ClassLevelRow extends BaseStats {
  step: number;
  grade: number;
  level: number;
  penetration: number;
}

export interface PeakLevelRow extends BaseStats {
  level: number;
  step: number;
}

export interface CharacterStatsRow {
  slug: string;
  class: string;
  aptitude: BaseStats & { penetration: number };
}

interface StarTierRow extends StarTierData {
  levels: (StarTierData['levels'][number] & {
    stat_multiplier?: number | null;
  })[];
}

export interface StarOption {
  /** The star number battle data uses: `HeroesStar.id`, so 5 is 5 Star. */
  star: number;
  label: string;
  multiplier: number;
  /** False for Divinity levels, which keep the multiplier before them. */
  ownMultiplier: boolean;
}

export interface StatTables {
  /** Each class's levels by step, keyed by class slug. */
  classes: Map<string, ClassLevelRow[]>;
  /** The first step of each Peak level: the bonus on reaching it. */
  peakLevels: PeakLevelRow[];
  characters: Map<string, CharacterStatsRow>;
  stars: StarOption[];
}

export interface LevelSettings {
  grade: number;
  level: number;
  peakLevel: number;
}

export const STAT_FILES = {
  classes: 'class-stats.json',
  peakLevels: 'class-peak-levels.json',
  characters: 'character-stats.json',
  stars: 'star-levels.json',
} as const;

export function statFilePath(file: string): string {
  return `data/global/${file}`;
}

/**
 * Star options in order, numbered as battle data numbers them. The star
 * tiers list every star from the one a character starts at, so the first
 * level's star is the first number and each later level is one more; this
 * puts the Rainbow Star at 19 and Divinity 1 at 20, the highest star with
 * its own skill rows. Divinity levels have no multiplier of their own and
 * keep the one before them.
 */
export function starOptions(tiers: readonly StarTierRow[]): StarOption[] {
  const labels = buildStarLevels([...tiers]);
  const entries = tiers.flatMap((tier) => tier.levels);
  const first = entries[0]?.stars ?? 1;
  let multiplier = 1;
  return entries.map((entry, index) => {
    const own = entry.stat_multiplier != null;
    if (own) multiplier = entry.stat_multiplier as number;
    return {
      star: first + index,
      label: labels[index].label,
      multiplier,
      ownMultiplier: own,
    };
  });
}

/**
 * Stars worth offering for a character: every star with its own multiplier,
 * and past those only up to the highest star with its own skill rows.
 */
export function starChoices(
  stars: readonly StarOption[],
  skillTop: number,
): StarOption[] {
  const statTop = Math.max(
    0,
    ...stars.filter((s) => s.ownMultiplier).map((s) => s.star),
  );
  return stars.filter((s) => s.star <= Math.max(statTop, skillTop));
}

/** Highest level of each Class Level grade, in grade order. */
export function classGrades(
  tables: StatTables,
): { grade: number; maxLevel: number }[] {
  const rows = tables.classes.values().next().value ?? [];
  const grades = new Map<number, number>();
  for (const row of rows) {
    grades.set(row.grade, Math.max(grades.get(row.grade) ?? 0, row.level));
  }
  return [...grades]
    .sort(([a], [b]) => a - b)
    .map(([grade, maxLevel]) => ({ grade, maxLevel }));
}

export function maxLevelSettings(tables: StatTables): LevelSettings {
  const grades = classGrades(tables);
  const top = grades[grades.length - 1];
  return {
    grade: top?.grade ?? 1,
    level: top?.maxLevel ?? 1,
    peakLevel: tables.peakLevels[0]?.level ?? 0,
  };
}

/** Peak levels only count once Class Level reaches its last step. */
export function isClassLevelMaxed(
  tables: StatTables,
  settings: LevelSettings,
): boolean {
  const top = maxLevelSettings(tables);
  return settings.grade === top.grade && settings.level === top.level;
}

/**
 * A character's stats before gear and other bonuses: the class's Class Level
 * stats plus the Peak level bonus, both base attributes (101, 301, ...), times
 * the character's aptitude and star multiplier. The game names which
 * attributes feed each stat but combines them in code, so the product is an
 * assumption; it leaves out every bonus the stat files don't cover.
 */
export function presetStats(
  tables: StatTables,
  slug: string,
  star: number,
  settings: LevelSettings,
): SharedStats {
  const character = tables.characters.get(slug);
  if (!character) throw new Error(`No stat data for ${slug}`);
  const base = tables.classes
    .get(character.class)
    ?.find(
      (row) => row.grade === settings.grade && row.level === settings.level,
    );
  if (!base) {
    throw new Error(
      `No ${character.class} stats at Class Level grade ${settings.grade} level ${settings.level}`,
    );
  }
  const peak = isClassLevelMaxed(tables, settings)
    ? tables.peakLevels.find((row) => row.level === settings.peakLevel)
    : undefined;
  const option = tables.stars.find((s) => s.star === star);
  if (!option) throw new Error(`No star multiplier for star ${star}`);
  const scale = (key: keyof BaseStats) =>
    (base[key] + (peak?.[key] ?? 0)) *
    character.aptitude[key] *
    option.multiplier;
  return {
    attack: scale('attack'),
    hp: scale('hp'),
    armor: scale('pdef'),
    magicResist: scale('mdef'),
    penetration:
      base.penetration * character.aptitude.penetration * option.multiplier,
    attackSpeed: 0,
  };
}

function rows(file: string, data: unknown): Record<string, unknown>[] {
  if (
    !Array.isArray(data) ||
    !data.every((row) => typeof row === 'object' && row !== null)
  ) {
    throw new Error(`${file} is not a list of objects`);
  }
  return data as Record<string, unknown>[];
}

function levelsOf<T>(file: string, entry: Record<string, unknown>): T[] {
  if (!Array.isArray(entry.levels)) {
    throw new Error(`${file} entry ${String(entry.slug)} has no levels`);
  }
  return entry.levels as T[];
}

export async function loadStatTables(
  fetchJson: (path: string) => Promise<unknown>,
): Promise<StatTables> {
  const [classes, peakLevels, characters, stars] = await Promise.all(
    Object.values(STAT_FILES).map(async (file) =>
      rows(file, await fetchJson(statFilePath(file))),
    ),
  );
  const firstSteps = new Map<number, PeakLevelRow>();
  for (const tier of peakLevels) {
    for (const row of levelsOf<PeakLevelRow>(STAT_FILES.peakLevels, tier)) {
      const known = firstSteps.get(row.level);
      if (!known || row.step < known.step) firstSteps.set(row.level, row);
    }
  }
  return {
    classes: new Map(
      classes.map((entry) => [
        String(entry.slug),
        levelsOf<ClassLevelRow>(STAT_FILES.classes, entry),
      ]),
    ),
    peakLevels: [...firstSteps.values()].sort((a, b) => a.level - b.level),
    characters: new Map(
      (characters as unknown as CharacterStatsRow[]).map((row) => [
        row.slug,
        row,
      ]),
    ),
    stars: starOptions(stars as unknown as StarTierRow[]),
  };
}
