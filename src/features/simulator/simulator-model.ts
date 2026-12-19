import type { Character, SkillType } from '@/features/characters/types';
import { PROPS, type SimulationResult, type UnitInput } from './engine.ts';
import { resolveCharacter, SKILL_TYPES } from './loadout.ts';
import type { BattleTables } from './tables.ts';

export const TEAM_SIZE = 5;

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

export interface DummyStats {
  hp: number;
  armor: number;
  magicResist: number;
}

export interface TeamSlot {
  slug: string;
  star: number;
  stats: SharedStats;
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
const DEFENSE_GROWTH = 1;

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
    stats: sharedStatProps(slot.stats),
    loadout: resolveCharacter(tables, slot.slug, slot.star, levels),
  }));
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
): CharacterRow[] {
  const seconds = result.durationMs / 1000;
  return result.units
    .map((unit) => {
      const character = characters.get(unit.id);
      const ids = new Set(
        [
          ...Object.keys(unit.damageBySkill),
          ...Object.keys(unit.castsBySkill),
        ].map(Number),
      );
      const skills = [...ids]
        .map((id) => ({
          battleSkillId: id,
          label: skillLabel(
            character,
            tables.battleSkills.get(id)?.Skill_Type ?? -1,
          ),
          damage: unit.damageBySkill[id] ?? 0,
          casts: unit.castsBySkill[id] ?? 0,
        }))
        .sort((a, b) => b.damage - a.damage || b.casts - a.casts);
      return {
        slug: unit.id,
        name: character?.name ?? unit.id,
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
