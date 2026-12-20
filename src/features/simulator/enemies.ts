/**
 * Enemy teams: a game battle (b_g.db `Copy`), named by the `battle_id` of a
 * published lineup or boss, with its monsters' stats and skills as the enemy
 * tables give them, ready for the engine. Stats follow the character model
 * (level stats times aptitude and star multiplier, raised by gear and
 * corrections), which is an estimate: the game combines them in code.
 */

import { PROPS, type EnemySide, type UnitInput } from './engine.ts';
import {
  battleSkillLoadout,
  battleSkillRow,
  heroStarSkills,
  MAX_SKILL_LEVEL,
  resolveMyth,
  type SkillLoadout,
} from './loadout.ts';
import { DEFENSE_GROWTH } from './simulator-model.ts';
import {
  fetchRows,
  indexById,
  type BattleTables,
  type HeroRow,
} from './tables.ts';

type Pairs = [number, number][];

/** A battle: its waves (`CopyEnemy` ids). */
export interface CopyRow {
  id: number;
  npc_id: number[];
}

/** A wave: `role_id_1`-`role_id_9` are grid positions, `role_id_10` its wyrm. */
export type WaveRow = { id: number } & Record<`role_id_${number}`, number>;

export interface MonsterRow {
  id: number;
  HeroId: number;
  /** A `HeroLevel` row, used when it has no Class Level. */
  HeroSelfLevelId: number;
  /** A `PostLevel` row (its Class Level), 0 for none. */
  HeroPostLevelId: number;
  /** A `HeroesStar` row. */
  StarId: number;
  /** Attributes added to its own, `[attribute, value]`. */
  AttrCorrection: Pairs;
  /** `Equipments` ids, -1 for an empty slot. */
  MonsterEquip: number[];
  /** A `MonsterSkill` row that changes its skills, or -1. */
  MonsterSkill: number;
  IsBoss: number;
  /** Its power. */
  FightScore: number;
}

/** A level's base attributes for each class, and skill levels by slot. */
export interface LevelRow {
  id: number;
  PostAttr: [number, Pairs][];
  SkillLevel: Pairs;
}

export interface StarRow {
  id: number;
  StarMag: number;
}

export interface EquipmentRow {
  id: number;
  BasicAttr: Pairs;
}

/**
 * A monster's skills where they differ from its hero's: each list that isn't
 * empty replaces the hero's (`[battle skill, level]`), `AddSkill` adds to them,
 * and `SkillStrategy` names a boss's rotation.
 */
export interface MonsterSkillRow {
  id: number;
  AddSkill: Pairs;
  GeneralAttack: number[];
  Skill: Pairs;
  TalentSkill: Pairs;
  UltraSkill: Pairs;
  SkillStrategy: number;
}

/** An enemy wyrm: a `Myths` row at a star, with corrections like a monster's. */
export interface MonsterWyrmRow {
  id: number;
  MythId: number;
  MythStar: number;
  AttrCorrection: Pairs;
}

export const ENEMY_TABLE_FILES = {
  copies: 'copy.json',
  waves: 'copy-enemy.json',
  monsters: 'monsters.json',
  heroLevels: 'hero-level.json',
  postLevels: 'post-level.json',
  stars: 'heroes-star.json',
  equipment: 'equipments.json',
  monsterSkills: 'monster-skill.json',
  monsterWyrms: 'monster-myths.json',
} as const;

interface EnemyRowTypes {
  copies: CopyRow;
  waves: WaveRow;
  monsters: MonsterRow;
  heroLevels: LevelRow;
  postLevels: LevelRow;
  stars: StarRow;
  equipment: EquipmentRow;
  monsterSkills: MonsterSkillRow;
  monsterWyrms: MonsterWyrmRow;
}

type EnemyTableName = keyof typeof ENEMY_TABLE_FILES;

export type EnemyTables = {
  [Name in EnemyTableName]: ReadonlyMap<number, EnemyRowTypes[Name]>;
};

export type RawEnemyTables = {
  [Name in EnemyTableName]: readonly EnemyRowTypes[Name][];
};

export function indexEnemyTables(raw: RawEnemyTables): EnemyTables {
  const index = <Name extends EnemyTableName>(name: Name) =>
    indexById(ENEMY_TABLE_FILES[name], raw[name]) as EnemyTables[Name];
  return {
    copies: index('copies'),
    waves: index('waves'),
    monsters: index('monsters'),
    heroLevels: index('heroLevels'),
    postLevels: index('postLevels'),
    stars: index('stars'),
    equipment: index('equipment'),
    monsterSkills: index('monsterSkills'),
    monsterWyrms: index('monsterWyrms'),
  };
}

/** Fetch the enemy tables: kept apart since monsters alone are about 15 MB. */
export async function loadEnemyTables(
  fetchJson: (path: string) => Promise<unknown>,
): Promise<EnemyTables> {
  const names = Object.keys(ENEMY_TABLE_FILES) as EnemyTableName[];
  const loaded = await Promise.all(
    names.map(
      async (name) =>
        [name, await fetchRows(fetchJson, ENEMY_TABLE_FILES[name])] as const,
    ),
  );
  return indexEnemyTables(
    Object.fromEntries(loaded) as unknown as RawEnemyTables,
  );
}

/**
 * The attributes behind each main stat: the level's base value times the
 * hero's aptitude and the star multiplier, raised by the percent attributes
 * (`x02`, `x10`), then the flat ones (`x03` gear, `x11`, `x12`), as
 * `(base * aptitude * StarMag) * (1 + percent / 100) + flat`. Penetration has
 * only its base and aptitude. The in-battle skill percent and flat attributes
 * (`x20`, `x21`, such as 321, the HP of a damage-check boss) are properties the
 * engine reads as they are.
 */
const MAIN_STATS = [
  {
    prop: PROPS.mainAttack,
    base: 101,
    aptitude: 104,
    percent: [102, 110],
    flat: [103, 111, 112],
  },
  {
    prop: PROPS.mainHp,
    base: 301,
    aptitude: 304,
    percent: [302, 310],
    flat: [303, 311, 312],
  },
  {
    prop: PROPS.mainArmor,
    base: 401,
    aptitude: 404,
    percent: [402, 410],
    flat: [403, 411, 412],
  },
  {
    prop: PROPS.mainMagicResist,
    base: 501,
    aptitude: 504,
    percent: [502, 510],
    flat: [503, 511, 512],
  },
  {
    prop: PROPS.mainPenetration,
    base: 451,
    aptitude: 454,
    percent: [],
    flat: [],
  },
] as const;

const BUILT_ATTRIBUTES = new Set<number>(
  MAIN_STATS.flatMap((stat) => [
    stat.base,
    stat.aptitude,
    ...stat.percent,
    ...stat.flat,
  ]),
);

/** Attributes summed into one map. */
function sumAttributes(...lists: readonly Pairs[]): Map<number, number> {
  const sums = new Map<number, number>();
  for (const list of lists) {
    for (const [id, value] of list) sums.set(id, (sums.get(id) ?? 0) + value);
  }
  return sums;
}

/**
 * Properties from the main stats' bases and the attributes that raise them;
 * attributes no main stat uses are passed on as properties of their own. Early
 * story monsters' corrections can take a stat below 0 ("-50%" more than once),
 * which is read as 0.
 */
function statProps(
  bases: ReadonlyMap<number, number>,
  attributes: ReadonlyMap<number, number>,
): Record<number, number> {
  const props: Record<number, number> = {
    [PROPS.defenseGrowth]: DEFENSE_GROWTH,
  };
  for (const [id, value] of attributes) {
    if (!BUILT_ATTRIBUTES.has(id)) props[id] = value;
  }
  const sum = (ids: readonly number[]) =>
    ids.reduce((total, id) => total + (attributes.get(id) ?? 0), 0);
  for (const stat of MAIN_STATS) {
    props[stat.prop] = Math.max(
      0,
      (bases.get(stat.prop) ?? 0) * (1 + sum(stat.percent) / 100) +
        sum(stat.flat),
    );
  }
  return props;
}

function levelRow(enemies: EnemyTables, monster: MonsterRow): LevelRow {
  const row =
    monster.HeroPostLevelId > 0
      ? enemies.postLevels.get(monster.HeroPostLevelId)
      : enemies.heroLevels.get(monster.HeroSelfLevelId);
  if (!row) throw new Error(`Monster ${monster.id} has no level row`);
  return row;
}

/** A monster's properties: its main stats, and the rest of its attributes. */
export function monsterStats(
  enemies: EnemyTables,
  hero: HeroRow,
  monster: MonsterRow,
): Record<number, number> {
  const level = levelRow(enemies, monster);
  const attrs = level.PostAttr.find(([cls]) => cls === hero.Post)?.[1];
  if (!attrs) {
    throw new Error(
      `Monster ${monster.id}'s level has no stats for class ${hero.Post}`,
    );
  }
  const magnitude = enemies.stars.get(monster.StarId)?.StarMag;
  if (magnitude === undefined)
    throw new Error(
      `Monster ${monster.id}'s star ${monster.StarId} is missing`,
    );
  const base = new Map(attrs);
  const aptitude = new Map(hero.AttrTalent ?? []);
  const bases = new Map<number, number>(
    MAIN_STATS.map((stat) => [
      stat.prop,
      (base.get(stat.base) ?? 0) *
        (aptitude.get(stat.aptitude) ?? 1) *
        magnitude,
    ]),
  );
  const gear = monster.MonsterEquip.filter((id) => id > 0).map((id) => {
    const row = enemies.equipment.get(id);
    if (!row) throw new Error(`Monster ${monster.id}'s gear ${id} is missing`);
    return row.BasicAttr;
  });
  return statProps(
    bases,
    sumAttributes(hero.ExtraAtt ?? [], monster.AttrCorrection, ...gear),
  );
}

/**
 * The level of a monster's own skills: the highest its level row gives any
 * skill slot. Which slot is which skill isn't in the data.
 */
function skillLevel(enemies: EnemyTables, monster: MonsterRow): number {
  const levels = levelRow(enemies, monster).SkillLevel.map(([, lv]) => lv);
  return Math.min(MAX_SKILL_LEVEL, Math.max(1, ...levels));
}

/**
 * A monster's skills: its hero's at its star (general attacks, then the star
 * row's), with each list its `MonsterSkill` row fills replacing the hero's at
 * the levels it gives, and its `AddSkill` added.
 */
export function monsterSkills(
  tables: BattleTables,
  enemies: EnemyTables,
  hero: HeroRow,
  monster: MonsterRow,
): { skills: SkillLoadout[]; strategy?: number } {
  const owner = `Monster ${monster.id}`;
  const level = skillLevel(enemies, monster);
  const starRow = heroStarSkills(tables, hero, monster.StarId);
  const override =
    monster.MonsterSkill > 0
      ? enemies.monsterSkills.get(monster.MonsterSkill)
      : undefined;
  if (monster.MonsterSkill > 0 && !override)
    throw new Error(`${owner}'s skills ${monster.MonsterSkill} are missing`);
  const atLevel = (ids: readonly number[]): Pairs =>
    ids.filter((id) => id > 0).map((id) => [id, level]);
  const either = (own: Pairs | undefined, ids: readonly number[]): Pairs =>
    own && own.length > 0 ? own : atLevel(ids);
  const pairs: Pairs = [
    ...(override?.GeneralAttack.length
      ? atLevel(override.GeneralAttack)
      : atLevel(hero.GeneralAttack)),
    ...either(override?.Skill, starRow?.Skill ?? []),
    ...either(override?.TalentSkill, [starRow?.TalentSkill ?? 0]),
    ...either(override?.UltraSkill, [starRow?.UltraSkill ?? 0]),
    ...(override?.AddSkill ?? []),
  ];
  const levels = new Map<number, number>();
  for (const [id, lv] of pairs) {
    if (id > 0 && !levels.has(id)) levels.set(id, lv);
  }
  const skills = [...levels].map(([id, lv]) =>
    battleSkillLoadout(
      battleSkillRow(tables, id, owner),
      Math.min(MAX_SKILL_LEVEL, Math.max(1, lv)),
    ),
  );
  return {
    skills,
    strategy: override?.SkillStrategy ? override.SkillStrategy : undefined,
  };
}

/** Grid positions of a wave, and the slot of its wyrm. */
const POSITIONS = 9;
const WYRM_SLOT = 10;

export interface EnemyTeam {
  side: EnemySide;
  /** Whether a boss leads it, as damage-check bosses do. */
  boss: boolean;
}

/**
 * A battle's enemies as the engine takes them: the first wave's monsters at
 * their positions (1-9, front row first, as cells 0-8), and its wyrm. Every
 * published battle has one wave. The wyrm's stats are the team's average,
 * raised by its corrections, as for the player's wyrm.
 */
export function enemyTeam(
  tables: BattleTables,
  enemies: EnemyTables,
  battleId: number,
): EnemyTeam {
  const battle = enemies.copies.get(battleId);
  if (!battle) throw new Error(`Battle ${battleId} is not in copy.json`);
  const wave = enemies.waves.get(battle.npc_id[0] ?? 0);
  if (!wave) throw new Error(`Battle ${battleId} has no wave`);
  const units: UnitInput[] = [];
  let boss = false;
  for (let position = 1; position <= POSITIONS; position += 1) {
    const monsterId = wave[`role_id_${position}`] ?? 0;
    if (monsterId <= 0) continue;
    const monster = enemies.monsters.get(monsterId);
    if (!monster)
      throw new Error(`Monster ${monsterId} is not in monsters.json`);
    const hero = tables.heroes.get(monster.HeroId);
    if (!hero) throw new Error(`Hero ${monster.HeroId} is not in heroes.json`);
    const { skills, strategy } = monsterSkills(tables, enemies, hero, monster);
    boss ||= monster.IsBoss === 1;
    units.push({
      id: `enemy ${position}`,
      stats: monsterStats(enemies, hero, monster),
      loadout: {
        slug: hero.slug ?? `hero ${hero.id}`,
        hero,
        star: monster.StarId,
        skills,
      },
      cell: position - 1,
      strategy,
    });
  }
  const wyrmRow = enemies.monsterWyrms.get(wave[`role_id_${WYRM_SLOT}`] ?? 0);
  let wyrm: UnitInput | undefined;
  if (wyrmRow) {
    const myth = tables.myths.get(wyrmRow.MythId);
    if (!myth) throw new Error(`Wyrm ${wyrmRow.MythId} is not in myths.json`);
    const average = new Map<number, number>(
      MAIN_STATS.map((stat) => [
        stat.prop,
        units.reduce((sum, unit) => sum + (unit.stats[stat.prop] ?? 0), 0) /
          Math.max(1, units.length),
      ]),
    );
    wyrm = {
      id: 'enemy wyrm',
      stats: statProps(average, sumAttributes(wyrmRow.AttrCorrection)),
      loadout: resolveMyth(
        tables,
        myth,
        myth.slug ?? `wyrm ${myth.id}`,
        wyrmRow.MythStar,
      ),
    };
  }
  return { side: { units, wyrm }, boss };
}
