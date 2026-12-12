import { getLoreDateCover } from '@/assets';
import EntityFilter from '@/components/common/EntityFilter';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import CharacterTag from '@/features/characters/components/CharacterTag';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import { buildCharacterByIdentityMap } from '@/features/characters/utils/character-route';
import { useChipFilters, useGradientAccent } from '@/hooks';
import { matchesChips } from '@/utils/chip-filters';
import { Badge, Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { useMemo } from 'react';
import { IoBookOutline } from 'react-icons/io5';
import { Link } from 'react-router';
import type { LoreDate } from '../types';
import { DATE_TIER_LABEL, matchesLoreSearch } from '../utils';

const FILTER_KEYS = ['tiers'] as const;
const FILTER_GROUPS = [
  {
    key: 'tiers',
    label: 'Date',
    options: ['1', '2', '3'],
    labelFn: (tier: string) => DATE_TIER_LABEL[Number(tier)],
  },
];

interface DatesTabProps {
  dates: LoreDate[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  search: string;
  onSearchChange: (value: string) => void;
}

/** Character date stories, grouped by character. */
export default function DatesTab({
  dates,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
}: DatesTabProps) {
  const { accent } = useGradientAccent();
  const { data: characters } = useCharacters();
  const filters = useChipFilters(FILTER_KEYS);
  const { tiers } = filters.selected;
  const characterNames = useMemo(() => {
    const byIdentity = buildCharacterByIdentityMap(characters);
    return (slug?: string) => (slug ? byIdentity.get(slug)?.name : undefined);
  }, [characters]);

  const matches = useMemo(
    () =>
      dates.filter(
        (date) =>
          matchesChips(tiers, date.tier) &&
          matchesLoreSearch(
            search,
            date.name,
            date.location,
            characterNames(date.character_slug),
          ),
      ),
    [dates, tiers, search, characterNames],
  );
  const groups = useMemo(() => {
    const byCharacter = new Map<string, LoreDate[]>();
    for (const date of matches) {
      const key = date.character_slug ?? '';
      byCharacter.set(key, [...(byCharacter.get(key) ?? []), date]);
    }
    return [...byCharacter.entries()];
  }, [matches]);

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      loadingFallback={<CardGridLoading cardHeight={200} />}
      errorTitle="Could not load the date stories"
      hasData={dates.length > 0}
      emptyMessage="No date stories available yet."
    >
      <FilteredListShell
        count={matches.length}
        noun="date story"
        pluralNoun="date stories"
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search dates, places and characters..."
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
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
          {groups.map(([character, characterDates]) => (
            <StaticSurface key={character} p="sm">
              <Stack gap="xs">
                {character ? (
                  <Group>
                    <CharacterTag slug={character} />
                  </Group>
                ) : (
                  <Text fw={700}>Other</Text>
                )}
                {characterDates.map((date) => (
                  <Group
                    key={date.slug}
                    justify="space-between"
                    wrap="nowrap"
                    align="center"
                  >
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                      {date.tier === 3 && (
                        <SafeImage
                          src={getLoreDateCover(date.slug)}
                          alt=""
                          w={96}
                          h={54}
                          radius="sm"
                          fit="cover"
                          loading="lazy"
                          style={{ flexShrink: 0 }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" fw={600} lineClamp={1}>
                          {date.name}
                        </Text>
                        <Group gap={4}>
                          <Badge
                            variant="light"
                            color={date.tier === 3 ? accent.primary : 'gray'}
                            size="xs"
                          >
                            {DATE_TIER_LABEL[date.tier] ?? `Tier ${date.tier}`}
                          </Badge>
                          <RegionBadges
                            isGlobal={date.is_global}
                            machineTranslated={date.machine_translated}
                          />
                          {date.location && (
                            <Text size="xs" c="dimmed">
                              {date.location}
                            </Text>
                          )}
                        </Group>
                      </div>
                    </Group>
                    {date.script && (
                      <Button
                        component={Link}
                        to={`/lore/scripts/${date.script}`}
                        size="xs"
                        variant="light"
                        color={accent.primary}
                        leftSection={<IoBookOutline />}
                        style={{ flexShrink: 0 }}
                      >
                        Read
                      </Button>
                    )}
                  </Group>
                ))}
              </Stack>
            </StaticSurface>
          ))}
        </SimpleGrid>
      </FilteredListShell>
    </ListPageShell>
  );
}
