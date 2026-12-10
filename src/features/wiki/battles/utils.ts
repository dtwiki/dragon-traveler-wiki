import type { BattleEnemy } from './types.ts';

/** Post grade whose post levels the game counts straight on from level 100. */
const FIRST_POST_GRADE = 2;

/**
 * An enemy's level: "100+30" past level 100, with the post grade when the post
 * level counts within a later grade (it restarts at each one), e.g. "100+30 (G4)".
 */
export function formatEnemyLevel(enemy: BattleEnemy): string {
  if (enemy.level === undefined) return '—';
  if (!enemy.post_level) return String(enemy.level);
  const grade =
    enemy.post_grade && enemy.post_grade > FIRST_POST_GRADE
      ? ` (G${enemy.post_grade})`
      : '';
  return `${enemy.level}+${enemy.post_level}${grade}`;
}

/** Portrait sprite of a monster enemy; characters use their own portraits. */
export function monsterIcon(enemy: BattleEnemy): string | undefined {
  return enemy.character_slug ? undefined : enemy.icon;
}
