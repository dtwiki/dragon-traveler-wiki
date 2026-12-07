import { getLoreLetterImage } from '@/assets';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { Badge, Group, SimpleGrid, Spoiler, Stack, Text } from '@mantine/core';
import type { LoreLetter } from '../types';
import { withPlayerName } from '../utils';

interface LettersTabProps {
  letters: LoreLetter[];
  /** Stage names by slug, to say where a letter unlocks. */
  stageNames: Map<string, string>;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

/** Letters characters write to the player. */
export default function LettersTab({
  letters,
  stageNames,
  loading,
  error,
  onRetry,
}: LettersTabProps) {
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
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
        {letters.map((letter) => (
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
              <Spoiler
                maxHeight={140}
                showLabel="Read more"
                hideLabel="Show less"
              >
                <Text size="sm" style={{ whiteSpace: 'pre-line' }}>
                  {withPlayerName(letter.text)}
                </Text>
              </Spoiler>
            </Stack>
          </StaticSurface>
        ))}
      </SimpleGrid>
    </ListPageShell>
  );
}
