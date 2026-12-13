import { getLoreGlossaryImage } from '@/assets';
import EntityFilter from '@/components/common/EntityFilter';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import ExpandableText from '@/components/ui/ExpandableText';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { useChipFilters, useGradientAccent } from '@/hooks';
import { matchesChips } from '@/utils/chip-filters';
import { Badge, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import type { LoreGlossaryCategory, LoreGlossaryEntry } from '../types';
import {
  GLOSSARY_CATEGORY_LABEL,
  GLOSSARY_CATEGORY_ORDER,
  matchesLoreSearch,
} from '../utils';

const FILTER_KEYS = ['categories'] as const;
const FILTER_GROUPS = [
  {
    key: 'categories',
    label: 'Category',
    options: [...GLOSSARY_CATEGORY_ORDER],
    labelFn: (category: string) =>
      GLOSSARY_CATEGORY_LABEL[category as LoreGlossaryCategory],
  },
];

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
  const filters = useChipFilters(FILTER_KEYS);
  const visible = entries.filter(
    (entry) =>
      matchesChips(filters.selected.categories, entry.category) &&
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
      <FilteredListShell
        count={visible.length}
        noun="entry"
        pluralNoun="entries"
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search the glossary..."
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
          onSearchChange('');
        }}
      >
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
                  <ExpandableText lines={4} style={{ whiteSpace: 'pre-line' }}>
                    {entry.description}
                  </ExpandableText>
                  {entry.effect && <Text size="sm">{entry.effect}</Text>}
                </Stack>
              </Group>
            </StaticSurface>
          ))}
        </SimpleGrid>
      </FilteredListShell>
    </ListPageShell>
  );
}
