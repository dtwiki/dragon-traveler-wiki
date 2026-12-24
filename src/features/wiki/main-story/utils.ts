import type { LoreChapter } from '../lore/types.ts';
import type {
  IdleDrop,
  MainStoryChapter,
  StageReward,
  StoryStage,
} from './types.ts';

export function mainStoryPath(slug: string): string {
  return `/main-story/${slug}`;
}

/** A stage's chapter-stage label, e.g. "34-40". */
export function stageLabel(chapter: number, stage: number): string {
  return `${chapter}-${stage}`;
}

/** A chapter-wide range, e.g. "25–29", or one number when it does not change. */
export function formatRange(min: number, max: number): string {
  return min === max
    ? min.toLocaleString('en-US')
    : `${min.toLocaleString('en-US')}–${max.toLocaleString('en-US')}`;
}

/** A plain gear drop's label, e.g. "C gear" or "SR gear ★2". */
export function gearDropLabel(drop: IdleDrop): string {
  const stars = drop.star ? ` ★${drop.star}` : '';
  return `${drop.gear_quality} gear${stars}`;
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

export type StageRewardLink =
  | { kind: 'resource'; slug: string }
  | { kind: 'wyrmspell'; slug: string }
  | { kind: 'treasure'; artifactSlug: string; treasureSlug: string };

/** The entry a stage reward links to, or null for a shape this wiki does not know. */
export function stageRewardLink(reward: StageReward): StageRewardLink | null {
  if ('resource_slug' in reward) {
    return { kind: 'resource', slug: reward.resource_slug };
  }
  if (reward.wyrmspell_slug) {
    return { kind: 'wyrmspell', slug: reward.wyrmspell_slug };
  }
  if (reward.artifact_slug && reward.treasure_slug) {
    return {
      kind: 'treasure',
      artifactSlug: reward.artifact_slug,
      treasureSlug: reward.treasure_slug,
    };
  }
  return null;
}
