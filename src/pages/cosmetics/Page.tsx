import {
  getChatBubbleImage,
  getHaloImage,
  getProfileBadgeImage,
} from '@/assets';
import type { ChipFilterGroup } from '@/components/common/EntityFilter';
import {
  createQualityFilterGroup,
  orderFilterOptions,
} from '@/components/common/EntityFilterGroups';
import ListPageHeader from '@/components/layout/ListPageHeader';
import SafeImage from '@/components/ui/SafeImage';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import { QUALITY_ORDER } from '@/constants/quality';
import {
  COSMETIC_GRID_COLS,
  COSMETIC_WIDE_GRID_COLS,
  PAGE_WIDTH,
} from '@/constants/ui';
import ChatStickerTab from '@/features/wiki/cosmetics/components/ChatStickerTab';
import CosmeticAvatar from '@/features/wiki/cosmetics/components/CosmeticAvatar';
import CosmeticTab from '@/features/wiki/cosmetics/components/CosmeticTab';
import CosmeticTitle from '@/features/wiki/cosmetics/components/CosmeticTitle';
import { cosmeticTitleHeight } from '@/features/wiki/cosmetics/layout';
import type {
  CosmeticBase,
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
  useHalos,
  useProfileBadges,
  useTitles,
} from '@/features/wiki/hooks/use-wiki-data';
import { useTabParam } from '@/hooks';
import type { Quality } from '@/types/quality';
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

/** Quality and collection filters, offering only qualities the data uses. */
function filterGroupsFor(
  items: CosmeticBase[],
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
    VISIBILITY_GROUP,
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
  const avatars = useAvatars();
  const frames = useAvatarFrames();
  const titles = useTitles();
  const badges = useProfileBadges();
  const chatBubbles = useChatBubbles();
  const halos = useHalos();
  const stickers = useChatStickers();

  const results: Record<CosmeticTabId, { data: { last_updated?: number }[] }> =
    {
      avatars,
      frames,
      titles,
      badges,
      'chat-bubbles': chatBubbles,
      halos,
      stickers,
    };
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

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Cosmetics"
          timestamp={mostRecentUpdate}
          description="Profile avatars, frames, titles, badges, chat bubbles, halos and chat stickers, shown as static art."
        >
          <Group gap="xs">
            <ExportButton data={activeData} filename={`${active.id}.json`} />
            <DataCorrectionButton entityType={active.noun} />
          </Group>
        </ListPageHeader>

        <Tabs value={activeTab} onChange={handleTabChange} keepMounted={false}>
          <Tabs.List>
            {TABS.map((tab) => (
              <Tabs.Tab key={tab.id} value={tab.id}>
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
              items={stickers.data}
              loading={stickers.loading}
              error={stickers.error}
              onRetry={stickers.retry}
            />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
