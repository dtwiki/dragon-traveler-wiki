import {
  getArtifactIcon,
  getAvatarFrameLayers,
  getBossPortrait,
  getAvatarIcon,
  getChatBubbleImage,
  getChatStickerImage,
  getGuildEmblemImage,
  getLobbyThemeImage,
  getStewardSkinImage,
  getWallpaperImage,
  getGearIcon,
  getHaloImage,
  getHowlkinIcon,
  getLoreGlossaryImage,
  getNoblePhantasmIcon,
  getProfileBadgeImage,
  getRelicIcon,
  getResourceIcon,
  getStatusEffectIcon,
  getSubclassIcon,
  getTitleLayers,
  getWyrmPortrait,
  getWyrmspellIcon,
} from '@/assets';
import { normalizeContentType } from '@/constants/content-types';
import type { CosmeticTabId } from '@/features/wiki/cosmetics/types';
import { COSMETIC_TABS } from '@/features/wiki/cosmetics/utils';
import type { LoreTabId } from '@/features/wiki/lore/types';
import { BOSS_MODE_LABEL, bossPath } from '@/features/wiki/bosses/utils';
import { mainStoryPath } from '@/features/wiki/main-story/utils';
import { getRelicTypeLabel } from '@/features/wiki/relics/utils';
import type { SearchDataContextValue } from '@/contexts/search-data';
import {
  buildCharacterByIdentityMap,
  getCharacterRoutePath,
} from '@/features/characters/utils/character-route';
import { FACTION_SLUG_TO_NAME } from '@/types/faction';
import { isCodeActive } from '@/utils';
import { toEntitySlug } from '@/utils/entity-slug';
import { getTeamRoutePath } from '@/features/teams/utils/team-route';
import { getDisplayAuthor } from '@/features/community/display-author';
import { getTierListRoutePath } from '@/features/tier-list/utils/tier-list-route';
import { isGameEventActive } from '@/utils/event-utils';
import { isTwOnly, type RegionScoped } from '@/utils/region';
import Fuse, { type IFuseOptions } from 'fuse.js';
import type { IconType } from 'react-icons';
import {
  IoBookOutline,
  IoCalendarOutline,
  IoHeartOutline,
  IoCubeOutline,
  IoDiamondOutline,
  IoDocumentTextOutline,
  IoFlameOutline,
  IoFlashOutline,
  IoGridOutline,
  IoMapOutline,
  IoPawOutline,
  IoPeopleOutline,
  IoPersonOutline,
  IoShieldOutline,
  IoSparklesOutline,
} from 'react-icons/io5';
import { addLinkedCharacterNames } from './noble-phantasm-search';
import { SEARCH_PAGES } from './search-pages';
import { rankAndLimitSearchResults } from './search-ranking';

export type SearchResultType =
  | 'artifact'
  | 'boss'
  | 'character'
  | 'code'
  | 'cosmetic'
  | 'event'
  | 'gear'
  | 'howlkin'
  | 'lore'
  | 'main-story'
  | 'noble-phantasm'
  | 'page'
  | 'relic'
  | 'resource'
  | 'status-effect'
  | 'subclass'
  | 'team'
  | 'tier-list'
  | 'useful-link'
  | 'wyrm'
  | 'wyrmspell';

export interface SearchResult {
  type: SearchResultType;
  title: string;
  subtitle?: string;
  path: string;
  icon: IconType | string;
  color: string;
  /** False for entries that are not on the global server yet. */
  isGlobal?: boolean | null;
  /** Announced global release date of a TW/CN-only entry. */
  globalReleaseDate?: string | null;
}

interface SearchAdapter {
  search(query: string): SearchResult[];
}

export const SEARCH_CATEGORY_LABELS: Record<SearchResultType, string> = {
  artifact: 'Artifacts',
  boss: 'Bosses',
  character: 'Characters',
  code: 'Codes',
  cosmetic: 'Cosmetics',
  event: 'Events',
  gear: 'Gear',
  howlkin: 'Howlkins',
  lore: 'Lore',
  'main-story': 'Main Story',
  'noble-phantasm': 'Noble Phantasms',
  page: 'Pages',
  relic: 'Relics',
  resource: 'Resources',
  'status-effect': 'Status Effects',
  subclass: 'Subclasses',
  team: 'Teams',
  'tier-list': 'Tier Lists',
  'useful-link': 'Useful Links',
  wyrm: 'Wyrms',
  wyrmspell: 'Wyrmspells',
};

export const MAX_SEARCH_RESULTS = 30;

function searchPath(
  path: string,
  query: string,
  params?: Record<string, string>,
) {
  const searchParams = new URLSearchParams({ ...params, search: query });
  return `${path}?${searchParams.toString()}`;
}

function createSearchAdapter<T>(
  items: readonly T[],
  options: IFuseOptions<T>,
  limit: number,
  toResult: (item: T) => SearchResult,
): SearchAdapter | null {
  if (items.length === 0) return null;

  const index = new Fuse([...items], options);
  return {
    search: (query) =>
      index
        .search(query)
        .slice(0, limit)
        .map(({ item }) => {
          const result = toResult(item);
          return isTwOnly(item as RegionScoped)
            ? { isGlobal: false, ...result }
            : result;
        }),
  };
}

const COSMETIC_SEARCH_IMAGE: Record<CosmeticTabId, (slug: string) => string> = {
  avatars: getAvatarIcon,
  frames: (slug) => getAvatarFrameLayers(slug).back,
  titles: (slug) => getTitleLayers(slug).icon,
  badges: getProfileBadgeImage,
  'chat-bubbles': getChatBubbleImage,
  halos: getHaloImage,
  stickers: getChatStickerImage,
  wallpapers: getWallpaperImage,
  'lobby-themes': getLobbyThemeImage,
  'steward-skins': getStewardSkinImage,
  'guild-emblems': getGuildEmblemImage,
};

const COSMETIC_NOUN = Object.fromEntries(
  COSMETIC_TABS.map((tab) => [tab.id, tab.noun]),
) as Record<CosmeticTabId, string>;

const LORE_SUBTITLE: Record<LoreTabId, string> = {
  story: 'Story',
  glossary: 'Glossary entry',
  dates: 'Date story',
  letters: 'Letter',
};

/** Chapters and glossary entries have art; stages and most dates do not. */
function loreSearchIcon(tab: LoreTabId, slug: string): string | IconType {
  if (tab === 'glossary') return getLoreGlossaryImage(slug);
  if (tab === 'dates') return IoHeartOutline;
  return IoBookOutline;
}

const PAGE_ADAPTER = createSearchAdapter(
  SEARCH_PAGES,
  { keys: ['title', 'keywords'], threshold: 0.4 },
  3,
  (page) => ({
    type: 'page',
    title: page.title,
    path: page.path,
    icon: IoDocumentTextOutline,
    color: 'gray',
  }),
);

export function buildSearchRegistry(
  data: SearchDataContextValue,
): SearchAdapter[] {
  const characterByIdentity = buildCharacterByIdentityMap(data.characters);
  const noblePhantasms = addLinkedCharacterNames(
    data.noblePhantasms,
    characterByIdentity,
  );

  const adapters = [
    createSearchAdapter(
      data.characters,
      {
        keys: [
          { name: 'name', weight: 2 },
          { name: 'character_class', weight: 0.5 },
          { name: 'factions', weight: 0.3 },
          { name: 'subclasses', weight: 0.3 },
        ],
        threshold: 0.3,
        includeScore: true,
      },
      8,
      (character) => ({
        type: 'character',
        title: character.name,
        subtitle: `${character.quality} ${character.character_class.charAt(0).toUpperCase()}${character.character_class.slice(1)}`,
        path: getCharacterRoutePath(character),
        icon: IoPersonOutline,
        color: 'blue',
        globalReleaseDate: character.release_date,
      }),
    ),
    createSearchAdapter(
      data.artifacts,
      {
        keys: [
          'name',
          'quality',
          'lore',
          'effect.description',
          'treasures.name',
        ],
        threshold: 0.3,
      },
      5,
      (artifact) => ({
        type: 'artifact',
        title: artifact.name,
        subtitle: `${artifact.quality} Artifact`,
        path: `/artifacts/${artifact.slug}`,
        icon: getArtifactIcon(artifact.slug) ?? IoDiamondOutline,
        color: 'teal',
      }),
    ),
    createSearchAdapter(
      data.gear,
      { keys: ['name', 'set', 'type', 'lore'], threshold: 0.3 },
      5,
      (gear) => ({
        type: 'gear',
        title: gear.name,
        subtitle: gear.set ? `${gear.type} • ${gear.set}` : gear.type,
        path: gear.set ? `/gear-sets/${toEntitySlug(gear.set)}` : '/gear',
        icon: getGearIcon(gear.type, gear.slug) ?? IoShieldOutline,
        color: 'teal',
      }),
    ),
    PAGE_ADAPTER,
    createSearchAdapter(
      data.statusEffects,
      { keys: ['name', 'type', 'effect'], threshold: 0.3 },
      5,
      (statusEffect) => ({
        type: 'status-effect',
        title: statusEffect.name,
        subtitle: statusEffect.type,
        path: searchPath('/status-effects', statusEffect.name),
        icon:
          (statusEffect.icon !== false
            ? getStatusEffectIcon(statusEffect.slug, statusEffect.type)
            : undefined) ?? IoSparklesOutline,
        color: 'cyan',
      }),
    ),
    createSearchAdapter(
      data.subclasses,
      { keys: ['name', 'class', 'effect', 'bonuses'], threshold: 0.3 },
      5,
      (subclass) => ({
        type: 'subclass',
        title: subclass.name,
        subtitle: `${subclass.class.charAt(0).toUpperCase()}${subclass.class.slice(1)} • Tier ${subclass.tier}`,
        path: searchPath('/subclasses', subclass.name),
        icon: getSubclassIcon(subclass.slug, subclass.class) ?? IoGridOutline,
        color: 'grape',
      }),
    ),
    createSearchAdapter(
      data.wyrmspells,
      { keys: ['name', 'type', 'qualities.effect'], threshold: 0.3 },
      5,
      (wyrmspell) => ({
        type: 'wyrmspell',
        title: wyrmspell.name,
        subtitle: wyrmspell.type,
        path: `/wyrmspells/${wyrmspell.slug}`,
        icon:
          getWyrmspellIcon(wyrmspell.slug, wyrmspell.type) ?? IoFlameOutline,
        color: 'indigo',
      }),
    ),
    createSearchAdapter(
      data.teams,
      {
        keys: ['name', 'description', 'members.character_slug'],
        threshold: 0.3,
      },
      3,
      (team) => ({
        type: 'team',
        title: team.name,
        subtitle: `${team.members.length} characters`,
        path: getTeamRoutePath(team),
        icon: IoPeopleOutline,
        color: 'green',
      }),
    ),
    createSearchAdapter(
      data.howlkins,
      { keys: ['name', 'quality', 'passive_effects'], threshold: 0.3 },
      4,
      (howlkin) => ({
        type: 'howlkin',
        title: howlkin.name,
        subtitle: `${howlkin.quality} Howlkin`,
        path: searchPath('/howlkins', howlkin.name, { tab: 'howlkins' }),
        icon: getHowlkinIcon(howlkin.slug, howlkin.quality) ?? IoPawOutline,
        color: 'orange',
      }),
    ),
    createSearchAdapter(
      data.lore,
      {
        keys: [
          { name: 'name', weight: 2 },
          { name: 'description', weight: 0.5 },
        ],
        threshold: 0.3,
      },
      5,
      (item) => ({
        type: 'lore',
        title: item.name,
        subtitle: LORE_SUBTITLE[item.tab],
        path: searchPath('/lore', item.name, { tab: item.tab }),
        icon: loreSearchIcon(item.tab, item.slug),
        color: 'grape',
      }),
    ),
    createSearchAdapter(
      data.mainStory,
      { keys: ['name'], threshold: 0.3 },
      4,
      (chapter) => ({
        type: 'main-story',
        title: chapter.name,
        subtitle: `Chapter ${chapter.chapter}`,
        path: mainStoryPath(chapter.slug),
        icon: IoMapOutline,
        color: 'yellow',
      }),
    ),
    createSearchAdapter(
      data.bosses.filter((boss) => !boss.upcoming),
      {
        keys: [
          { name: 'name', weight: 2 },
          { name: 'skills.name', weight: 0.5 },
        ],
        threshold: 0.3,
      },
      4,
      (boss) => ({
        type: 'boss',
        title: boss.name,
        subtitle: BOSS_MODE_LABEL[boss.mode],
        path: bossPath(boss.slug),
        icon: getBossPortrait(boss.slug),
        color: 'red',
      }),
    ),
    createSearchAdapter(
      noblePhantasms,
      { keys: ['name', 'characterName', 'lore'], threshold: 0.3 },
      5,
      (noblePhantasm) => ({
        type: 'noble-phantasm',
        title: noblePhantasm.name,
        subtitle: noblePhantasm.characterName || 'Noble Phantasm',
        path: `/noble-phantasms/${noblePhantasm.slug}`,
        icon: getNoblePhantasmIcon(noblePhantasm.slug) ?? IoFlashOutline,
        color: 'teal',
      }),
    ),
    createSearchAdapter(
      data.resources,
      { keys: ['name', 'description', 'category', 'quality'], threshold: 0.3 },
      5,
      (resource) => ({
        type: 'resource',
        title: resource.name,
        subtitle: `${resource.category} • ${resource.quality}`,
        path: searchPath('/resources', resource.name),
        icon:
          getResourceIcon(resource.slug, resource.category) ?? IoCubeOutline,
        color: 'teal',
      }),
    ),
    createSearchAdapter(
      data.cosmetics,
      {
        keys: [
          { name: 'name', weight: 2 },
          { name: 'description', weight: 0.5 },
        ],
        threshold: 0.3,
      },
      5,
      (cosmetic) => ({
        type: 'cosmetic',
        title: cosmetic.name,
        subtitle: COSMETIC_NOUN[cosmetic.tab],
        path: searchPath('/cosmetics', cosmetic.name, { tab: cosmetic.tab }),
        icon: COSMETIC_SEARCH_IMAGE[cosmetic.tab](cosmetic.slug),
        color: 'pink',
      }),
    ),
    createSearchAdapter(
      data.events,
      {
        keys: [
          { name: 'name', weight: 2 },
          { name: 'tag', weight: 0.5 },
          { name: 'description', weight: 0.5 },
        ],
        threshold: 0.3,
      },
      5,
      (event) => {
        const isActive = isGameEventActive(event);
        return {
          type: 'event',
          title: event.name,
          subtitle: isActive ? 'Active event' : 'Past event',
          path: searchPath('/events', event.name, {
            tab: isActive ? 'active' : 'past',
          }),
          icon: IoCalendarOutline,
          color: 'green',
        };
      },
    ),
    createSearchAdapter(
      data.codes,
      { keys: ['code'], threshold: 0.25 },
      4,
      (code) => {
        const isActive = isCodeActive(code);
        return {
          type: 'code',
          title: code.code,
          subtitle: isActive ? 'Active code' : 'Expired code',
          path: searchPath('/codes', code.code, {
            tab: isActive ? 'active' : 'expired',
          }),
          icon: IoFlashOutline,
          color: 'cyan',
        };
      },
    ),
    createSearchAdapter(
      data.usefulLinks,
      { keys: ['application', 'name', 'description', 'link'], threshold: 0.3 },
      4,
      (link) => ({
        type: 'useful-link',
        title: link.name,
        subtitle: link.application,
        path: `/toolbox/useful-links#${toEntitySlug(link.name)}`,
        icon: IoDocumentTextOutline,
        color: 'indigo',
      }),
    ),
    createSearchAdapter(
      data.tierLists,
      {
        keys: ['name', 'content_type', 'description', 'entries.character_slug'],
        threshold: 0.3,
      },
      3,
      (tierList) => ({
        type: 'tier-list',
        title: tierList.name,
        subtitle: `${normalizeContentType(tierList.content_type, 'All')} • ${getDisplayAuthor(tierList) ?? 'Anonymous'}`,
        path: getTierListRoutePath(tierList),
        icon: IoDocumentTextOutline,
        color: 'pink',
      }),
    ),
    createSearchAdapter(
      data.relics,
      {
        keys: ['name', 'type', 'type_name', 'quality', 'lore'],
        threshold: 0.3,
      },
      5,
      (relic) => ({
        type: 'relic',
        title: relic.name,
        subtitle: getRelicTypeLabel(relic),
        path: searchPath('/relics', relic.name, { tab: 'relics' }),
        icon: getRelicIcon(relic.slug, relic.quality) ?? IoDiamondOutline,
        color: 'violet',
      }),
    ),
    createSearchAdapter(
      data.wyrms,
      {
        keys: [
          { name: 'name', weight: 2 },
          'faction',
          'description',
          'battle_description',
        ],
        threshold: 0.3,
      },
      5,
      (wyrm) => ({
        type: 'wyrm',
        title: wyrm.name,
        subtitle: `${FACTION_SLUG_TO_NAME[wyrm.faction] ?? wyrm.faction} · ${wyrm.phase}`,
        path: `/wyrms/${wyrm.slug}`,
        icon: getWyrmPortrait(wyrm.slug) ?? IoFlameOutline,
        color: 'red',
      }),
    ),
  ];

  return adapters.filter(
    (adapter): adapter is SearchAdapter => adapter !== null,
  );
}

export function searchRegistry(
  registry: readonly SearchAdapter[],
  query: string,
) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) return [];

  return rankAndLimitSearchResults(
    registry.flatMap((adapter) => adapter.search(normalizedQuery)),
    normalizedQuery,
    MAX_SEARCH_RESULTS,
  );
}
