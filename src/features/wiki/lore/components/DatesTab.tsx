import { getLoreDateCover } from '@/assets';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import CharacterTag from '@/features/characters/components/CharacterTag';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import { buildCharacterByIdentityMap } from '@/features/characters/utils/character-route';
import { useGradientAccent } from '@/hooks';
import {
  Badge,
  Button,
  Group,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import { IoBookOutline, IoSearch } from 'react-icons/io5';
import { Link } from 'react-router';
import type { LoreDate } from '../types';
import { DATE_TIER_LABEL, matchesLoreSearch } from '../utils';

const ALL = 'all';
const TIERS = [1, 2, 3];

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
  const [tier, setTier] = useState<string>(ALL);
  const characterNames = useMemo(() => {
    const byIdentity = buildCharacterByIdentityMap(characters);
    return (slug?: string) => (slug ? byIdentity.get(slug)?.name : undefined);
  }, [characters]);

  const groups = useMemo(() => {
    const byCharacter = new Map<string, LoreDate[]>();
    for (const date of dates) {
      if (tier !== ALL && date.tier !== Number(tier)) continue;
      if (
        !matchesLoreSearch(
          search,
          date.name,
          date.location,
          characterNames(date.character_slug),
        )
      ) {
        continue;
      }
      const key = date.character_slug ?? '';
      byCharacter.set(key, [...(byCharacter.get(key) ?? []), date]);
    }
    return [...byCharacter.entries()];
  }, [dates, tier, search, characterNames]);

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
      <Stack gap="md">
        <Group gap="sm" wrap="wrap">
          <TextInput
            placeholder="Search dates, places and characters..."
            leftSection={<IoSearch />}
            value={search}
            onChange={(event) => onSearchChange(event.currentTarget.value)}
            style={{ flex: 1, minWidth: 220 }}
          />
          <SegmentedControl
            value={tier}
            onChange={setTier}
            data={[
              { value: ALL, label: 'All' },
              ...TIERS.map((value) => ({
                value: String(value),
                label: DATE_TIER_LABEL[value],
              })),
            ]}
          />
        </Group>
        {groups.length === 0 && (
          <Text c="dimmed" ta="center" py="xl">
            No date stories match.
          </Text>
        )}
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
      </Stack>
    </ListPageShell>
  );
}
