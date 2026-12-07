import type {
  LoreChapter,
  LoreChapterKind,
  LoreDate,
  LoreGlossaryCategory,
  LoreTabId,
  ScriptLine,
} from './types.ts';

export const LORE_TABS: readonly { id: LoreTabId; label: string }[] = [
  { id: 'story', label: 'Story' },
  { id: 'glossary', label: 'Glossary' },
  { id: 'dates', label: 'Dates' },
  { id: 'letters', label: 'Letters' },
];

export const CHAPTER_KIND_LABEL: Record<LoreChapterKind, string> = {
  main: 'Main story',
  side: 'Side stories',
};

export const GLOSSARY_CATEGORY_ORDER: readonly LoreGlossaryCategory[] = [
  'lore',
  'item',
  'ring',
];

export const GLOSSARY_CATEGORY_LABEL: Record<LoreGlossaryCategory, string> = {
  lore: 'Lore',
  item: 'Items',
  ring: 'Rings of Power',
};

export const DATE_TIER_LABEL: Record<number, string> = {
  1: 'Date I',
  2: 'Date II',
  3: 'Special date',
};

/** What the game shows in place of `{0}`, the player's chosen name. */
export const PLAYER_NAME = '[Player]';

export function withPlayerName(text: string): string {
  return text.replaceAll('{0}', PLAYER_NAME);
}

/** Case-insensitive match of every search word against any of the fields. */
export function matchesLoreSearch(
  query: string,
  ...fields: (string | undefined)[]
): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fields.filter(Boolean).join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
}

/** Spoken lines in a script, counting each choice's branch lines. */
export function countScriptLines(lines: ScriptLine[]): number {
  return lines.reduce(
    (total, line) =>
      total +
      (line.choices
        ? line.choices.reduce(
            (sum, choice) => sum + 1 + countScriptLines(choice.lines ?? []),
            0,
          )
        : 1),
    0,
  );
}

export interface ScriptSource {
  /** The stage or date the script belongs to. */
  name: string;
  kind: 'story' | 'date';
  /** Chapter name for stages, character slug for dates. */
  group?: string;
  groupSlug?: string;
  script: string;
}

/** Every script in reading order: stages by chapter, then dates. */
export function scriptSources(
  chapters: LoreChapter[],
  dates: LoreDate[],
): ScriptSource[] {
  return [
    ...chapters.flatMap((chapter) =>
      chapter.stages.flatMap((stage) =>
        stage.script
          ? [
              {
                name: stage.name,
                kind: 'story' as const,
                group: chapter.name,
                groupSlug: chapter.slug,
                script: stage.script,
              },
            ]
          : [],
      ),
    ),
    ...dates.flatMap((date) =>
      date.script
        ? [
            {
              name: date.name,
              kind: 'date' as const,
              groupSlug: date.character_slug,
              script: date.script,
            },
          ]
        : [],
    ),
  ];
}
