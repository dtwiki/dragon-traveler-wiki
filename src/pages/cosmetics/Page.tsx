import {
  getChatBubbleImage,
  getGuildEmblemImage,
  getHaloImage,
  getLobbyThemeImage,
  getProfileBadgeImage,
  getStewardSkinImage,
  getWallpaperImage,
} from '@/assets';
import type { ChipFilterGroup } from '@/components/common/EntityFilter';
import {
  createQualityFilterGroup,
  orderFilterOptions,
} from '@/components/common/EntityFilterGroups';
import ListPageHeader from '@/components/layout/ListPageHeader';
import SafeImage from '@/components/ui/SafeImage';
import TabCount from '@/components/ui/TabCount';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import { QUALITY_ORDER } from '@/constants/quality';
import {
  COSMETIC_GRID_COLS,
  COSMETIC_WIDE_GRID_COLS,
  PAGE_WIDTH,
} from '@/constants/ui';
import ChatStickerTab from '@/features/wiki/cosmetics/components/ChatStickerTab';
import CharacterTag from '@/features/characters/components/CharacterTag';
import CosmeticAvatar from '@/features/wiki/cosmetics/components/CosmeticAvatar';
import CosmeticTab from '@/features/wiki/cosmetics/components/CosmeticTab';
import CosmeticTitle from '@/features/wiki/cosmetics/components/CosmeticTitle';
import { cosmeticTitleHeight } from '@/features/wiki/cosmetics/layout';
import type {
  CollectibleBase,
  CosmeticTabId,
} from '@/features/wiki/cosmetics/types';
import {
  AVATAR_KIND_LABEL,
  AVATAR_KIND_ORDER,
  COSMETIC_TABS,
  COSMETIC_VISIBILITY_ORDER,
  DEFAULT_AVATAR_SLUG,
} from '@/features/wiki/cosmetics/utils';
import {
  useAvatarFrames,
  useAvatars,
  useChatBubbles,
  useChatStickers,
  useGuildEmblems,
  useHalos,
  useLobbyThemes,
  useProfileBadges,
  useStewardSkins,
  useTitles,
  useWallpapers,
} from '@/features/wiki/hooks/use-wiki-data';
import { useRegionFilter, useTabParam } from '@/hooks';
import type { Quality } from '@/types/quality';
import type { RegionScoped } from '@/utils/region';
import { getLatestTimestamp } from '@/utils';
import { Badge, Container, Group, Stack, Tabs } from '@mantine/core';
import { useMemo } from 'react';

const TABS = COSMETIC_TABS;
const TAB_IDS = TABS.map((tab) => tab.id);

const VISIBILITY_GROUP: ChipFilterGroup = {
  key: 'visibility',
  label: 'Collection',
  options: [...COSMETIC_VISIBILITY_ORDER],
};

const KIND_GROUP: ChipFilterGroup = {
  key: 'kinds',
  label: 'Kind',
  options: [...AVATAR_KIND_ORDER],
  labelFn: (value) =>
    AVATAR_KIND_LABEL[value as keyof typeof AVATAR_KIND_LABEL] ?? value,
};

/**
 * Quality and collection filters, offering only qualities the data uses and the
 * collection filter only for files that record it.
 */
function filterGroupsFor(
  items: CollectibleBase[],
  extra: ChipFilterGroup[] = [],
): ChipFilterGroup[] {
  const qualities = items
    .map((item) => item.quality)
    .filter((quality): quality is Quality => quality !== undefined);
  return [
    ...extra,
    ...(qualities.length
      ? [
          createQualityFilterGroup({
            options: orderFilterOptions(qualities, QUALITY_ORDER),
          }),
        ]
      : []),
    ...(items.some((item) => item.hidden !== undefined)
      ? [VISIBILITY_GROUP]
      : []),
  ];
}

function tierBadge(item: { tier?: number }) {
  return item.tier ? (
    <Badge variant="outline" size="sm">
      Tier {item.tier}
    </Badge>
  ) : null;
}

export default function CosmeticsPage() {
  const [activeTab, handleTabChange] = useTabParam('tab', 'avatars', TAB_IDS);
  const { filterRegion } = useRegionFilter();
  const avatars = useAvatars();
  const frames = useAvatarFrames();
  const titles = useTitles();
  const badges = useProfileBadges();
  const chatBubbles = useChatBubbles();
  const halos = useHalos();
  const stickers = useChatStickers();
  const regionStickers = useMemo(
    () => filterRegion(stickers.data),
    [filterRegion, stickers.data],
  );
  const wallpapers = useWallpapers();
  const lobbyThemes = useLobbyThemes();
  const stewardSkins = useStewardSkins();
  const guildEmblems = useGuildEmblems();

  const results: Record<
    CosmeticTabId,
    { data: (RegionScoped & { last_updated?: number })[]; loading: boolean }
  > = {
    avatars,
    frames,
    titles,
    badges,
    'chat-bubbles': chatBubbles,
    halos,
    stickers,
    wallpapers,
    'lobby-themes': lobbyThemes,
    'steward-skins': stewardSkins,
    'guild-emblems': guildEmblems,
  };
  const tabCounts = Object.fromEntries(
    TABS.map(({ id }) => [
      id,
      results[id].loading ? undefined : filterRegion(results[id].data).length,
    ]),
  ) as Record<CosmeticTabId, number | undefined>;
  const active = TABS.find((tab) => tab.id === activeTab) ?? TABS[0];
  const activeData = results[active.id].data;
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp(activeData),
    [activeData],
  );

  const avatarGroups = useMemo(
    () => filterGroupsFor(avatars.data, [KIND_GROUP]),
    [avatars.data],
  );
  const frameGroups = useMemo(
    () => filterGroupsFor(frames.data),
    [frames.data],
  );
  const titleGroups = useMemo(
    () => filterGroupsFor(titles.data),
    [titles.data],
  );
  const badgeGroups = useMemo(
    () => filterGroupsFor(badges.data),
    [badges.data],
  );
  const chatBubbleGroups = useMemo(
    () => filterGroupsFor(chatBubbles.data),
    [chatBubbles.data],
  );
  const haloGroups = useMemo(() => filterGroupsFor(halos.data), [halos.data]);
  const wallpaperGroups = useMemo(
    () => filterGroupsFor(wallpapers.data),
    [wallpapers.data],
  );
  const lobbyThemeGroups = useMemo(
    () => filterGroupsFor(lobbyThemes.data),
    [lobbyThemes.data],
  );
  const stewardSkinGroups = useMemo(
    () => filterGroupsFor(stewardSkins.data),
    [stewardSkins.data],
  );
  const guildEmblemGroups = useMemo(
    () => filterGroupsFor(guildEmblems.data),
    [guildEmblems.data],
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Cosmetics"
          timestamp={mostRecentUpdate}
          description="Profile avatars, frames, titles, badges, chat bubbles, halos, chat stickers, wallpapers, lobby themes, steward skins and guild emblems, shown as static art."
        >
          <Group gap="xs">
            <ExportButton data={activeData} filename={`${active.id}.json`} />
            <DataCorrectionButton entityType={active.noun} />
          </Group>
        </ListPageHeader>

        <Tabs value={activeTab} onChange={handleTabChange} keepMounted={false}>
          <Tabs.List>
            {TABS.map((tab) => (
              <Tabs.Tab
                key={tab.id}
                value={tab.id}
                rightSection={<TabCount count={tabCounts[tab.id]} />}
              >
                {tab.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>

          <Tabs.Panel value="avatars" pt="md">
            <CosmeticTab
              tab="avatars"
              noun="avatar"
              items={avatars.data}
              loading={avatars.loading}
              error={avatars.error}
              onRetry={avatars.retry}
              filterGroups={avatarGroups}
              gridCols={COSMETIC_GRID_COLS}
              previewHeight={96}
              renderPreview={(item, view) => (
                <CosmeticAvatar
                  avatarSlug={item.slug}
                  size={view === 'grid' ? 96 : 48}
                  alt={item.name}
                />
              )}
              renderMetadata={(item) => (
                <Badge variant="light" size="sm">
                  {AVATAR_KIND_LABEL[item.kind]}
                </Badge>
              )}
            />
          </Tabs.Panel>

          <Tabs.Panel value="frames" pt="md">
            <CosmeticTab
              tab="frames"
              noun="avatar frame"
              items={frames.data}
              loading={frames.loading}
              error={frames.error}
              onRetry={frames.retry}
              filterGroups={frameGroups}
              gridCols={COSMETIC_GRID_COLS}
              previewHeight={128}
              renderPreview={(item, view) => (
                <CosmeticAvatar
                  avatarSlug={DEFAULT_AVATAR_SLUG}
                  frameSlug={item.slug}
                  size={view === 'grid' ? 128 : 64}
                  alt={item.name}
                />
              )}
              renderMetadata={tierBadge}
            />
          </Tabs.Panel>

          <Tabs.Panel value="titles" pt="md">
            <CosmeticTab
              tab="titles"
              noun="title"
              items={titles.data}
              loading={titles.loading}
              error={titles.error}
              onRetry={titles.retry}
              filterGroups={titleGroups}
              gridCols={COSMETIC_WIDE_GRID_COLS}
              previewHeight={cosmeticTitleHeight(240)}
              renderPreview={(item, view) => (
                <CosmeticTitle
                  slug={item.slug}
                  titleText={item.title_text}
                  width={view === 'grid' ? 240 : 160}
                />
              )}
              renderMetadata={tierBadge}
            />
          </Tabs.Panel>

          <Tabs.Panel value="badges" pt="md">
            <CosmeticTab
              tab="badges"
              noun="badge"
              items={badges.data}
              loading={badges.loading}
              error={badges.error}
              onRetry={badges.retry}
              filterGroups={badgeGroups}
              gridCols={COSMETIC_GRID_COLS}
              previewHeight={96}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getProfileBadgeImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 96 : 48}
                  h={view === 'grid' ? 96 : 48}
                  fit="contain"
                  loading="lazy"
                />
              )}
              renderMetadata={tierBadge}
            />
          </Tabs.Panel>

          <Tabs.Panel value="chat-bubbles" pt="md">
            <CosmeticTab
              tab="chat-bubbles"
              noun="chat bubble"
              items={chatBubbles.data}
              loading={chatBubbles.loading}
              error={chatBubbles.error}
              onRetry={chatBubbles.retry}
              filterGroups={chatBubbleGroups}
              gridCols={COSMETIC_WIDE_GRID_COLS}
              previewHeight={96}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getChatBubbleImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 200 : 100}
                  h={view === 'grid' ? 96 : 48}
                  fit="contain"
                  loading="lazy"
                />
              )}
            />
          </Tabs.Panel>

          <Tabs.Panel value="halos" pt="md">
            <CosmeticTab
              tab="halos"
              noun="halo"
              items={halos.data}
              loading={halos.loading}
              error={halos.error}
              onRetry={halos.retry}
              filterGroups={haloGroups}
              gridCols={COSMETIC_GRID_COLS}
              previewHeight={108}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getHaloImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 140 : 64}
                  h={view === 'grid' ? 108 : 50}
                  fit="contain"
                  loading="lazy"
                />
              )}
            />
          </Tabs.Panel>

          <Tabs.Panel value="stickers" pt="md">
            <ChatStickerTab
              items={regionStickers}
              loading={stickers.loading}
              error={stickers.error}
              onRetry={stickers.retry}
            />
          </Tabs.Panel>

          <Tabs.Panel value="wallpapers" pt="md">
            <CosmeticTab
              tab="wallpapers"
              noun="wallpaper"
              items={wallpapers.data}
              loading={wallpapers.loading}
              error={wallpapers.error}
              onRetry={wallpapers.retry}
              filterGroups={wallpaperGroups}
              gridCols={COSMETIC_WIDE_GRID_COLS}
              previewHeight={150}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getWallpaperImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 320 : 120}
                  h={view === 'grid' ? 150 : 56}
                  fit="contain"
                  loading="lazy"
                />
              )}
              renderMetadata={(item) =>
                item.character_slug ? (
                  <CharacterTag slug={item.character_slug} size="sm" />
                ) : null
              }
            />
          </Tabs.Panel>

          <Tabs.Panel value="lobby-themes" pt="md">
            <CosmeticTab
              tab="lobby-themes"
              noun="lobby theme"
              items={lobbyThemes.data}
              loading={lobbyThemes.loading}
              error={lobbyThemes.error}
              onRetry={lobbyThemes.retry}
              filterGroups={lobbyThemeGroups}
              gridCols={COSMETIC_WIDE_GRID_COLS}
              previewHeight={160}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getLobbyThemeImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 320 : 120}
                  h={view === 'grid' ? 160 : 60}
                  fit="contain"
                  loading="lazy"
                />
              )}
            />
          </Tabs.Panel>

          <Tabs.Panel value="steward-skins" pt="md">
            <CosmeticTab
              tab="steward-skins"
              noun="steward skin"
              items={stewardSkins.data}
              loading={stewardSkins.loading}
              error={stewardSkins.error}
              onRetry={stewardSkins.retry}
              filterGroups={stewardSkinGroups}
              gridCols={COSMETIC_GRID_COLS}
              previewHeight={185}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getStewardSkinImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 160 : 52}
                  h={view === 'grid' ? 185 : 60}
                  fit="contain"
                  loading="lazy"
                />
              )}
            />
          </Tabs.Panel>

          <Tabs.Panel value="guild-emblems" pt="md">
            <CosmeticTab
              tab="guild-emblems"
              noun="guild emblem"
              items={guildEmblems.data}
              loading={guildEmblems.loading}
              error={guildEmblems.error}
              onRetry={guildEmblems.retry}
              filterGroups={guildEmblemGroups}
              gridCols={COSMETIC_GRID_COLS}
              previewHeight={96}
              renderPreview={(item, view) => (
                <SafeImage
                  src={getGuildEmblemImage(item.slug)}
                  alt={item.name}
                  w={view === 'grid' ? 96 : 48}
                  h={view === 'grid' ? 96 : 48}
                  fit="contain"
                  loading="lazy"
                />
              )}
              renderMetadata={(item) => (
                <>
                  {item.default && (
                    <Badge variant="light" size="sm">
                      Starter
                    </Badge>
                  )}
                  {item.valid_days && (
                    <Badge variant="outline" size="sm">
                      Lasts {item.valid_days} days
                    </Badge>
                  )}
                </>
              )}
            />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
