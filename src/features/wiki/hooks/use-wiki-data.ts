import type { Artifact } from '@/features/wiki/artifacts/types';
import type {
  Avatar,
  AvatarFrame,
  ChatBubble,
  ChatSticker,
  CollectibleBase,
  CosmeticSearchItem,
  CosmeticTabId,
  GuildEmblem,
  Halo,
  LobbyTheme,
  ProfileBadge,
  StewardSkin,
  Title,
  Wallpaper,
} from '@/features/wiki/cosmetics/types';
import type { GameEvent } from '@/features/wiki/events/types';
import type { MusicTrack } from '@/features/wiki/music/types';
import type {
  LoreChapter,
  LoreDate,
  LoreGlossaryEntry,
  LoreLetter,
  LoreScript,
  LoreSearchItem,
} from '@/features/wiki/lore/types';
import type { Banner, MythicalSummon } from '@/features/wiki/banners/types';
import type { Boss } from '@/features/wiki/bosses/types';
import type { TalentTree } from '@/features/wiki/talent-trees/types';
import type {
  Runestone,
  RunestoneSummonLevel,
} from '@/features/wiki/runestones/types';
import type {
  AffectionBonus,
  AffectionGift,
  AffectionLevel,
  AffectionRewardTrack,
  HeartTrial,
  HeartTrialBattleSet,
} from '@/features/wiki/affection/types';
import type { CharacterAwakening } from '@/features/wiki/awakening/types';
import type { ItemSource } from '@/features/wiki/item-sources/types';
import type { MainStoryChapter } from '@/features/wiki/main-story/types';
import type {
  Gear,
  GearResonanceLevel,
  GearSet,
} from '@/features/wiki/gear/types';
import type {
  GoldenAlliance,
  Howlkin,
  HowlkinStarTable,
} from '@/features/wiki/howlkins/types';
import type { NoblePhantasm } from '@/features/wiki/noble-phantasms/types';
import type {
  Oath,
  OathAdvancement,
  OathLevel,
  OathRating,
  OathValueTable,
} from '@/features/wiki/oaths/types';
import type { OracleScroll, Relic } from '@/features/wiki/relics/types';
import type {
  RiftSeason,
  RiftWeather,
  Trial,
  TrialBattleSet,
} from '@/features/wiki/trials/types';
import type { StatusEffect } from '@/features/wiki/status-effects/types';
import type { Subclass } from '@/features/wiki/subclasses/types';
import type { StarChart, Wyrmspell } from '@/features/wiki/wyrmspells/types';
import type { Wyrm } from '@/features/wiki/wyrms/types';
import type {
  CrownTrack,
  StellarTier,
} from '@/features/wiki/wyrm-progression/types';
import { useLocalePath, useLocaleChangesPath } from '@/hooks/use-locale-path';
import { useDataFetch } from '@/hooks/use-data-fetch';
import { useContext, useMemo } from 'react';
import { LocaleContext } from '@/contexts/locale';
import { dataPath, DEFAULT_LOCALE } from '@/utils/data-paths';
import type { ChangelogEntry } from '@/features/wiki/changelog/types';
import type { ChangesFile } from '@/types/changes';
import type { Code } from '@/features/wiki/codes/types';
import type { Resource } from '@/features/wiki/resources/types';
import type { StarTierData } from '@/features/wiki/star-levels/types';
import type { UsefulLink } from '@/features/wiki/useful-links/types';
import { parseObjectArray, parseObjectRecord } from '@/utils/data-validation';

function useEntityArray<T>(path: string) {
  return useDataFetch<T[]>(path, [], parseObjectArray<T>);
}

function useChangesFile(path: string) {
  return useDataFetch<ChangesFile>(
    path,
    {},
    parseObjectRecord<ChangesFile[string]>,
  );
}

export function useWyrmspells() {
  const path = useLocalePath('wyrmspells.json');
  return useEntityArray<Wyrmspell>(path);
}

export function useStarCharts() {
  const path = useLocalePath('star-charts.json');
  return useEntityArray<StarChart>(path);
}

export function useStatusEffects() {
  const { locale } = useContext(LocaleContext);
  const localePath = useLocalePath('status-effects.json');
  const enUSPath = dataPath('status-effects.json', DEFAULT_LOCALE);

  const localeResult = useEntityArray<StatusEffect>(localePath);
  // Always fetch enUS so that English bracket references in enUS-fallback characters
  // (those missing from the current locale) can still be matched.
  const enUSResult = useEntityArray<StatusEffect>(enUSPath);

  const data = useMemo(() => {
    if (locale === DEFAULT_LOCALE) return localeResult.data;
    // Locale entries win (translated names match translated bracket text).
    // enUS entries provide English names for characters that fell back to enUS data.
    const localeBySlug = new Map(localeResult.data.map((se) => [se.slug, se]));
    const merged = [...localeResult.data];
    for (const enSE of enUSResult.data) {
      if (!localeBySlug.has(enSE.slug)) {
        merged.push(enSE);
      }
    }
    return merged;
  }, [locale, localeResult.data, enUSResult.data]);

  return {
    data,
    loading:
      localeResult.loading || (locale !== DEFAULT_LOCALE && enUSResult.loading),
    error: locale === DEFAULT_LOCALE ? localeResult.error : enUSResult.error,
    retry: () => {
      localeResult.retry();
      if (locale !== DEFAULT_LOCALE) enUSResult.retry();
    },
  };
}

export function useNoblePhantasms() {
  const path = useLocalePath('noble-phantasm.json');
  return useEntityArray<NoblePhantasm>(path);
}

export function useSubclasses() {
  const path = useLocalePath('subclasses.json');
  return useEntityArray<Subclass>(path);
}

export function useGear() {
  const path = useLocalePath('gear.json');
  return useEntityArray<Gear>(path);
}

export function useGearSets() {
  const path = useLocalePath('gear-sets.json');
  return useEntityArray<GearSet>(path);
}

export function useGearResonance() {
  const path = useLocalePath('gear-resonance.json');
  return useEntityArray<GearResonanceLevel>(path);
}

export function useArtifacts() {
  const path = useLocalePath('artifacts.json');
  return useEntityArray<Artifact>(path);
}

export function useStarLevels() {
  const path = useLocalePath('star-levels.json');
  return useEntityArray<StarTierData>(path);
}

export function useWyrms() {
  const path = useLocalePath('wyrms.json');
  return useEntityArray<Wyrm>(path);
}

export function useHowlkins() {
  const path = useLocalePath('howlkins.json');
  return useEntityArray<Howlkin>(path);
}

export function useHowlkinStars() {
  const path = useLocalePath('howlkin-stars.json');
  return useEntityArray<HowlkinStarTable>(path);
}

export function useGoldenAlliances() {
  const path = useLocalePath('golden-alliances.json');
  return useEntityArray<GoldenAlliance>(path);
}

export function useRelics() {
  const path = useLocalePath('relic.json');
  return useEntityArray<Relic>(path);
}

export function useOracleScrolls() {
  const path = useLocalePath('oracle-scrolls.json');
  return useEntityArray<OracleScroll>(path);
}

export function useBanners() {
  const path = useLocalePath('banners.json');
  return useEntityArray<Banner>(path);
}

export function useMythicalSummon() {
  const path = useLocalePath('mythical-summon.json');
  return useEntityArray<MythicalSummon>(path);
}

export function useBosses() {
  const path = useLocalePath('bosses.json');
  return useEntityArray<Boss>(path);
}

export function useStellarPower() {
  const path = useLocalePath('stellar-power.json');
  return useEntityArray<StellarTier>(path);
}

export function useDragonCrown() {
  const path = useLocalePath('dragon-crown.json');
  return useEntityArray<CrownTrack>(path);
}

export function useTalentTrees() {
  const path = useLocalePath('talent-trees.json');
  return useEntityArray<TalentTree>(path);
}

export function useRunestones() {
  const path = useLocalePath('runestones.json');
  return useEntityArray<Runestone>(path);
}

export function useAffectionRewards() {
  const path = useLocalePath('affection-rewards.json');
  return useEntityArray<AffectionRewardTrack>(path);
}

export function useAffectionGifts() {
  const path = useLocalePath('affection-gifts.json');
  return useEntityArray<AffectionGift>(path);
}

export function useAffectionLevels() {
  const path = useLocalePath('affection-levels.json');
  return useEntityArray<AffectionLevel>(path);
}

export function useAffectionBonuses() {
  const path = useLocalePath('affection-bonuses.json');
  return useEntityArray<AffectionBonus>(path);
}

export function useItemSources() {
  const path = useLocalePath('item-sources.json');
  return useEntityArray<ItemSource>(path);
}

export function useHeartTrials() {
  const path = useLocalePath('heart-trials.json');
  return useEntityArray<HeartTrial>(path);
}

export function useHeartTrialBattles() {
  const path = useLocalePath('heart-trial-battles.json');
  return useEntityArray<HeartTrialBattleSet>(path);
}

export function useMainStory() {
  const path = useLocalePath('main-story.json');
  return useEntityArray<MainStoryChapter>(path);
}

export function useAwakeningQuests() {
  const path = useLocalePath('awakening-quests.json');
  return useEntityArray<CharacterAwakening>(path);
}

export function useOaths() {
  const path = useLocalePath('oaths.json');
  return useEntityArray<Oath>(path);
}

export function useOathRatings() {
  const path = useLocalePath('oath-ratings.json');
  return useEntityArray<OathRating>(path);
}

export function useOathLevels() {
  const path = useLocalePath('oath-levels.json');
  return useEntityArray<OathLevel>(path);
}

export function useOathAdvancement() {
  const path = useLocalePath('oath-advancement.json');
  return useEntityArray<OathAdvancement>(path);
}

export function useOathValues() {
  const path = useLocalePath('oath-values.json');
  return useEntityArray<OathValueTable>(path);
}

export function useTrials() {
  const path = useLocalePath('trials.json');
  return useEntityArray<Trial>(path);
}

export function useTrialBattles() {
  const path = useLocalePath('trial-battles.json');
  return useEntityArray<TrialBattleSet>(path);
}

export function useRiftWeather() {
  const path = useLocalePath('rift-weather.json');
  return useEntityArray<RiftWeather>(path);
}

export function useRiftSeasons() {
  const path = useLocalePath('rift-seasons.json');
  return useEntityArray<RiftSeason>(path);
}

export function useRunestoneSummons() {
  const path = useLocalePath('runestone-summons.json');
  return useEntityArray<RunestoneSummonLevel>(path);
}

export function useEvents() {
  const path = useLocalePath('events.json');
  return useEntityArray<GameEvent>(path);
}

export function useCodes() {
  const path = useLocalePath('codes.json');
  return useEntityArray<Code>(path);
}

export function useResources() {
  const path = useLocalePath('resources.json');
  return useEntityArray<Resource>(path);
}

export function useAvatars() {
  const path = useLocalePath('avatars.json');
  return useEntityArray<Avatar>(path);
}

export function useAvatarFrames() {
  const path = useLocalePath('avatar-frames.json');
  return useEntityArray<AvatarFrame>(path);
}

export function useTitles() {
  const path = useLocalePath('titles.json');
  return useEntityArray<Title>(path);
}

export function useProfileBadges() {
  const path = useLocalePath('badges.json');
  return useEntityArray<ProfileBadge>(path);
}

export function useChatBubbles() {
  const path = useLocalePath('chat-bubbles.json');
  return useEntityArray<ChatBubble>(path);
}

export function useHalos() {
  const path = useLocalePath('halos.json');
  return useEntityArray<Halo>(path);
}

export function useChatStickers() {
  const path = useLocalePath('chat-stickers.json');
  return useEntityArray<ChatSticker>(path);
}

export function useWallpapers() {
  const path = useLocalePath('wallpapers.json');
  return useEntityArray<Wallpaper>(path);
}

export function useLobbyThemes() {
  const path = useLocalePath('lobby-themes.json');
  return useEntityArray<LobbyTheme>(path);
}

export function useStewardSkins() {
  const path = useLocalePath('steward-skins.json');
  return useEntityArray<StewardSkin>(path);
}

export function useGuildEmblems() {
  const path = useLocalePath('guild-emblems.json');
  return useEntityArray<GuildEmblem>(path);
}

export function useMusicTracks() {
  const path = useLocalePath('music.json');
  return useEntityArray<MusicTrack>(path);
}

/** Every cosmetic type in one list, for global search. */
export function useCosmeticSearchItems() {
  const avatars = useAvatars();
  const frames = useAvatarFrames();
  const titles = useTitles();
  const badges = useProfileBadges();
  const chatBubbles = useChatBubbles();
  const halos = useHalos();
  const stickers = useChatStickers();
  const wallpapers = useWallpapers();
  const lobbyThemes = useLobbyThemes();
  const stewardSkins = useStewardSkins();
  const guildEmblems = useGuildEmblems();
  const data = useMemo(() => {
    const byTab: [
      CosmeticTabId,
      Pick<CollectibleBase, 'slug' | 'name' | 'description' | 'is_global'>[],
    ][] = [
      ['avatars', avatars.data],
      ['frames', frames.data],
      ['titles', titles.data],
      ['badges', badges.data],
      ['chat-bubbles', chatBubbles.data],
      ['halos', halos.data],
      ['stickers', stickers.data],
      ['wallpapers', wallpapers.data],
      ['lobby-themes', lobbyThemes.data],
      ['steward-skins', stewardSkins.data],
      ['guild-emblems', guildEmblems.data],
    ];
    return byTab.flatMap(([tab, items]) =>
      items.map(
        ({ slug, name, description, is_global }): CosmeticSearchItem => ({
          tab,
          slug,
          name,
          description: description ?? '',
          is_global,
        }),
      ),
    );
  }, [
    avatars.data,
    frames.data,
    titles.data,
    badges.data,
    chatBubbles.data,
    halos.data,
    stickers.data,
    wallpapers.data,
    lobbyThemes.data,
    stewardSkins.data,
    guildEmblems.data,
  ]);
  const results = [
    avatars,
    frames,
    titles,
    badges,
    chatBubbles,
    halos,
    stickers,
    wallpapers,
    lobbyThemes,
    stewardSkins,
    guildEmblems,
  ];
  return {
    data,
    loading: results.some((result) => result.loading),
    error: results.find((result) => result.error)?.error ?? null,
  };
}

export function useLoreChapters() {
  const path = useLocalePath('lore-chapters.json');
  return useEntityArray<LoreChapter>(path);
}

export function useLoreGlossary() {
  const path = useLocalePath('lore-glossary.json');
  return useEntityArray<LoreGlossaryEntry>(path);
}

export function useLoreDates() {
  const path = useLocalePath('lore-dates.json');
  return useEntityArray<LoreDate>(path);
}

export function useLoreLetters() {
  const path = useLocalePath('lore-letters.json');
  return useEntityArray<LoreLetter>(path);
}

/** Every story and date script; a large file, so only the script reader loads it. */
export function useLoreScripts() {
  const path = useLocalePath('lore-scripts.json');
  return useEntityArray<LoreScript>(path);
}

/** Chapters, stages, glossary entries and dates for global search. */
export function useLoreSearchItems() {
  const chapters = useLoreChapters();
  const glossary = useLoreGlossary();
  const dates = useLoreDates();
  const data = useMemo(
    (): LoreSearchItem[] => [
      ...chapters.data.flatMap((chapter) => [
        {
          tab: 'story' as const,
          slug: chapter.slug,
          name: chapter.name,
          description: chapter.number,
          is_global: chapter.is_global,
        },
        ...chapter.stages.map((stage) => ({
          tab: 'story' as const,
          slug: stage.slug,
          name: stage.name,
          description: stage.description,
          is_global: chapter.is_global,
        })),
      ]),
      ...glossary.data.map((entry) => ({
        tab: 'glossary' as const,
        slug: entry.slug,
        name: entry.name,
        description: entry.description,
        is_global: entry.is_global,
      })),
      ...dates.data.map((date) => ({
        tab: 'dates' as const,
        slug: date.slug,
        name: date.name,
        description: date.location ?? '',
        is_global: date.is_global,
      })),
    ],
    [chapters.data, glossary.data, dates.data],
  );
  const results = [chapters, glossary, dates];
  return {
    data,
    loading: results.some((result) => result.loading),
    error: results.find((result) => result.error)?.error ?? null,
  };
}

export function useUsefulLinks() {
  const path = useLocalePath('useful-links.json');
  return useEntityArray<UsefulLink>(path);
}

export function useChangelog() {
  const path = useLocalePath('changelog.json');
  return useEntityArray<ChangelogEntry>(path);
}

// Change-history hooks

export function useArtifactChanges() {
  const path = useLocaleChangesPath('artifacts.json');
  return useChangesFile(path);
}

export function useWyrmChanges() {
  const path = useLocaleChangesPath('wyrms.json');
  return useChangesFile(path);
}

export function useWyrmspellChanges() {
  const path = useLocaleChangesPath('wyrmspells.json');
  return useChangesFile(path);
}

export function useNoblePhantasmChanges() {
  const path = useLocaleChangesPath('noble-phantasm.json');
  return useChangesFile(path);
}

export function useRelicChanges() {
  const path = useLocaleChangesPath('relic.json');
  return useChangesFile(path);
}

export function useGoldenAllianceChanges() {
  const path = useLocaleChangesPath('golden-alliances.json');
  return useChangesFile(path);
}

export function useGearChanges() {
  const path = useLocaleChangesPath('gear.json');
  return useChangesFile(path);
}

export function useGearSetChanges() {
  const path = useLocaleChangesPath('gear-sets.json');
  return useChangesFile(path);
}

export function useBossChanges() {
  const path = useLocaleChangesPath('bosses.json');
  return useChangesFile(path);
}

export function useMainStoryChanges() {
  const path = useLocaleChangesPath('main-story.json');
  return useChangesFile(path);
}

export function useLoreScriptChanges() {
  const path = useLocaleChangesPath('lore-scripts.json');
  return useChangesFile(path);
}
