import type { Character, SkillType } from '@/features/characters/types';
import { PROPS, type SimulationResult, type UnitInput } from './engine.ts';
import {
  resolveCharacter,
  resolveWyrm,
  SKILL_TYPES,
  WYRM_SKILL_TYPE,
  type WyrmspellPick,
} from './loadout.ts';
import type { BattleTables, WyrmspellRow } from './tables.ts';

export const TEAM_SIZE = 6;

/** A character's stats as their stat screen shows them. */
export interface SharedStats {
  attack: number;
  hp: number;
  armor: number;
  magicResist: number;
  penetration: number;
  /** Attack speed bonus in percent. */
  attackSpeed: number;
}

/** The stat screen's stats, as inputs. */
export const STAT_FIELDS: [keyof SharedStats, string][] = [
  ['attack', 'Attack'],
  ['hp', 'Max HP'],
  ['armor', 'Armor'],
  ['magicResist', 'Magic Resist'],
  ['penetration', 'Penetration'],
  ['attackSpeed', 'Attack speed (%)'],
];

export interface DummyStats {
  hp: number;
  armor: number;
  magicResist: number;
}

export interface TeamSlot {
  slug: string;
  star: number;
  stats: SharedStats;
  /** Its grid cell, 0-8 from the front row's left, where battles place it. */
  cell?: number;
}

export const DEFAULT_SHARED_STATS: SharedStats = {
  attack: 10000,
  hp: 100000,
  armor: 0,
  magicResist: 0,
  penetration: 0,
  attackSpeed: 0,
};

export const DEFAULT_DUMMY_STATS: DummyStats = {
  hp: 10000000,
  armor: 0,
  magicResist: 0,
};

/**
 * `P_28`, "defense growth rate", sets the defense below which armor stops
 * reducing damage (`P_28 * 125`). Its in-game value is not in the data yet; with
 * the dummy's default of no armor it does not change the result.
 */
export const DEFENSE_GROWTH = 1;

export function sharedStatProps(stats: SharedStats): Record<number, number> {
  return {
    [PROPS.mainAttack]: stats.attack,
    [PROPS.mainHp]: stats.hp,
    [PROPS.mainArmor]: stats.armor,
    [PROPS.mainMagicResist]: stats.magicResist,
    [PROPS.mainPenetration]: stats.penetration,
    [PROPS.attackSpeedPercent]: stats.attackSpeed,
    [PROPS.defenseGrowth]: DEFENSE_GROWTH,
  };
}

export function dummyUnit(stats: DummyStats): UnitInput {
  return {
    id: 'dummy',
    stats: {
      [PROPS.mainHp]: stats.hp,
      [PROPS.mainArmor]: stats.armor,
      [PROPS.mainMagicResist]: stats.magicResist,
      [PROPS.defenseGrowth]: DEFENSE_GROWTH,
    },
  };
}

/** Characters' slugs that have battle data, so they can be simulated. */
export function simulatableSlugs(tables: BattleTables): Set<string> {
  const slugs = new Set<string>();
  for (const hero of tables.heroes.values()) {
    if (hero.slug) slugs.add(hero.slug);
  }
  return slugs;
}

/** Highest star with its own skill row: the most a star input needs to offer. */
export function maxStar(tables: BattleTables, slug: string): number {
  const hero = [...tables.heroes.values()].find((row) => row.slug === slug);
  if (!hero) return 1;
  let star = 1;
  for (const row of tables.heroSkills.values()) {
    if (row.BaseHero === hero.HeroSkill) star = Math.max(star, row.Star);
  }
  return star;
}

export function teamUnits(
  tables: BattleTables,
  slots: readonly TeamSlot[],
  skillLevel: number,
): UnitInput[] {
  const levels = Object.fromEntries(
    Object.values(SKILL_TYPES).map((type) => [type, skillLevel]),
  );
  return slots.map((slot) => ({
    id: slot.slug,
    ...(slot.cell != null ? { cell: slot.cell } : {}),
    stats: sharedStatProps(slot.stats),
    loadout: resolveCharacter(tables, slot.slug, slot.star, levels),
  }));
}

/** Wyrmspell slots, `MythSkillSlot` 1-4. */
export const WYRMSPELL_SLOTS = 4;

/** The team's wyrm: its star, its stat screen's stats and its wyrmspells. */
export interface WyrmSlot {
  slug: string;
  star: number;
  stats: SharedStats;
  spells: readonly WyrmspellPick[];
}

export function wyrmUnit(tables: BattleTables, wyrm: WyrmSlot): UnitInput {
  return {
    id: wyrm.slug,
    stats: sharedStatProps(wyrm.stats),
    loadout: resolveWyrm(tables, wyrm.slug, wyrm.star, wyrm.spells),
  };
}

/** Wyrms' slugs that have battle data. */
export function simulatableWyrms(tables: BattleTables): Set<string> {
  const slugs = new Set<string>();
  for (const myth of tables.myths.values()) {
    if (myth.slug) slugs.add(myth.slug);
  }
  return slugs;
}

/** Wyrmspell quality ids (`MythMagic.Quality`) and their names. */
export const WYRMSPELL_QUALITIES: Record<number, string> = {
  1: 'C',
  2: 'N',
  3: 'R',
  4: 'SR',
  5: 'SSR',
  6: 'SSR+',
  7: 'SSR EX',
  8: 'UR',
  9: 'UR+',
};

/** The wyrmspells a slot takes, by slug: those of its `MagicType`. */
export function wyrmspellsForSlot(
  tables: BattleTables,
  slotId: number,
): WyrmspellRow[] {
  const type = tables.wyrmspellSlots.get(slotId)?.MagicType;
  return [...tables.wyrmspells.values()].filter(
    (spell) => spell.slug && spell.Type === type,
  );
}

/** The stars (1-36) a wyrmspell of a quality reaches. */
export function wyrmspellStars(
  tables: BattleTables,
  quality: number,
): number[] {
  return [...tables.wyrmspellStars.values()]
    .filter((row) => row.Quality <= quality)
    .map((row) => row.id)
    .sort((a, b) => a - b);
}

/** A wyrmspell slot's pick; `quality` and `star` are null for the highest. */
export interface SpellChoice {
  slug: string | null;
  quality: number | null;
  star: number | null;
}

export interface WyrmChoice {
  slug: string | null;
  /** Null for its highest star. */
  star: number | null;
  /** Its stats as typed in, used only when `ownStats` is on. */
  stats: SharedStats;
  ownStats: boolean;
  spells: SpellChoice[];
}

/**
 * The team's average stats, the wyrm's stand-in stats. No table holds a wyrm's
 * Attack or HP: its star, level and tier rows only raise the team, and enemy
 * wyrms (`MonsterMyths.AttrCorrection`) scale a base that isn't in the data
 * either, so the game works it out in code. Averaging the team is a guess.
 */
export function averageStats(
  stats: readonly SharedStats[],
): SharedStats | null {
  if (stats.length === 0) return null;
  const mean = (key: keyof SharedStats) =>
    stats.reduce((sum, each) => sum + each[key], 0) / stats.length;
  return {
    attack: mean('attack'),
    hp: mean('hp'),
    armor: mean('armor'),
    magicResist: mean('magicResist'),
    penetration: mean('penetration'),
    attackSpeed: mean('attackSpeed'),
  };
}

const highest = (values: readonly number[]) =>
  values[values.length - 1] ?? null;

/** The qualities a wyrmspell has a skill at, lowest first. */
export function spellQualities(tables: BattleTables, slug: string): number[] {
  const row = [...tables.wyrmspells.values()].find((r) => r.slug === slug);
  return (row?.Quality ?? []).filter((q) => (row?.Skill[q - 1] ?? 0) > 0);
}

/** A slot's quality and star as they run: its pick, or the highest. */
export function resolveSpell(
  tables: BattleTables,
  choice: SpellChoice,
): { quality: number; star: number } | null {
  if (!choice.slug) return null;
  const qualities = spellQualities(tables, choice.slug);
  const quality =
    choice.quality != null && qualities.includes(choice.quality)
      ? choice.quality
      : highest(qualities);
  if (quality == null) return null;
  const stars = wyrmspellStars(tables, quality);
  const star =
    choice.star != null && stars.includes(choice.star)
      ? choice.star
      : highest(stars);
  return star == null ? null : { quality, star };
}

/** A character to place, with the rows its class may stand in. */
export interface Placement {
  key: string;
  cell?: number;
  validRows: readonly number[];
}

/**
 * Members on the grid, as a team page lays them out: those whose cell suits
 * their class keep it, and the rest take the first free cell they can stand
 * in. Past `TEAM_SIZE`, or with no cell left, a member is `dropped`.
 */
export function placeMembers(
  members: readonly Placement[],
  gridSize: number,
  columns: number,
): { cells: (string | null)[]; dropped: string[] } {
  const cells: (string | null)[] = Array(gridSize).fill(null);
  const fits = (member: Placement, cell: number) =>
    member.validRows.includes(Math.floor(cell / columns));
  const rest: Placement[] = [];
  let placed = 0;
  for (const member of members) {
    const { cell } = member;
    if (
      placed < TEAM_SIZE &&
      cell != null &&
      cell >= 0 &&
      cell < gridSize &&
      cells[cell] == null &&
      fits(member, cell)
    ) {
      cells[cell] = member.key;
      placed++;
    } else {
      rest.push(member);
    }
  }
  const dropped: string[] = [];
  for (const member of rest) {
    const free = cells.findIndex(
      (taken, cell) => taken == null && fits(member, cell),
    );
    if (placed >= TEAM_SIZE || free < 0) {
      dropped.push(member.key);
      continue;
    }
    cells[free] = member.key;
    placed++;
  }
  return { cells, dropped };
}

/**
 * How much higher `current` is than `baseline`, as a fraction (0.05 is 5%
 * more); null without a baseline to compare with. Runs compare by DPS, so a
 * longer fight doesn't read as a better team.
 */
export function relativeChange(
  current: number,
  baseline: number | undefined,
): number | null {
  if (baseline == null || baseline <= 0) return null;
  return current / baseline - 1;
}

/**
 * The team's damage so far at each step: entry `i` is everything dealt by
 * `i * stepMs`, from 0 to the fight's end (the last step may be shorter): its
 * length, or earlier when a side fell.
 */
export function cumulativeDamage(
  result: SimulationResult,
  stepMs: number,
): number[] {
  const steps = Math.ceil(result.endedAtMs / stepMs);
  const perStep: number[] = Array(steps + 1).fill(0);
  for (const hit of result.hits) {
    const step = Math.min(steps, Math.ceil(hit.time / stepMs));
    perStep[step] += hit.damage;
  }
  let total = 0;
  return perStep.map((damage) => (total += damage));
}

/** Names for a unit that isn't a character, as the wyrm. */
export interface UnitNames {
  name: string;
  /** Labels of its battle skills, by id. */
  skills: ReadonlyMap<number, string>;
}

/** Result labels for the wyrm: its skill, then each wyrmspell by name. */
export function wyrmNames(
  tables: BattleTables,
  wyrm: WyrmSlot,
  wyrmName: string,
  skillName: string | undefined,
  spellNames: ReadonlyMap<string, string>,
): UnitNames {
  const skills = new Map<number, string>();
  for (const skill of resolveWyrm(tables, wyrm.slug, wyrm.star).skills) {
    skills.set(
      skill.battleSkillId,
      skill.skillType === WYRM_SKILL_TYPE
        ? `${skillName ?? 'Wyrm skill'} (Wyrm skill)`
        : 'Basic Attack',
    );
  }
  for (const pick of wyrm.spells) {
    const spell = [...tables.wyrmspells.values()].find(
      (row) => row.slug === pick.slug,
    );
    const id = spell?.Skill[pick.quality - 1];
    if (id)
      skills.set(id, `${spellNames.get(pick.slug) ?? pick.slug} (Wyrmspell)`);
  }
  return { name: wyrmName, skills };
}

const SKILL_TYPE_NAMES: Record<number, SkillType | 'Basic Attack' | 'Talent'> =
  {
    [SKILL_TYPES.generalAttack]: 'Basic Attack',
    [SKILL_TYPES.talent]: 'Talent',
    [SKILL_TYPES.overdrive]: 'Overdrive',
    [SKILL_TYPES.ultimate]: 'Ultimate Skill',
    [SKILL_TYPES.secret]: 'Secret Skill',
    [SKILL_TYPES.special]: 'Special Skill',
  };

/** The wiki's name for a battle skill: the character's skill of that type. */
export function skillLabel(
  character: Character | undefined,
  skillType: number,
): string {
  const typeName = SKILL_TYPE_NAMES[skillType] ?? `Skill type ${skillType}`;
  if (skillType === SKILL_TYPES.talent && character?.talent) {
    return `${character.talent.name} (${typeName})`;
  }
  const skill = character?.skills.find((s) => s.type === typeName);
  return skill ? `${skill.name} (${typeName})` : typeName;
}

export interface SkillRow {
  battleSkillId: number;
  label: string;
  damage: number;
  casts: number;
}

export interface CharacterRow {
  slug: string;
  name: string;
  damage: number;
  dps: number;
  share: number;
  skills: SkillRow[];
}

export function summarize(
  result: SimulationResult,
  tables: BattleTables,
  characters: ReadonlyMap<string, Character>,
  others: ReadonlyMap<string, UnitNames> = new Map(),
): CharacterRow[] {
  const seconds = result.endedAtMs / 1000;
  return result.units
    .map((unit) => {
      const character = characters.get(unit.id);
      const named = others.get(unit.id);
      const ids = new Set(
        [
          ...Object.keys(unit.damageBySkill),
          ...Object.keys(unit.castsBySkill),
        ].map(Number),
      );
      const skills = [...ids]
        .map((id) => ({
          battleSkillId: id,
          label:
            named?.skills.get(id) ??
            skillLabel(
              character,
              tables.battleSkills.get(id)?.Skill_Type ?? -1,
            ),
          damage: unit.damageBySkill[id] ?? 0,
          casts: unit.castsBySkill[id] ?? 0,
        }))
        .sort((a, b) => b.damage - a.damage || b.casts - a.casts);
      return {
        slug: unit.id,
        name: character?.name ?? named?.name ?? unit.id,
        damage: unit.damage,
        dps: seconds > 0 ? unit.damage / seconds : 0,
        share: result.totalDamage > 0 ? unit.damage / result.totalDamage : 0,
        skills,
      };
    })
    .sort((a, b) => b.damage - a.damage);
}

const UNSUPPORTED_LABELS: [RegExp, string][] = [
  [/^passive trigger (\d+)$/, 'Passives that trigger on event $1'],
  [/^action type (\d+)$/, 'Skill effects of type $1'],
  [/^buff factor type (\d+)$/, 'Buff effects of type $1'],
  [/^target source (\d+)$/, 'Targeting by source $1'],
  [/^condition type (\d+)$/, 'Conditions of type $1'],
  [/^formula (?:scope|name) (.+)$/, 'Formula references to $1'],
  [/^buff fact Buff_(\w+)$/, 'Buff checks of kind $1'],
  [/^buff removal mode (\d+)$/, 'Buff removals of mode $1'],
  [/^stat raised outside an HP change$/, 'Stat raises meant for a single hit'],
  [
    /^control state$/,
    'Control effects (stun, launch, knockdown): the unit keeps acting',
  ],
  [
    /^passives triggering each other too deeply$/,
    'Passives setting each other off without end',
  ],
];

const OUT_OF_SCOPE_LABELS: [RegExp, string][] = [
  [
    /^fatal damage$/,
    'Effects for taking fatal damage: the dummy never fights back and the team never falls',
  ],
  [
    /^redirecting damage$/,
    'Redirecting the damage an ally takes: the dummy never hits the team',
  ],
  [
    /^switching targets$/,
    'Effects for switching targets: the team only ever has the one dummy to attack',
  ],
  [
    /^defeating a Luminary$/,
    'Defeating a Luminary or the dummy outright: both stay in the fight',
  ],
];

const describe = (
  counts: Record<string, number>,
  labels: [RegExp, string][],
): { label: string; count: number }[] =>
  Object.entries(counts)
    .map(([key, count]) => {
      const match = labels.find(([pattern]) => pattern.test(key));
      const label = match ? key.replace(match[0], match[1]) : key;
      return { label, count };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

/** What the run skipped, most frequent first, in words for the page. */
export function describeUnsupported(
  unsupported: SimulationResult['unsupported'],
): { label: string; count: number }[] {
  return describe(unsupported, UNSUPPORTED_LABELS);
}

/** What never happens in this fight by design, in words for the page. */
export function describeOutOfScope(
  outOfScope: SimulationResult['outOfScope'],
): { label: string; count: number }[] {
  return describe(outOfScope, OUT_OF_SCOPE_LABELS);
}
