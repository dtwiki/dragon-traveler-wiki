/**
 * The game battles the simulator can fight, from the wiki's lineup files: each
 * story stage, Trial boss floor, Heart Trial and boss level or event with a
 * game battle (`battle_id`).
 */

import type { HeartTrialBattleSet } from '../wiki/affection/types.ts';
import type { BattleEnemy } from '../wiki/battles/types.ts';
import { BOSS_MODE_LABEL } from '../wiki/bosses/utils.ts';
import type { Boss } from '../wiki/bosses/types.ts';
import type { MainStoryChapter } from '../wiki/main-story/types.ts';
import type { TrialBattleSet } from '../wiki/trials/types.ts';

export type OpponentKind = 'story' | 'trials' | 'heart' | 'bosses';

export const OPPONENT_KINDS: { value: OpponentKind; label: string }[] = [
  { value: 'story', label: 'Main story' },
  { value: 'trials', label: 'Trials' },
  { value: 'heart', label: 'Heart Trials' },
  { value: 'bosses', label: 'Bosses' },
];

/** The battle to fight: its kind and group (by slug), so the picker can show it. */
export interface OpponentChoice {
  kind: OpponentKind;
  group: string;
  battle: number;
}

export interface BattleOption {
  battleId: number;
  label: string;
  /** The enemies' power, as the game shows it, when known. */
  power?: number;
  /** The lineup, where the wiki has it, to name the enemies by. */
  enemies?: readonly BattleEnemy[];
  /** The boss's name, for a boss fought alone. */
  leader?: string;
}

/** A chapter, Trial, character or boss, with its battles in game order. */
export interface BattleGroup {
  slug: string;
  label: string;
  battles: BattleOption[];
}

const formatPower = (power: number) => Math.round(power).toLocaleString();

/** `label`, with the power when known. */
export const battleLabel = (option: BattleOption) =>
  option.power != null
    ? `${option.label} · power ${formatPower(option.power)}`
    : option.label;

const teamLabel = (label: string, index: number, count: number) =>
  count > 1 ? `${label}, team ${index + 1}` : label;

const enemyPower = (enemies: readonly BattleEnemy[]) =>
  enemies.reduce((total, enemy) => total + enemy.power, 0);

/** A group's battles, each battle once and only those with a game battle. */
function group(
  slug: string,
  label: string,
  battles: (Omit<BattleOption, 'battleId'> & { battleId?: number })[],
): BattleGroup[] {
  const seen = new Set<number>();
  const kept = battles.flatMap(({ battleId, ...option }) => {
    if (battleId == null || seen.has(battleId)) return [];
    seen.add(battleId);
    return [{ battleId, ...option }];
  });
  return kept.length > 0 ? [{ slug, label, battles: kept }] : [];
}

export function storyGroups(
  chapters: readonly MainStoryChapter[],
): BattleGroup[] {
  return [...chapters]
    .sort((a, b) => a.chapter - b.chapter)
    .flatMap((chapter) =>
      group(
        chapter.slug,
        `Chapter ${chapter.chapter}: ${chapter.name}`,
        chapter.stages.flatMap((stage) =>
          stage.teams.map((team, index) => ({
            battleId: team.battle_id,
            label: teamLabel(`Stage ${stage.stage}`, index, stage.teams.length),
            power: team.power,
            enemies: team.enemies,
          })),
        ),
      ),
    );
}

export function trialGroups(sets: readonly TrialBattleSet[]): BattleGroup[] {
  return sets.flatMap((set) =>
    group(
      set.slug,
      set.name,
      set.areas.flatMap((area) =>
        area.floors.flatMap((floor) =>
          floor.teams.map((team, index) => ({
            battleId: team.battle_id,
            label: teamLabel(
              `Floor ${floor.floor} (${area.name})`,
              index,
              floor.teams.length,
            ),
            power: team.power,
            enemies: team.enemies,
          })),
        ),
      ),
    ),
  );
}

export function heartTrialGroups(
  sets: readonly HeartTrialBattleSet[],
): BattleGroup[] {
  return sets.flatMap((set) =>
    group(
      set.slug,
      set.name,
      [...set.battles]
        .sort((a, b) => a.difficulty - b.difficulty)
        .map((battle) => ({
          battleId: battle.battle_id,
          label: `Difficulty ${battle.difficulty}`,
          power: enemyPower(battle.enemies),
          enemies: battle.enemies,
        })),
    ),
  );
}

/**
 * Each boss's battles: a Guild Boss's own, a Weekly Battle's levels and a Boss
 * Challenge's events. Weekly Battle slots the game hasn't opened are left out.
 */
export function bossGroups(bosses: readonly Boss[]): BattleGroup[] {
  return bosses
    .filter((boss) => !boss.upcoming)
    .flatMap((boss) =>
      group(boss.slug, `${boss.name} (${BOSS_MODE_LABEL[boss.mode]})`, [
        { battleId: boss.battle_id, label: boss.name, leader: boss.name },
        ...(boss.levels ?? []).map((level) => ({
          battleId: level.battle_id,
          label: `Level ${level.level}`,
          power: level.boss_power,
          leader: boss.name,
        })),
        ...(boss.events ?? []).map((event) => ({
          battleId: event.battle_id,
          label: event.start_date
            ? `${event.name} (${event.start_date})`
            : event.name,
          leader: boss.name,
        })),
      ]),
    );
}

/**
 * Names for an enemy team's units (ids `enemy <position>`): a character's
 * name, else the lineup's name for that position, else a lone boss's name,
 * else its position.
 */
export function enemyNames(
  units: readonly { id: string; loadout?: { slug: string } }[],
  option: BattleOption | null,
  characterName: (slug: string) => string | undefined,
): Map<string, string> {
  const lineup = new Map(
    (option?.enemies ?? []).map((enemy) => [enemy.position, enemy]),
  );
  return new Map(
    units.map((unit) => {
      const position = Number(unit.id.replace(/^enemy /, ''));
      const listed = lineup.get(position);
      const name =
        (unit.loadout ? characterName(unit.loadout.slug) : undefined) ??
        (listed?.character_slug
          ? characterName(listed.character_slug)
          : listed?.name) ??
        (units.length === 1 ? option?.leader : undefined) ??
        `Enemy at position ${position}`;
      return [unit.id, name];
    }),
  );
}
