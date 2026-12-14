import ListPageHeader from '@/components/layout/ListPageHeader';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import SafeImage from '@/components/ui/SafeImage';
import DataFetchError from '@/components/ui/DataFetchError';
import { QUALITY_ICON_MAP } from '@/assets';
import { getLatestTimestamp, parseNumberInput } from '@/utils';
import StatCard from '@/components/ui/StatCard';
import { StaticSurface } from '@/components/ui/Surface';
import {
  useHeartTrials,
  useStarLevels,
} from '@/features/wiki/hooks/use-wiki-data';
import { useGradientAccent, useIsMobile, useNullableNumber } from '@/hooks';
import { buildStarLevels } from '@/features/wiki/star-levels/star-levels';
import {
  getHeartTrialShardsPerDay,
  getHeartTrialSweeps,
  hasShardChance,
  HEART_TRIAL_QUALITIES,
  SHARD_COPIES_PER_5_STAR,
  SHARDS_PER_DUPE,
  STAR_TIER_BADGE_COLORS,
  type HeartTrialQuality,
  type ShardChance,
} from '@/features/calculators/star-upgrade/star-upgrade-model';
import {
  Alert,
  Anchor,
  Badge,
  Container,
  Divider,
  Group,
  NumberInput,
  Progress,
  SegmentedControl,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { Link } from 'react-router';
import { useMemo, useState } from 'react';
import {
  IoCalendar,
  IoCopy,
  IoDiamond,
  IoHeart,
  IoInformationCircleOutline,
  IoPeople,
  IoStar,
  IoTime,
} from 'react-icons/io5';
import StarUpgradeReferenceTable from '@/features/calculators/star-upgrade/components/StarUpgradeReferenceTable';
import HeartTrialRateTable from '@/features/calculators/star-upgrade/components/HeartTrialRateTable';
import { PAGE_WIDTH } from '@/constants/ui';
import { formatDate } from '@/utils/timestamps';

export default function StarUpgradeCalculatorPage() {
  const { accent } = useGradientAccent();
  const isMobile = useIsMobile();
  const {
    data: rawStarLevels,
    loading: starLevelsLoading,
    error: starLevelsError,
    retry: retryStarLevels,
  } = useStarLevels();
  const starLevels = useMemo(
    () => buildStarLevels(rawStarLevels),
    [rawStarLevels],
  );
  const {
    data: heartTrials,
    error: heartTrialsError,
    retry: retryHeartTrials,
  } = useHeartTrials();

  const [currentValue, setCurrentValue] = useState<string>('');
  const [targetValue, setTargetValue] = useState<string>('');
  const [quality, setQuality] = useState<HeartTrialQuality>('SSR');
  const [shardChance, setShardChance] = useState<ShardChance>('base');
  const [currentCopies, safeCurrentCopies, setCurrentCopies] =
    useNullableNumber(0);
  const [currentShards, setCurrentShards] = useState<number | null>(0);

  // Fall back to first/last level when data loads or user hasn't selected yet
  const effectiveCurrentValue = currentValue || (starLevels[0]?.value ?? '');
  const effectiveTargetValue =
    targetValue || (starLevels[starLevels.length - 1]?.value ?? '');

  const currentIndex = starLevels.findIndex(
    (level) => level.value === effectiveCurrentValue,
  );
  const targetIndex = starLevels.findIndex(
    (level) => level.value === effectiveTargetValue,
  );

  const currentLevel = starLevels[currentIndex] ?? starLevels[0];
  const targetLevel =
    starLevels[targetIndex] ?? starLevels[starLevels.length - 1];

  const isValidSelection =
    currentIndex >= 0 && targetIndex >= 0 && currentIndex < targetIndex;

  const copiesNeeded = isValidSelection
    ? targetLevel.copies - currentLevel.copies
    : 0;
  const fodderNeeded = isValidSelection
    ? targetLevel.fodder - currentLevel.fodder
    : 0;
  const divineCrystalsNeeded = isValidSelection
    ? targetLevel.divineCrystals - currentLevel.divineCrystals
    : 0;

  const sweeps = useMemo(
    () => getHeartTrialSweeps(heartTrials, quality),
    [heartTrials, quality],
  );
  const sweepsHaveChance = hasShardChance(sweeps);
  const shardsPerDay = getHeartTrialShardsPerDay(
    sweeps,
    sweepsHaveChance ? shardChance : 'base',
  );

  const effectiveCopiesNeeded = copiesNeeded * SHARD_COPIES_PER_5_STAR[quality];
  const totalShardsNeeded = effectiveCopiesNeeded * SHARDS_PER_DUPE;
  const safeCurrentShards = currentShards ?? 0;
  const ownedShards = Math.max(
    0,
    safeCurrentCopies * SHARDS_PER_DUPE + safeCurrentShards,
  );
  const shardsRemaining = Math.max(0, totalShardsNeeded - ownedShards);

  const shardProgress =
    totalShardsNeeded > 0
      ? Math.min(
          100,
          (Math.min(ownedShards, totalShardsNeeded) / totalShardsNeeded) * 100,
        )
      : 0;

  const daysNeeded =
    shardsPerDay > 0 ? Math.ceil(shardsRemaining / shardsPerDay) : 0;
  const weeksNeeded = daysNeeded > 0 ? (daysNeeded / 7).toFixed(1) : '0';
  const monthsNeeded = daysNeeded > 0 ? (daysNeeded / 30).toFixed(1) : '0';
  const yearsNeeded = daysNeeded > 0 ? (daysNeeded / 365).toFixed(1) : '0';

  const completionDate = useMemo(() => {
    if (daysNeeded <= 0) return '';
    const date = new Date();
    date.setDate(date.getDate() + daysNeeded);
    return formatDate(date);
  }, [daysNeeded]);

  const lastUpdated = useMemo(
    () => getLatestTimestamp([...rawStarLevels, ...heartTrials]),
    [rawStarLevels, heartTrials],
  );

  const levelOptions = starLevels.map((level) => ({
    value: level.value,
    label: `${level.label} • ${level.copies} ${level.copies === 1 ? 'copy' : 'copies'} / ${level.fodder} fodder`,
  }));

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="lg">
        <ListPageHeader title="Star Upgrade Calculator" timestamp={lastUpdated}>
          <DataCorrectionButton entityType="star upgrade calculator" />
        </ListPageHeader>

        <Alert
          variant="light"
          color={accent.primary}
          icon={<IoInformationCircleOutline />}
          title="How to use"
        >
          Pick your current and target star levels first. The calculator shows
          cumulative requirements, then estimates farming time based on your
          selected quality and current shard stock.
        </Alert>

        {heartTrialsError && (
          <DataFetchError
            title="Could not load Heart Trials"
            message={heartTrialsError.message}
            onRetry={retryHeartTrials}
          />
        )}

        {starLevelsError && (
          <DataFetchError
            title="Could not load star levels"
            message={starLevelsError.message}
            onRetry={retryStarLevels}
          />
        )}

        <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
          <Stack gap="md">
            <Title order={2} size="h3">
              <Group gap="xs">
                <IoStar />
                Upgrade Requirements
              </Group>
            </Title>

            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {starLevelsLoading ? (
                <>
                  <Skeleton height={62} radius="sm" />
                  <Skeleton height={62} radius="sm" />
                </>
              ) : (
                <>
                  <Select
                    label="Current Star Level"
                    data={levelOptions}
                    value={effectiveCurrentValue}
                    onChange={(value) =>
                      setCurrentValue(value ?? starLevels[0]?.value ?? '')
                    }
                    searchable
                    nothingFoundMessage="No level found"
                  />
                  <Select
                    label="Target Star Level"
                    data={levelOptions}
                    value={effectiveTargetValue}
                    onChange={(value) =>
                      setTargetValue(
                        value ?? starLevels[starLevels.length - 1]?.value ?? '',
                      )
                    }
                    searchable
                    nothingFoundMessage="No level found"
                  />
                </>
              )}
            </SimpleGrid>

            {starLevelsLoading ? null : !isValidSelection ? (
              <Alert color="red" variant="light" title="Invalid selection">
                Target star level must be higher than current star level.
              </Alert>
            ) : (
              <>
                <Group gap="xs" wrap="wrap">
                  <Badge
                    color={STAR_TIER_BADGE_COLORS[currentLevel.tier]}
                    variant="light"
                    size="lg"
                  >
                    Current: {currentLevel.label}
                  </Badge>
                  <Badge
                    color={STAR_TIER_BADGE_COLORS[targetLevel.tier]}
                    variant="light"
                    size="lg"
                  >
                    Target: {targetLevel.label}
                  </Badge>
                </Group>

                <SimpleGrid
                  cols={{ base: 2, sm: divineCrystalsNeeded > 0 ? 3 : 2 }}
                  spacing="sm"
                >
                  <StatCard
                    icon={<IoCopy size={16} />}
                    title="5-Star Copies"
                    value={copiesNeeded}
                    color={accent.primary}
                  />
                  <StatCard
                    icon={<IoPeople size={16} />}
                    title="6-Star Fodder"
                    value={fodderNeeded}
                    color={accent.secondary}
                  />
                  {divineCrystalsNeeded > 0 && (
                    <StatCard
                      icon={<IoDiamond size={16} />}
                      title="Divine Crystals"
                      value={divineCrystalsNeeded}
                      color="orange"
                    />
                  )}
                </SimpleGrid>
              </>
            )}
          </Stack>
        </StaticSurface>

        {isValidSelection && copiesNeeded > 0 && (
          <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
            <Stack gap="md">
              <Title order={2} size="h3">
                <Group gap="xs">
                  <IoHeart />
                  Heart Trial Estimator
                </Group>
              </Title>

              <Text size="sm" c="dimmed">
                Each copy takes {SHARDS_PER_DUPE} shards. R and SR shards make
                3- and 4-star copies, so their paths count six and two copies
                per 5-star copy. Each Heart Trial difficulty can be cleared or
                swept once a day; the estimate assumes every sweepable
                difficulty is unlocked and uses expected shards for drops below
                100%. Heart Trial attempts are also capped at 5 to 8 a day for
                the whole account, rising with total affection (a howlkin
                privilege adds 2), so farming several Luminaries at once takes
                longer. See the{' '}
                <Anchor component={Link} to="/affection?tab=heart-trial">
                  Heart Trial rewards
                </Anchor>
                .
              </Text>

              <SegmentedControl
                value={quality}
                onChange={(value) => setQuality(value as HeartTrialQuality)}
                data={HEART_TRIAL_QUALITIES.map((option) => ({
                  value: option,
                  label: (
                    <SafeImage
                      src={QUALITY_ICON_MAP[option]}
                      alt={option}
                      h={18}
                      fit="contain"
                    />
                  ),
                }))}
                fullWidth
              />

              {sweepsHaveChance && sweeps[0] && (
                <Stack gap={4}>
                  <Text size="sm" fw={500}>
                    Shard drop chance
                  </Text>
                  <SegmentedControl
                    value={shardChance}
                    onChange={(value) => setShardChance(value as ShardChance)}
                    data={[
                      { value: 'base', label: `${sweeps[0].chance}%` },
                      {
                        value: 'boosted',
                        label: `${sweeps[0].boostedChance}% (boosted)`,
                      },
                      { value: 'affection20', label: '100% (Affection 20)' },
                    ]}
                    fullWidth
                  />
                  <Text size="xs" c="dimmed">
                    The chance rises to the boosted value at high affection, and
                    to 100% with the Affection 20 perk.
                  </Text>
                </Stack>
              )}

              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <NumberInput
                  hideControls={isMobile}
                  label="Current Copies"
                  description={`Full copies already owned (${SHARDS_PER_DUPE} shards each)`}
                  value={currentCopies ?? ''}
                  onChange={(value) =>
                    setCurrentCopies(parseNumberInput(value))
                  }
                  min={0}
                  step={1}
                  allowNegative={false}
                />
                <NumberInput
                  hideControls={isMobile}
                  label="Current Shards"
                  description="Extra shards beyond full copies"
                  value={currentShards ?? ''}
                  onChange={(value) =>
                    setCurrentShards(
                      parseNumberInput(value) == null
                        ? null
                        : Math.max(
                            0,
                            Math.min(
                              SHARDS_PER_DUPE - 1,
                              parseNumberInput(value) ?? 0,
                            ),
                          ),
                    )
                  }
                  min={0}
                  max={SHARDS_PER_DUPE - 1}
                  step={1}
                  allowNegative={false}
                />
              </SimpleGrid>

              <Stack gap={6}>
                <Group justify="space-between">
                  <Text size="xs" c="dimmed">
                    Shard Progress
                  </Text>
                  <Text size="xs" c="dimmed">
                    {Math.min(ownedShards, totalShardsNeeded)} /{' '}
                    {totalShardsNeeded} ({shardProgress.toFixed(1)}%)
                  </Text>
                </Group>
                <Progress
                  value={shardProgress}
                  size="lg"
                  radius="md"
                  color={shardProgress >= 100 ? 'teal' : accent.primary}
                />
              </Stack>

              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
                <StatCard
                  icon={<IoTime size={16} />}
                  title="Days"
                  value={daysNeeded}
                  color="teal"
                />
                <StatCard
                  icon={<IoTime size={16} />}
                  title="Weeks"
                  value={Number(weeksNeeded)}
                  color="teal"
                />
                <StatCard
                  icon={<IoTime size={16} />}
                  title="Months"
                  value={Number(monthsNeeded)}
                  color="teal"
                />
                <StatCard
                  icon={<IoTime size={16} />}
                  title="Years"
                  value={Number(yearsNeeded)}
                  color="teal"
                />
              </SimpleGrid>

              <SimpleGrid cols={3} spacing="sm">
                <StaticSurface p={{ base: 'xs', sm: 'md' }}>
                  <Stack gap={4} align="center">
                    <Text size="xs" c="dimmed" ta="center">
                      Daily Shards
                    </Text>
                    <Text fw={700} size="lg">
                      {Number(shardsPerDay.toFixed(2))}/day
                    </Text>
                  </Stack>
                </StaticSurface>
                <StaticSurface p={{ base: 'xs', sm: 'md' }}>
                  <Stack gap={4} align="center">
                    <Text size="xs" c="dimmed" ta="center">
                      Total Needed
                    </Text>
                    <Text fw={700} size="lg">
                      {totalShardsNeeded}
                    </Text>
                  </Stack>
                </StaticSurface>
                <StaticSurface p={{ base: 'xs', sm: 'md' }}>
                  <Stack gap={4} align="center">
                    <Text size="xs" c="dimmed" ta="center">
                      Remaining
                    </Text>
                    <Text fw={700} size="lg">
                      {shardsRemaining}
                    </Text>
                  </Stack>
                </StaticSurface>
              </SimpleGrid>

              {daysNeeded > 0 && (
                <StaticSurface p="md">
                  <Group gap="sm" wrap="nowrap">
                    <IoCalendar size={16} />
                    <Stack gap={2}>
                      <Text size="sm" c="dimmed">
                        Estimated completion date
                      </Text>
                      <Text fw={700}>{completionDate}</Text>
                    </Stack>
                  </Group>
                </StaticSurface>
              )}

              <Divider />

              <Stack gap="xs">
                <Text fw={600} size="sm">
                  Sweep Rate Reference
                </Text>
                <HeartTrialRateTable trials={heartTrials} />
              </Stack>
            </Stack>
          </StaticSurface>
        )}

        <StarUpgradeReferenceTable
          levels={starLevels}
          currentIndex={currentIndex}
          targetIndex={targetIndex}
          validSelection={isValidSelection}
          accentColor={accent.primary}
        />
      </Stack>
    </Container>
  );
}
