import type {
  BattleSkillRow,
  BattleTables,
  HeroRow,
  HeroSkillRow,
  MythRow,
} from './tables.ts';

/** `BattleSkill.Skill_Type` values of a character's skills. */
export const SKILL_TYPES = {
  generalAttack: 0,
  talent: 1,
  overdrive: 2,
  ultimate: 3,
  secret: 4,
  special: 5,
} as const;

/**
 * The game's skill text lists nine levels for each skill (`SkillDesValue`), so
 * nine is the highest level; how Class Level and stars add up to it is not in the
 * data, so the level of each skill type is an input.
 */
export const MAX_SKILL_LEVEL = 9;

/** Level of each `Skill_Type`; types left out are level 1. */
export type SkillLevels = Partial<Record<number, number>>;

export interface SkillLoadout {
  battleSkillId: number;
  skillType: number;
  level: number;
  /** ASkill ids: the skill's own actives, then its ultimate if it has one. */
  activeSkillIds: number[];
  passiveSkillIds: number[];
}

export interface CharacterLoadout {
  slug: string;
  hero: HeroRow;
  star: number;
  skills: SkillLoadout[];
}

export function maxSkillLevels(): SkillLevels {
  return Object.fromEntries(
    Object.values(SKILL_TYPES).map((type) => [type, MAX_SKILL_LEVEL]),
  );
}

function skillLoadout(row: BattleSkillRow, levels: SkillLevels): SkillLoadout {
  return battleSkillLoadout(
    row,
    Math.min(
      MAX_SKILL_LEVEL,
      Math.max(1, Math.trunc(levels[row.Skill_Type] ?? 1)),
    ),
  );
}

/** A battle skill at a level, such as a summon's skill at its summoner's. */
export function battleSkillLoadout(
  row: BattleSkillRow,
  level: number,
): SkillLoadout {
  return {
    battleSkillId: row.id,
    skillType: row.Skill_Type,
    level,
    activeSkillIds: [...row.askill_id, row.ultraskill_id].filter(
      (id) => id > 0,
    ),
    passiveSkillIds: row.pskill_id.filter((id) => id > 0),
  };
}

/** A hero's skills at a star: the highest `HeroesSkill` row at or below it. */
export function heroStarSkills(
  tables: BattleTables,
  hero: HeroRow,
  star: number,
): HeroSkillRow | undefined {
  return [...tables.heroSkills.values()]
    .filter((row) => row.BaseHero === hero.HeroSkill && row.Star <= star)
    .sort((a, b) => a.Star - b.Star)
    .at(-1);
}

/** A battle skill row by id, or an error naming whose skill it is. */
export function battleSkillRow(
  tables: BattleTables,
  id: number,
  owner: string,
): BattleSkillRow {
  const row = tables.battleSkills.get(id);
  if (!row) throw new Error(`${owner} skill ${id} is not in battle-skill.json`);
  return row;
}

/**
 * A character's battle skills at a star: its general attacks, then the skills
 * of the highest `HeroesSkill` row at or below that star.
 */
export function resolveCharacter(
  tables: BattleTables,
  slug: string,
  star: number,
  levels: SkillLevels = {},
): CharacterLoadout {
  const hero = [...tables.heroes.values()].find((row) => row.slug === slug);
  if (!hero) throw new Error(`No battle data for character ${slug}`);
  const starRow = heroStarSkills(tables, hero, star);
  if (!starRow) throw new Error(`${slug} has no skills at ${star} stars`);
  const ids = [
    ...hero.GeneralAttack,
    ...starRow.Skill,
    starRow.TalentSkill,
    starRow.UltraSkill,
  ].filter((id) => id > 0);
  const skills = ids.map((id) =>
    skillLoadout(battleSkillRow(tables, id, slug), levels),
  );
  return { slug, hero, star, skills };
}

/** `BattleSkill.Skill_Type` of a wyrm's own skills. */
export const WYRM_SKILL_TYPE = 6;

export interface WyrmLoadout {
  slug: string;
  hero: MythRow;
  star: number;
  skills: SkillLoadout[];
}

/** A wyrmspell in a slot: its quality id and its star (1-36). */
export interface WyrmspellPick {
  slug: string;
  quality: number;
  star: number;
}

/** A wyrm's highest star: the last of its `MythsSkill` rows (6, 12 or 18). */
export function maxWyrmStar(tables: BattleTables, slug: string): number {
  const myth = [...tables.myths.values()].find((row) => row.slug === slug);
  let star = 1;
  for (const row of tables.mythSkills.values()) {
    if (myth && row.BaseMyth === myth.MythSkill)
      star = Math.max(star, row.Star);
  }
  return star;
}

/**
 * A wyrm's battle skills at a star, with its wyrmspells. Its skills are at the
 * level of its star: their formulas count stars across all three phases, as a
 * Final Phase wyrm's `(Lv-13)` starts from its first star, the 13th.
 * A wyrmspell's skill is the one for its quality, at the `SkillLevel` its star
 * gives.
 */
export function resolveWyrm(
  tables: BattleTables,
  slug: string,
  star: number,
  spells: readonly WyrmspellPick[] = [],
): WyrmLoadout {
  const myth = [...tables.myths.values()].find((row) => row.slug === slug);
  if (!myth) throw new Error(`No battle data for wyrm ${slug}`);
  return resolveMyth(tables, myth, slug, star, spells);
}

/** A wyrm's battle skills from its `Myths` row, as `resolveWyrm` has them. */
export function resolveMyth(
  tables: BattleTables,
  myth: MythRow,
  slug: string,
  star: number,
  spells: readonly WyrmspellPick[] = [],
): WyrmLoadout {
  const starRow = [...tables.mythSkills.values()]
    .filter((row) => row.BaseMyth === myth.MythSkill && row.Star <= star)
    .sort((a, b) => a.Star - b.Star)
    .at(-1);
  if (!starRow) throw new Error(`${slug} has no skills at ${star} stars`);
  const skills = [...myth.GeneralAttack, ...starRow.Skill, starRow.TalentSkill]
    .filter((id) => id > 0)
    .map((id) => battleSkillLoadout(battleSkillRow(tables, id, slug), star));
  for (const pick of spells) {
    const spell = [...tables.wyrmspells.values()].find(
      (row) => row.slug === pick.slug,
    );
    if (!spell) throw new Error(`No battle data for wyrmspell ${pick.slug}`);
    const id = spell.Skill[pick.quality - 1] ?? 0;
    if (id <= 0)
      throw new Error(`${pick.slug} has no skill at quality ${pick.quality}`);
    const level = tables.wyrmspellStars.get(pick.star)?.SkillLevel;
    if (level == null)
      throw new Error(`Wyrmspell star ${pick.star} is not in the data`);
    skills.push(
      battleSkillLoadout(battleSkillRow(tables, id, pick.slug), level),
    );
  }
  return { slug, hero: myth, star, skills };
}
