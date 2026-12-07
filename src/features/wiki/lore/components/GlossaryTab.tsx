import { getLoreGlossaryImage } from '@/assets';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { useGradientAccent } from '@/hooks';
import {
  Badge,
  Group,
  SegmentedControl,
  SimpleGrid,
  Spoiler,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useState } from 'react';
import { IoSearch } from 'react-icons/io5';
import type { LoreGlossaryCategory, LoreGlossaryEntry } from '../types';
import {
  GLOSSARY_CATEGORY_LABEL,
  GLOSSARY_CATEGORY_ORDER,
  matchesLoreSearch,
} from '../utils';

const ALL = 'all';

interface GlossaryTabProps {
  entries: LoreGlossaryEntry[];
  /** Stage names by slug, to say where an entry unlocks. */
  stageNames: Map<string, string>;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  search: string;
  onSearchChange: (value: string) => void;
}

/** Lore terms, legendary items and the Rings of Power. */
export default function GlossaryTab({
  entries,
  stageNames,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
}: GlossaryTabProps) {
  const { accent } = useGradientAccent();
  const [category, setCategory] = useState<LoreGlossaryCategory | typeof ALL>(
    ALL,
  );
  const visible = entries.filter(
    (entry) =>
      (category === ALL || entry.category === category) &&
      matchesLoreSearch(search, entry.name, entry.description, entry.effect),
  );

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      loadingFallback={<CardGridLoading cardHeight={140} />}
      errorTitle="Could not load the glossary"
      hasData={entries.length > 0}
      emptyMessage="No glossary data available yet."
    >
      <Stack gap="md">
        <Group gap="sm" wrap="wrap">
          <TextInput
            placeholder="Search the glossary..."
            leftSection={<IoSearch />}
            value={search}
            onChange={(event) => onSearchChange(event.currentTarget.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <SegmentedControl
            value={category}
            onChange={(value) =>
              setCategory(value as LoreGlossaryCategory | typeof ALL)
            }
            data={[
              { value: ALL, label: 'All' },
              ...GLOSSARY_CATEGORY_ORDER.map((value) => ({
                value,
                label: GLOSSARY_CATEGORY_LABEL[value],
              })),
            ]}
          />
        </Group>
        {visible.length === 0 && (
          <Text c="dimmed" ta="center" py="xl">
            No glossary entries match.
          </Text>
        )}
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
          {visible.map((entry) => (
            <StaticSurface key={entry.slug} p="sm">
              <Group align="flex-start" wrap="nowrap" gap="sm">
                <SafeImage
                  src={getLoreGlossaryImage(entry.slug)}
                  alt=""
                  w={72}
                  h={72}
                  fit="contain"
                  loading="lazy"
                  style={{ flexShrink: 0 }}
                />
                <Stack gap={4} style={{ minWidth: 0 }}>
                  <Text fw={700}>{entry.name}</Text>
                  <Group gap={4}>
                    <Badge variant="light" color={accent.primary} size="sm">
                      {GLOSSARY_CATEGORY_LABEL[entry.category]}
                    </Badge>
                    {entry.stage && stageNames.has(entry.stage) && (
                      <Badge variant="light" color="gray" size="sm">
                        Unlocked in {stageNames.get(entry.stage)}
                      </Badge>
                    )}
                  </Group>
                  <Spoiler
                    maxHeight={96}
                    showLabel="Show more"
                    hideLabel="Show less"
                  >
                    <Text
                      size="sm"
                      c="dimmed"
                      style={{ whiteSpace: 'pre-line' }}
                    >
                      {entry.description}
                    </Text>
                    {entry.effect && (
                      <Text size="sm" mt={6}>
                        {entry.effect}
                      </Text>
                    )}
                  </Spoiler>
                </Stack>
              </Group>
            </StaticSurface>
          ))}
        </SimpleGrid>
      </Stack>
    </ListPageShell>
  );
}
