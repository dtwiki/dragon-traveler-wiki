import type { FactionSlug } from '../../../types/faction.ts';
import { FACTION_SLUGS } from '../../../types/faction.ts';
import type { Boss, BossMode } from './types.ts';

export const BOSS_MODE_ORDER: BossMode[] = [
  'weekly_battle',
  'guild_boss',
  'boss_challenge',
];

export const BOSS_MODE_LABEL: Record<BossMode, string> = {
  weekly_battle: 'Weekly Battle',
  guild_boss: 'Guild Boss',
  boss_challenge: 'Boss Challenge',
};

export function bossPath(slug: string): string {
  return `/bosses/${slug}`;
}

export function isFactionSlug(value: string | undefined): value is FactionSlug {
  return (FACTION_SLUGS as readonly string[]).includes(value ?? '');
}

/** Matches the boss, its skills and the names of its event runs. */
export function matchesBossSearch(boss: Boss, search: string): boolean {
  const query = search.trim().toLocaleLowerCase();
  if (!query) return true;
  return [
    boss.name,
    ...boss.skills.map((skill) => skill.name),
    ...(boss.events ?? []).map((event) => event.name),
  ].some((text) => text.toLocaleLowerCase().includes(query));
}

/** Dates of a Boss Challenge boss's dated runs, oldest first. */
export function datedRuns(boss: Boss): { start: string; end: string }[] {
  return (boss.events ?? []).flatMap((event) =>
    event.start_date && event.end_date
      ? [{ start: event.start_date, end: event.end_date }]
      : [],
  );
}
