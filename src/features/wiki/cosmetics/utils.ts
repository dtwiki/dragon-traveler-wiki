import type { Quality } from '../../../types/quality.ts';
import { matchesChips } from '../../../utils/chip-filters.ts';
import { compareQuality } from '../../../utils/quality.ts';
import type {
  AvatarKind,
  ChatSticker,
  ChatStickerKind,
  CollectibleBase,
  CosmeticTabId,
} from './types.ts';

export const COSMETIC_TABS: readonly {
  id: CosmeticTabId;
  label: string;
  noun: string;
}[] = [
  { id: 'avatars', label: 'Avatars', noun: 'avatar' },
  { id: 'frames', label: 'Avatar Frames', noun: 'avatar frame' },
  { id: 'titles', label: 'Titles', noun: 'title' },
  { id: 'badges', label: 'Badges', noun: 'badge' },
  { id: 'chat-bubbles', label: 'Chat Bubbles', noun: 'chat bubble' },
  { id: 'halos', label: 'Halos', noun: 'halo' },
  { id: 'stickers', label: 'Chat Stickers', noun: 'chat sticker' },
  { id: 'wallpapers', label: 'Wallpapers', noun: 'wallpaper' },
  { id: 'lobby-themes', label: 'Lobby Themes', noun: 'lobby theme' },
  { id: 'steward-skins', label: 'Steward Skins', noun: 'steward skin' },
  { id: 'guild-emblems', label: 'Guild Emblems', noun: 'guild emblem' },
];

/** The avatar every player starts with, used to preview frames. */
export const DEFAULT_AVATAR_SLUG = 'default_avatar';

export const AVATAR_KIND_ORDER: readonly AvatarKind[] = [
  'character',
  'wyrm',
  'chibi',
  'event',
  'special',
];

export const AVATAR_KIND_LABEL: Record<AvatarKind, string> = {
  character: 'Character',
  wyrm: 'Wyrm',
  chibi: 'Chibi',
  event: 'Event',
  special: 'Special',
};

export const COSMETIC_VISIBILITY_ORDER = ['In collection', 'Hidden'] as const;
export type CosmeticVisibility = (typeof COSMETIC_VISIBILITY_ORDER)[number];

export interface CosmeticFilters {
  search: string;
  qualities: Quality[];
  kinds: AvatarKind[];
  visibility: CosmeticVisibility[];
}

export const EMPTY_COSMETIC_FILTERS: CosmeticFilters = {
  search: '',
  qualities: [],
  kinds: [],
  visibility: [],
};

type FilterableCosmetic = CollectibleBase & { kind?: AvatarKind };

export function matchesCosmeticFilters(
  item: FilterableCosmetic,
  filters: CosmeticFilters,
): boolean {
  const query = filters.search.trim().toLocaleLowerCase();
  const visibility: CosmeticVisibility = item.hidden
    ? 'Hidden'
    : 'In collection';
  return (
    (!query ||
      [item.name, item.description ?? '', item.unlock ?? ''].some((text) =>
        text.toLocaleLowerCase().includes(query),
      )) &&
    (filters.qualities.length === 0 ||
      (item.quality !== undefined &&
        filters.qualities.includes(item.quality))) &&
    (filters.kinds.length === 0 ||
      (item.kind !== undefined && filters.kinds.includes(item.kind))) &&
    (filters.visibility.length === 0 || filters.visibility.includes(visibility))
  );
}

/**
 * Sorts by the chosen column. Without one it keeps the data file's order,
 * which already groups tiers of a series together.
 */
export function compareCosmetics(
  left: CollectibleBase,
  right: CollectibleBase,
  column: string | null,
  direction: 'asc' | 'desc',
): number {
  let comparison = 0;
  if (column === 'name') comparison = left.name.localeCompare(right.name);
  else if (column === 'quality') {
    comparison =
      compareQuality(left.quality, right.quality) ||
      left.name.localeCompare(right.name);
  }
  return direction === 'desc' ? -comparison : comparison;
}

export const CHAT_STICKER_KIND_ORDER: readonly ChatStickerKind[] = [
  'sticker',
  'event',
  'emoji',
];

export const CHAT_STICKER_KIND_LABEL: Record<ChatStickerKind, string> = {
  sticker: 'Stickers',
  event: 'Event stickers',
  emoji: 'Emoji',
};

export function filterChatStickers(
  items: readonly ChatSticker[],
  search: string,
  kinds: readonly ChatStickerKind[],
): ChatSticker[] {
  const query = search.trim().toLocaleLowerCase();
  return items.filter(
    (item) =>
      matchesChips(kinds, item.kind) &&
      (!query || item.name.toLocaleLowerCase().includes(query)),
  );
}

/** True when the game schedules the item for a day after `today` (YYYY-MM-DD). */
export function isUpcoming(item: CollectibleBase, today: string): boolean {
  return item.release_date != null && item.release_date > today;
}

export interface TitleTextSegment {
  text: string;
  color?: string;
}

const COLOR_TAG_RE = /<color=(#[0-9a-f]{3,8})>([\s\S]*?)<\/color>/gi;
const ANY_TAG_RE = /<[^>]*>/g;

/**
 * Splits a title label into coloured runs. Only `<color=#hex>` is honoured;
 * any other tag is dropped so the label never renders as markup.
 */
export function parseTitleText(text: string): TitleTextSegment[] {
  const segments: TitleTextSegment[] = [];
  const pushPlain = (value: string) => {
    const plain = value.replace(ANY_TAG_RE, '');
    if (plain) segments.push({ text: plain });
  };
  let lastIndex = 0;
  for (const match of text.matchAll(COLOR_TAG_RE)) {
    pushPlain(text.slice(lastIndex, match.index));
    const inner = match[2].replace(ANY_TAG_RE, '');
    if (inner) segments.push({ text: inner, color: match[1] });
    lastIndex = match.index + match[0].length;
  }
  pushPlain(text.slice(lastIndex));
  return segments;
}

export function titlePlainText(text: string): string {
  return parseTitleText(text)
    .map((segment) => segment.text)
    .join('');
}
