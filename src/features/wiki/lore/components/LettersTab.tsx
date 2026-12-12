import { getLoreLetterImage } from '@/assets';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import ExpandableText from '@/components/ui/ExpandableText';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { Badge, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import type { LoreLetter } from '../types';
import { matchesLoreSearch, withPlayerName } from '../utils';

interface LettersTabProps {
  letters: LoreLetter[];
  /** Stage names by slug, to say where a letter unlocks. */
  stageNames: Map<string, string>;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  search: string;
  onSearchChange: (value: string) => void;
}

/** Letters characters write to the player. */
export default function LettersTab({
  letters,
  stageNames,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
}: LettersTabProps) {
  const visible = letters.filter((letter) =>
    matchesLoreSearch(search, letter.name, letter.text),
  );
  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      loadingFallback={<CardGridLoading cardHeight={320} />}
      errorTitle="Could not load the letters"
      hasData={letters.length > 0}
      emptyMessage="No letters available yet."
    >
      <FilteredListShell
        count={visible.length}
        noun="letter"
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search letters..."
        emptyMessage="No letters match the search."
        onResetFilters={() => onSearchChange('')}
        resetLabel="Clear search"
      >
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
          {visible.map((letter) => (
            <StaticSurface key={letter.slug} p="md">
              <Stack gap="sm">
                <SafeImage
                  src={getLoreLetterImage(letter.slug)}
                  alt=""
                  h={180}
                  radius="sm"
                  fit="contain"
                  loading="lazy"
                />
                <Group gap="xs">
                  <Text fw={700}>{letter.name}</Text>
                  {letter.stage && stageNames.has(letter.stage) && (
                    <Badge variant="light" color="gray" size="sm">
                      Unlocked in {stageNames.get(letter.stage)}
                    </Badge>
                  )}
                </Group>
                <ExpandableText
                  lines={6}
                  dimmed={false}
                  style={{ whiteSpace: 'pre-line' }}
                >
                  {withPlayerName(letter.text)}
                </ExpandableText>
              </Stack>
            </StaticSurface>
          ))}
        </SimpleGrid>
      </FilteredListShell>
    </ListPageShell>
  );
}
