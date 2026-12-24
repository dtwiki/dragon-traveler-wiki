import { getChatStickerImage } from '@/assets';
import EntitySummaryCard from '@/components/common/EntitySummaryCard';
import EntityFilter from '@/components/common/EntityFilter';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { useChipFilters } from '@/hooks';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { SimpleGrid, Stack, Title } from '@mantine/core';
import { useMemo, useState } from 'react';
import type { ChatSticker, ChatStickerKind } from '../types';
import {
  CHAT_STICKER_KIND_LABEL,
  CHAT_STICKER_KIND_ORDER,
  filterChatStickers,
} from '../utils';

const FILTER_KEYS = ['kinds'] as const;
const FILTER_GROUPS = [
  {
    key: 'kinds',
    label: 'Kind',
    options: [...CHAT_STICKER_KIND_ORDER],
    labelFn: (kind: string) => CHAT_STICKER_KIND_LABEL[kind as ChatStickerKind],
  },
];

/** Stickers are 256 px art and emoji 90 px, so each gets its own grid. */
const KIND_LAYOUT: Record<
  ChatStickerKind,
  { size: number; cols: Record<string, number> }
> = {
  sticker: { size: 128, cols: { base: 2, xs: 3, sm: 4, md: 6 } },
  event: { size: 128, cols: { base: 2, xs: 3, sm: 4, md: 6 } },
  emoji: { size: 64, cols: { base: 4, xs: 5, sm: 8, md: 10 } },
};

interface ChatStickerTabProps {
  items: ChatSticker[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

export default function ChatStickerTab({
  items,
  loading,
  error,
  onRetry,
}: ChatStickerTabProps) {
  const [search, setSearch] = useState('');
  const filters = useChipFilters(FILTER_KEYS);
  const kinds = filters.selected.kinds as ChatStickerKind[];
  useSearchParamText(setSearch);

  const matches = useMemo(
    () => filterChatStickers(items, search, kinds),
    [items, search, kinds],
  );
  const groups = CHAT_STICKER_KIND_ORDER.map((value) => ({
    kind: value,
    items: matches.filter((item) => item.kind === value),
  })).filter((group) => group.items.length > 0);

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      errorTitle="Could not load chat stickers"
      hasData={items.length > 0}
      emptyMessage="No chat sticker data available yet."
      loadingFallback={<CardGridLoading cardHeight={160} />}
    >
      <FilteredListShell
        count={matches.length}
        noun="chat sticker"
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search chat stickers..."
        filterContent={
          <EntityFilter
            groups={FILTER_GROUPS}
            selected={filters.selected}
            onChange={filters.setGroup}
            onClear={filters.reset}
          />
        }
        filterCount={filters.filterCount}
        filterOpen={filters.filterOpen}
        onFilterToggle={filters.toggleFilter}
        onResetFilters={() => {
          filters.reset();
          setSearch('');
        }}
      >
        {groups.map((group) => {
          const { size, cols } = KIND_LAYOUT[group.kind];
          return (
            <Stack key={group.kind} gap="sm">
              <Title order={2} size="h3">
                {CHAT_STICKER_KIND_LABEL[group.kind]}
              </Title>
              <SimpleGrid cols={cols} spacing="sm">
                {group.items.map((item) => (
                  <EntitySummaryCard
                    key={item.slug}
                    title={item.name}
                    mediaHeight={size}
                    media={
                      <SafeImage
                        src={getChatStickerImage(item.slug)}
                        alt={item.name}
                        w={size}
                        h={size}
                        fit="contain"
                        loading="lazy"
                      />
                    }
                    titleAccessory={
                      <RegionBadges
                        isGlobal={item.is_global}
                        machineTranslated={item.machine_translated}
                      />
                    }
                  />
                ))}
              </SimpleGrid>
            </Stack>
          );
        })}
      </FilteredListShell>
    </ListPageShell>
  );
}
