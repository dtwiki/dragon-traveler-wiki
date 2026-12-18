import type { Gear, GearResonanceLevel, GearSet } from '../wiki/gear/types.ts';
import type { OracleScroll, Relic } from '../wiki/relics/types.ts';
import type { SharedStats } from './simulator-model.ts';

/** Bonus attribute totals by a.db `Attr` id. */
export type AttrTotals = Map<number, number>;

export const GEAR_PIECES = 6;

/**
 * The attributes each stat-screen stat reads, from a.db `AttrFormula`: flat
 * bonuses (x03, x11, and x12, which the game names "Max Attack" and so on but
 * describes as the stat itself) and percent bonuses (x02, x05, x10). Attack
 * speed is the battle's own percent property 151.
 */
const STAT_ATTRS: Record<
  Exclude<keyof SharedStats, 'penetration' | 'attackSpeed'>,
  { flat: number[]; percent: number[] }
> = {
  attack: { flat: [103, 111, 112], percent: [102, 105, 110] },
  hp: { flat: [303, 311, 312], percent: [302, 305, 310] },
  armor: { flat: [403, 411, 412], percent: [402, 405, 410] },
  magicResist: { flat: [503, 511, 512], percent: [502, 505, 510] },
};
const PENETRATION_FLAT = 461;
const ATTACK_SPEED = 151;

/** Gear and Gear Resonance name their flat stats instead of giving ids. */
const NAMED_FLAT_ATTRS: Record<string, number> = {
  ATK: 103,
  HP: 303,
  PDEF: 403,
  MDEF: 503,
};

export const EXTRA_ATTACK_PERCENT = 102;
export const EXTRA_HP_PERCENT = 302;

export function addAttr(totals: AttrTotals, attr: number, value: number) {
  totals.set(attr, (totals.get(attr) ?? 0) + value);
}

function addNamed(totals: AttrTotals, stats: Record<string, unknown>) {
  for (const [name, value] of Object.entries(stats)) {
    const attr = NAMED_FLAT_ATTRS[name];
    if (attr === undefined || typeof value !== 'number') {
      throw new Error(`Unknown gear stat ${name}`);
    }
    addAttr(totals, attr, value);
  }
}

/** Gear qualities that have pieces, highest stats first. */
export function gearQualities(gear: readonly Gear[]): string[] {
  const totals = new Map<string, number>();
  for (const piece of gear) {
    const sum = Object.values(piece.stats).reduce<number>(
      (acc, value) => acc + (typeof value === 'number' ? value : 0),
      0,
    );
    totals.set(piece.quality, Math.max(totals.get(piece.quality) ?? 0, sum));
  }
  return [...totals].sort(([, a], [, b]) => b - a).map(([quality]) => quality);
}

/**
 * Flat stats of a full set of gear at one quality. Every piece of a quality
 * and slot has the same stats, whatever its set, so the first one stands for
 * all.
 */
export function gearStats(gear: readonly Gear[], quality: string): AttrTotals {
  const totals: AttrTotals = new Map();
  const seen = new Set<string>();
  for (const piece of gear) {
    if (piece.quality !== quality || seen.has(piece.type)) continue;
    seen.add(piece.type);
    addNamed(totals, piece.stats);
  }
  return totals;
}

/** Sets with a piece at this quality, so a character could wear them. */
export function setsAtQuality(
  gear: readonly Gear[],
  sets: readonly GearSet[],
  quality: string,
): GearSet[] {
  const available = new Set(
    gear.flatMap((piece) =>
      piece.quality === quality && piece.set ? [piece.set] : [],
    ),
  );
  return sets.filter((set) => available.has(set.slug));
}

/** Pieces a choice of sets needs: each set's bonus asks for its quantity. */
export function setPieces(chosen: readonly GearSet[]): number {
  return chosen.reduce((sum, set) => sum + (set.set_bonus?.quantity ?? 0), 0);
}

export function setBonuses(chosen: readonly GearSet[]): AttrTotals {
  const totals: AttrTotals = new Map();
  for (const set of chosen) {
    for (const { attr, value } of set.set_bonus?.attrs ?? []) {
      addAttr(totals, attr, value);
    }
  }
  return totals;
}

export function resonanceStats(
  levels: readonly GearResonanceLevel[],
  level: number,
): AttrTotals {
  const totals: AttrTotals = new Map();
  const row = levels.find((entry) => entry.level === level);
  if (row) addNamed(totals, row.stats);
  return totals;
}

export interface RelicSettings {
  /** Oracle scrolls whose rooms hold all nine of their exclusive relics. */
  scrolls: readonly string[];
  categoryLevel: number;
  /** Star multiplier of the exclusive relics. */
  starMultiplier: number;
}

/**
 * Stats of every exclusive relic in the chosen rooms, which all add up for
 * every character: `base` at category level 1 plus `per_level` per level,
 * times the relic star's multiplier. Class bonuses count only for that class.
 */
export function relicStats(
  relics: readonly Relic[],
  settings: RelicSettings,
  characterClass: string,
): AttrTotals {
  const totals: AttrTotals = new Map();
  const scrolls = new Set(settings.scrolls);
  const levels = settings.categoryLevel - 1;
  for (const relic of relics) {
    if (!relic.oracle_scroll || !scrolls.has(relic.oracle_scroll.slug)) {
      continue;
    }
    const bonuses = [
      ...(relic.stats ?? []),
      ...(relic.class_bonus ?? []).filter(
        (bonus) => bonus.character_class === characterClass,
      ),
    ];
    for (const stat of bonuses) {
      if (stat.attr === undefined) {
        throw new Error(`Relic ${relic.slug} has a stat without an attribute`);
      }
      addAttr(
        totals,
        stat.attr,
        (stat.base + stat.per_level * levels) * settings.starMultiplier,
      );
    }
  }
  return totals;
}

/** The highest category level and the star levels, shared by every scroll. */
export function relicProgression(scrolls: readonly OracleScroll[]) {
  const first = scrolls[0];
  return {
    maxCategoryLevel: Math.max(
      1,
      ...(first?.category_levels ?? []).map((level) => level.level),
    ),
    starLevels: first?.star_levels ?? [],
  };
}

export function mergeAttrs(...parts: AttrTotals[]): AttrTotals {
  const totals: AttrTotals = new Map();
  for (const part of parts) {
    for (const [attr, value] of part) addAttr(totals, attr, value);
  }
  return totals;
}

/**
 * Stats with bonuses added: `(stat + flat) * (1 + percent / 100)` for each
 * stat, with every flat and every percent bonus summed. The game lists which
 * attributes feed each stat but combines them in code, so this order is an
 * assumption.
 */
export function applyBonuses(
  stats: SharedStats,
  totals: AttrTotals,
): SharedStats {
  const sum = (attrs: number[]) =>
    attrs.reduce((acc, attr) => acc + (totals.get(attr) ?? 0), 0);
  const scaled = Object.fromEntries(
    Object.entries(STAT_ATTRS).map(([key, { flat, percent }]) => [
      key,
      (stats[key as keyof typeof STAT_ATTRS] + sum(flat)) *
        (1 + sum(percent) / 100),
    ]),
  ) as Pick<SharedStats, keyof typeof STAT_ATTRS>;
  return {
    ...scaled,
    penetration: stats.penetration + (totals.get(PENETRATION_FLAT) ?? 0),
    attackSpeed: stats.attackSpeed + (totals.get(ATTACK_SPEED) ?? 0),
  };
}

export interface GearSettings {
  /** Quality of all six pieces; null for no gear. */
  quality: string | null;
  resonanceLevel: number;
  /** Gear lines and gems, which roll at random, as percent totals. */
  extraAttackPercent: number;
  extraHpPercent: number;
}

export interface BonusData {
  gear: readonly Gear[];
  sets: readonly GearSet[];
  resonance: readonly GearResonanceLevel[];
  relics: readonly Relic[];
}

/** Every gear and relic bonus a character with these sets and class gets. */
export function bonusTotals(
  data: BonusData,
  gear: GearSettings,
  relics: RelicSettings,
  chosenSets: readonly GearSet[],
  characterClass: string,
): AttrTotals {
  const extras: AttrTotals = new Map([
    [EXTRA_ATTACK_PERCENT, gear.extraAttackPercent],
    [EXTRA_HP_PERCENT, gear.extraHpPercent],
  ]);
  return mergeAttrs(
    gear.quality ? gearStats(data.gear, gear.quality) : new Map(),
    gear.quality ? setBonuses(chosenSets) : new Map(),
    resonanceStats(data.resonance, gear.resonanceLevel),
    relicStats(data.relics, relics, characterClass),
    extras,
  );
}
