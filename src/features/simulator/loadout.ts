import type { BattleSkillRow, BattleTables, HeroRow } from './tables.ts';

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
  const starRows = [...tables.heroSkills.values()]
    .filter((row) => row.BaseHero === hero.HeroSkill && row.Star <= star)
    .sort((a, b) => a.Star - b.Star);
  const starRow = starRows.at(-1);
  if (!starRow) throw new Error(`${slug} has no skills at ${star} stars`);
  const ids = [
    ...hero.GeneralAttack,
    ...starRow.Skill,
    starRow.TalentSkill,
    starRow.UltraSkill,
  ].filter((id) => id > 0);
  const skills = ids.map((id) => {
    const row = tables.battleSkills.get(id);
    if (!row)
      throw new Error(`${slug} skill ${id} is not in battle-skill.json`);
    return skillLoadout(row, levels);
  });
  return { slug, hero, star, skills };
}
