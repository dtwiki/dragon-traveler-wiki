import { getChatStickerImage } from '@/assets';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import {
  Group,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import { IoSearch } from 'react-icons/io5';
import type { ChatSticker, ChatStickerKind } from '../types';
import {
  CHAT_STICKER_KIND_LABEL,
  CHAT_STICKER_KIND_ORDER,
  filterChatStickers,
} from '../utils';

const ALL = 'all';

/** Stickers are 256 px art and emoji 90 px, so each gets its own grid. */
const KIND_LAYOUT: Record<
  ChatStickerKind,
  { size: number; cols: Record<string, number> }
> = {
  sticker: { size: 128, cols: { base: 2, xs: 3, sm: 4, md: 6 } },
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
  const [kind, setKind] = useState<ChatStickerKind | typeof ALL>(ALL);
  useSearchParamText(setSearch);

  const groups = useMemo(() => {
    const matches = filterChatStickers(
      items,
      search,
      kind === ALL ? null : kind,
    );
    return CHAT_STICKER_KIND_ORDER.map((value) => ({
      kind: value,
      items: matches.filter((item) => item.kind === value),
    })).filter((group) => group.items.length > 0);
  }, [items, search, kind]);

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
      <Stack gap="lg">
        <Group gap="sm" wrap="wrap">
          <TextInput
            placeholder="Search chat stickers..."
            leftSection={<IoSearch />}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <SegmentedControl
            value={kind}
            onChange={(value) => setKind(value as ChatStickerKind | typeof ALL)}
            data={[
              { value: ALL, label: 'All' },
              ...CHAT_STICKER_KIND_ORDER.map((value) => ({
                value,
                label: CHAT_STICKER_KIND_LABEL[value],
              })),
            ]}
          />
        </Group>
        {groups.length === 0 && (
          <Text c="dimmed" ta="center" py="xl">
            No chat stickers match.
          </Text>
        )}
        {groups.map((group) => {
          const { size, cols } = KIND_LAYOUT[group.kind];
          return (
            <Stack key={group.kind} gap="sm">
              <Title order={2} size="h3">
                {CHAT_STICKER_KIND_LABEL[group.kind]}
              </Title>
              <SimpleGrid cols={cols} spacing="sm">
                {group.items.map((item) => (
                  <StaticSurface key={item.slug} p="sm">
                    <Stack gap={6} align="center">
                      <SafeImage
                        src={getChatStickerImage(item.slug)}
                        alt={item.name}
                        w={size}
                        h={size}
                        fit="contain"
                        loading="lazy"
                      />
                      <Text size="sm" fw={600} ta="center" lineClamp={2}>
                        {item.name}
                      </Text>
                      <RegionBadges
                        isGlobal={item.is_global}
                        machineTranslated={item.machine_translated}
                      />
                    </Stack>
                  </StaticSurface>
                ))}
              </SimpleGrid>
            </Stack>
          );
        })}
      </Stack>
    </ListPageShell>
  );
}
