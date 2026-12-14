import ListPageHeader from '@/components/layout/ListPageHeader';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import DataFetchError from '@/components/ui/DataFetchError';
import StatCard from '@/components/ui/StatCard';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import {
  giftPoints,
  giftsToClose,
  maxPointsIntoLevel,
  planAffection,
  sortLevels,
} from '@/features/calculators/affection/affection-model';
import AffectionCharacterSelect from '@/features/calculators/affection/components/AffectionCharacterSelect';
import AffectionGiftInputTable from '@/features/calculators/affection/components/AffectionGiftInputTable';
import AffectionGiftTierTable from '@/features/calculators/affection/components/AffectionGiftTierTable';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import type { Character } from '@/features/characters/types';
import {
  useAffectionGifts,
  useAffectionLevels,
  useAffectionRewards,
} from '@/features/wiki/hooks/use-wiki-data';
import { useGradientAccent, useIsMobile } from '@/hooks';
import { useRegionFiltered } from '@/hooks/use-region-filter';
import { getLatestTimestamp, parseNumberInput } from '@/utils';
import {
  Alert,
  Anchor,
  Button,
  Container,
  Group,
  NumberInput,
  Progress,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import {
  IoFlag,
  IoGift,
  IoHeart,
  IoInformationCircleOutline,
  IoTrendingUp,
} from 'react-icons/io5';
import { Link } from 'react-router';

export default function AffectionCalculatorPage() {
  const { accent } = useGradientAccent();
  const isMobile = useIsMobile();
  const levelsResult = useAffectionLevels();
  const giftsResult = useAffectionGifts();
  const tracksResult = useAffectionRewards();
  const { data: allCharacters } = useCharacters();

  const levels = useMemo(
    () => sortLevels(levelsResult.data),
    [levelsResult.data],
  );
  const gifts = giftsResult.data;
  const affectionSlugs = useMemo(
    () => new Set(tracksResult.data.map((track) => track.slug)),
    [tracksResult.data],
  );
  const characters = useRegionFiltered(
    useMemo(
      () => allCharacters.filter((c) => affectionSlugs.has(c.slug)),
      [allCharacters, affectionSlugs],
    ),
  );

  const [character, setCharacter] = useState<Character | null>(null);
  const [currentLevel, setCurrentLevel] = useState<number | null>(null);
  const [targetLevel, setTargetLevel] = useState<number | null>(null);
  const [pointsIntoLevel, setPointsIntoLevel] = useState<number | null>(null);
  const [giftCounts, setGiftCounts] = useState<Record<string, number>>({});

  const firstLevel = levels[0]?.level;
  const maxLevel = levels[levels.length - 1]?.level;
  const effectiveCurrent = currentLevel ?? firstLevel;
  const effectiveTarget = targetLevel ?? maxLevel;
  const partialMax =
    effectiveCurrent == null ? 0 : maxPointsIntoLevel(levels, effectiveCurrent);

  const ownedPoints = giftPoints(gifts, giftCounts);
  const ownedGiftCount = Object.values(giftCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const plan =
    effectiveCurrent == null || effectiveTarget == null
      ? null
      : planAffection(levels, {
          currentLevel: effectiveCurrent,
          pointsIntoLevel: pointsIntoLevel ?? 0,
          targetLevel: effectiveTarget,
          ownedPoints,
        });
  const tiers = useMemo(
    () => giftsToClose(gifts, plan ? plan.remaining : 0),
    [gifts, plan],
  );
  const progress =
    plan && plan.needed > 0
      ? Math.min(
          100,
          (Math.min(plan.ownedPoints, plan.needed) / plan.needed) * 100,
        )
      : 0;

  const levelOptions = levels.map((level) => ({
    value: String(level.level),
    label: `${level.name} • ${level.points.toLocaleString()} total`,
  }));
  const factions = character?.factions ?? null;
  const lastUpdated = useMemo(
    () =>
      getLatestTimestamp([
        ...levelsResult.data,
        ...gifts,
        ...tracksResult.data,
      ]),
    [levelsResult.data, gifts, tracksResult.data],
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="lg">
        <ListPageHeader title="Affection Calculator" timestamp={lastUpdated}>
          <DataCorrectionButton entityType="affection calculator" />
        </ListPageHeader>

        <Alert
          variant="light"
          color={accent.primary}
          icon={<IoInformationCircleOutline />}
          title="How to use"
        >
          Pick a current and target affection level, then enter the gifts you
          own to see how far they get you. Every total uses each gift's base
          points from the game data. Picking a character marks the gifts their
          factions favour, but the game data gives no bonus value for favourite
          gifts, so none is added here. See{' '}
          <Anchor component={Link} to="/affection">
            Affection
          </Anchor>{' '}
          for every gift and level.
        </Alert>

        {levelsResult.error && (
          <DataFetchError
            title="Could not load affection levels"
            message={levelsResult.error.message}
            onRetry={levelsResult.retry}
          />
        )}
        {giftsResult.error && (
          <DataFetchError
            title="Could not load affection gifts"
            message={giftsResult.error.message}
            onRetry={giftsResult.retry}
          />
        )}

        <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
          <Stack gap="md">
            <Title order={2} size="h3">
              <Group gap="xs">
                <IoHeart />
                Affection Goal
              </Group>
            </Title>

            {levelsResult.loading ? (
              <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                {[0, 1, 2].map((key) => (
                  <Skeleton key={key} height={62} radius="sm" />
                ))}
              </SimpleGrid>
            ) : (
              <Stack gap="md">
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <AffectionCharacterSelect
                    characters={characters}
                    value={character}
                    onChange={setCharacter}
                  />
                </SimpleGrid>
                <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                  <Select
                    label="Current level"
                    data={levelOptions}
                    value={
                      effectiveCurrent == null ? null : String(effectiveCurrent)
                    }
                    onChange={(value) => {
                      setCurrentLevel(value ? Number(value) : null);
                      setPointsIntoLevel(null);
                    }}
                    allowDeselect={false}
                    searchable
                    nothingFoundMessage="No level found"
                  />
                  <NumberInput
                    hideControls={isMobile}
                    label="Points into current level"
                    description={
                      partialMax > 0
                        ? `0 to ${partialMax.toLocaleString()}`
                        : 'Max level reached'
                    }
                    value={pointsIntoLevel ?? ''}
                    placeholder="0"
                    onChange={(value) => {
                      const parsed = parseNumberInput(value);
                      setPointsIntoLevel(
                        parsed == null ? null : Math.min(partialMax, parsed),
                      );
                    }}
                    min={0}
                    max={partialMax}
                    disabled={partialMax === 0}
                    allowNegative={false}
                    allowDecimal={false}
                    thousandSeparator=","
                  />
                  <Select
                    label="Target level"
                    data={levelOptions}
                    value={
                      effectiveTarget == null ? null : String(effectiveTarget)
                    }
                    onChange={(value) =>
                      setTargetLevel(value ? Number(value) : null)
                    }
                    allowDeselect={false}
                    searchable
                    nothingFoundMessage="No level found"
                  />
                </SimpleGrid>
              </Stack>
            )}

            {!levelsResult.loading && levels.length > 0 && !plan && (
              <Alert color="red" variant="light" title="Invalid selection">
                {effectiveCurrent === maxLevel
                  ? `Lv. ${maxLevel} is the highest affection level.`
                  : 'The target level must be higher than the current level.'}
              </Alert>
            )}

            {plan && (
              <SimpleGrid cols={3} spacing={{ base: 6, sm: 'sm' }}>
                <StatCard
                  icon={<IoFlag size={16} />}
                  title="Points needed"
                  value={plan.needed}
                  color={accent.primary}
                  subtitle={`Lv. ${effectiveCurrent} to Lv. ${effectiveTarget}`}
                />
                <StatCard
                  icon={<IoHeart size={16} />}
                  title="Current total"
                  value={plan.currentTotal}
                  color={accent.secondary}
                />
                <StatCard
                  icon={<IoTrendingUp size={16} />}
                  title="Target total"
                  value={plan.targetTotal}
                  color="teal"
                />
              </SimpleGrid>
            )}
          </Stack>
        </StaticSurface>

        {plan && (
          <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
            <Stack gap="md">
              <Group justify="space-between" align="center" wrap="wrap">
                <Title order={2} size="h3">
                  <Group gap="xs">
                    <IoGift />
                    Your Gifts
                  </Group>
                </Title>
                <Button
                  variant="subtle"
                  size="xs"
                  disabled={ownedGiftCount === 0}
                  onClick={() => setGiftCounts({})}
                >
                  Clear gifts
                </Button>
              </Group>

              <Stack gap={6}>
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    Progress to Lv. {effectiveTarget}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {Math.min(plan.ownedPoints, plan.needed).toLocaleString()} /{' '}
                    {plan.needed.toLocaleString()} ({progress.toFixed(1)}%)
                  </Text>
                </Group>
                <Progress
                  value={progress}
                  size="lg"
                  radius="md"
                  color={progress >= 100 ? 'teal' : accent.primary}
                />
              </Stack>

              <SimpleGrid cols={3} spacing={{ base: 6, sm: 'sm' }}>
                <StatCard
                  icon={<IoGift size={16} />}
                  title="Gift points"
                  value={plan.ownedPoints}
                  color={accent.primary}
                  subtitle={`${ownedGiftCount.toLocaleString()} ${ownedGiftCount === 1 ? 'gift' : 'gifts'}`}
                />
                <StatCard
                  icon={<IoTrendingUp size={16} />}
                  title="Level reached"
                  value={`Lv. ${plan.reached.level}`}
                  color={accent.secondary}
                  subtitle={
                    plan.reached.pointsToNext == null
                      ? 'Max level'
                      : `${plan.reached.pointsToNext.toLocaleString()} points to Lv. ${plan.reached.level + 1}`
                  }
                />
                <StatCard
                  icon={<IoFlag size={16} />}
                  title={plan.remaining > 0 ? 'Still needed' : 'Left over'}
                  value={plan.remaining > 0 ? plan.remaining : plan.surplus}
                  color={plan.remaining > 0 ? 'orange' : 'teal'}
                  subtitle={
                    plan.remaining > 0
                      ? `points to Lv. ${effectiveTarget}`
                      : plan.reached.overflow > 0
                        ? `${plan.reached.overflow.toLocaleString()} past the max level`
                        : `points past Lv. ${effectiveTarget}`
                  }
                />
              </SimpleGrid>

              {giftsResult.loading ? (
                <Skeleton height={320} radius="sm" />
              ) : (
                <AffectionGiftInputTable
                  gifts={gifts}
                  counts={giftCounts}
                  onCountChange={(slug, count) =>
                    setGiftCounts((previous) => ({
                      ...previous,
                      [slug]: count,
                    }))
                  }
                  favouriteFactions={factions ?? []}
                  compact={isMobile}
                />
              )}
            </Stack>
          </StaticSurface>
        )}

        {plan && plan.remaining > 0 && tiers.length > 0 && (
          <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
            <Stack gap="md">
              <Title order={2} size="h3">
                <Group gap="xs">
                  <IoFlag />
                  Gifts to Close the Gap
                </Group>
              </Title>
              <Text size="sm" c="dimmed">
                How many gifts of one point value cover the{' '}
                {plan.remaining.toLocaleString()} points still needed
                {ownedPoints > 0 ? ' after the gifts you own' : ''}.
                Higher-value gifts close the gap in fewer gifts.
                {character &&
                  ` Only general gifts and those ${character.name}'s factions favour are listed by name.`}
              </Text>
              <AffectionGiftTierTable
                tiers={tiers}
                favouriteFactions={factions}
              />
            </Stack>
          </StaticSurface>
        )}
      </Stack>
    </Container>
  );
}
