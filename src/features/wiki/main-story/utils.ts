import type { LoreChapter } from '../lore/types.ts';
import type { MainStoryChapter, StoryEnemy, StoryStage } from './types.ts';

/** Post grade whose post levels the game counts straight on from level 100. */
const FIRST_POST_GRADE = 2;

export function mainStoryPath(slug: string): string {
  return `/main-story/${slug}`;
}

/** A stage's chapter-stage label, e.g. "34-40". */
export function stageLabel(chapter: number, stage: number): string {
  return `${chapter}-${stage}`;
}

/**
 * An enemy's level: "100+30" past level 100, with the post grade when the post
 * level counts within a later grade (it restarts at each one), e.g. "100+30 (G4)".
 */
export function formatStoryEnemyLevel(enemy: StoryEnemy): string {
  if (enemy.level === undefined) return '—';
  if (!enemy.post_level) return String(enemy.level);
  const grade =
    enemy.post_grade && enemy.post_grade > FIRST_POST_GRADE
      ? ` (G${enemy.post_grade})`
      : '';
  return `${enemy.level}+${enemy.post_level}${grade}`;
}

export function hasLineups(stage: StoryStage): boolean {
  return stage.teams.some((team) => team.enemies?.length);
}

/** The highest team power among a chapter's published stages. */
export function peakPower(chapter: MainStoryChapter): number {
  return Math.max(
    0,
    ...chapter.stages.flatMap((stage) => stage.teams.map((team) => team.power)),
  );
}

export function matchesChapterSearch(
  chapter: MainStoryChapter,
  search: string,
): boolean {
  const query = search.trim().toLocaleLowerCase();
  if (!query) return true;
  return (
    chapter.name.toLocaleLowerCase().includes(query) ||
    String(chapter.chapter) === query
  );
}

/** Each main-story lore stage by slug, with its name and dialogue script. */
export function buildStoryStageMap(
  chapters: LoreChapter[],
): Map<string, { name: string; script?: string }> {
  const stages = new Map<string, { name: string; script?: string }>();
  for (const chapter of chapters) {
    for (const stage of chapter.stages) {
      if (!stages.has(stage.slug)) {
        stages.set(stage.slug, { name: stage.name, script: stage.script });
      }
    }
  }
  return stages;
}
