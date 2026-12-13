import { getAvatarIcon } from '@/assets';
import { LoadingRegion } from '@/components/layout/PageLoadingSkeleton';
import DataFetchError from '@/components/ui/DataFetchError';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import CollapsibleSectionCard from '@/components/ui/CollapsibleSectionCard';
import { IMAGE_SIZE } from '@/constants/ui';
import type {
  AffectionReward,
  HeartTrial,
} from '@/features/wiki/affection/types';
import HeartTrialBattleTable from '@/features/wiki/affection/components/HeartTrialBattleTable';
import HeartTrialTable from '@/features/wiki/affection/components/HeartTrialTable';
import {
  groupRewardsByLevel,
  heartTrialsForCharacter,
} from '@/features/wiki/affection/utils';
import type { Avatar } from '@/features/wiki/cosmetics/types';
import {
  useAffectionGifts,
  useAffectionRewards,
  useAvatars,
  useHeartTrialBattles,
  useHeartTrials,
  useLoreDates,
} from '@/features/wiki/hooks/use-wiki-data';
import type { LoreDate } from '@/features/wiki/lore/types';
import { useGradientAccent, useNearViewport } from '@/hooks';
import type { FactionSlug } from '@/types/faction';
import type { Quality } from '@/types/quality';
import { retryFailedDataSources } from '@/utils/retry-failed-data-sources';
import {
  Anchor,
  Badge,
  Box,
  Button,
  Group,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

function RewardLine({
  reward,
  avatars,
  dates,
}: {
  reward: AffectionReward;
  avatars: Map<string, Avatar>;
  dates: Map<string, LoreDate>;
}) {
  if (reward.kind === 'avatar' && reward.avatar_slug) {
    const avatar = avatars.get(reward.avatar_slug);
    return (
      <Group gap="xs" wrap="nowrap">
        <SafeImage
          src={getAvatarIcon(reward.avatar_slug)}
          alt=""
          w={IMAGE_SIZE.PORTRAIT_SM}
          h={IMAGE_SIZE.PORTRAIT_SM}
          fit="contain"
        />
        <Text size="sm">{avatar?.name ?? 'Avatar'}</Text>
      </Group>
    );
  }
  if (reward.kind === 'date' && reward.date_slug) {
    const date = dates.get(reward.date_slug);
    const label = `Date: ${date?.name ?? reward.date_slug}`;
    return date?.script ? (
      <Anchor component={Link} to={`/lore/scripts/${date.script}`} size="sm">
        {label}
      </Anchor>
    ) : (
      <Text size="sm">{label}</Text>
    );
  }
  if (reward.kind === 'item' && reward.resource_slug) {
    return (
      <Group gap="xs">
        <ResourceBadge slug={reward.resource_slug} quantity={reward.quantity} />
      </Group>
    );
  }
  return <Text size="sm">{reward.description}</Text>;
}

function LoadingRows({ rows, label }: { rows: number; label: string }) {
  return (
    <LoadingRegion label={label}>
      <Stack gap="xs">
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} height={36} radius="sm" />
        ))}
      </Stack>
    </LoadingRegion>
  );
}

/** Reward table; mounting it fetches the avatar and date files it names. */
function AffectionRewardLevels({
  levels,
}: {
  levels: [number, AffectionReward[]][];
}) {
  const avatarsResult = useAvatars();
  const datesResult = useLoreDates();
  const avatars = useMemo(
    () => new Map(avatarsResult.data.map((avatar) => [avatar.slug, avatar])),
    [avatarsResult.data],
  );
  const dates = useMemo(
    () => new Map(datesResult.data.map((date) => [date.slug, date])),
    [datesResult.data],
  );

  const error = avatarsResult.error ?? datesResult.error;
  if (error) {
    return (
      <DataFetchError
        title="Could not load affection rewards"
        message={error.message}
        onRetry={() =>
          retryFailedDataSources(
            [avatarsResult.error, avatarsResult.retry],
            [datesResult.error, datesResult.retry],
          )
        }
      />
    );
  }
  if (avatarsResult.loading || datesResult.loading) {
    return (
      <LoadingRows rows={levels.length} label="Loading affection rewards" />
    );
  }
  return (
    <Table verticalSpacing="xs">
      <Table.Thead>
        <Table.Tr>
          <Table.Th w={80}>Level</Table.Th>
          <Table.Th>Reward</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {levels.map(([level, rewards]) => (
          <Table.Tr key={level}>
            <Table.Td>
              <Badge variant="light" color="pink">
                Lv. {level}
              </Badge>
            </Table.Td>
            <Table.Td>
              <Stack gap={6}>
                {rewards.map((reward, index) => (
                  <RewardLine
                    key={`${reward.kind}-${index}`}
                    reward={reward}
                    avatars={avatars}
                    dates={dates}
                  />
                ))}
              </Stack>
            </Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}

/** Enemy lineups, mounted on demand because their file covers every character. */
function HeartTrialEnemies({
  characterSlug,
  trialList,
}: {
  characterSlug: string;
  trialList: HeartTrial[];
}) {
  const { data: battleSets, loading, error, retry } = useHeartTrialBattles();
  const battles = useMemo(() => {
    const names = new Map(trialList.map((trial) => [trial.difficulty, trial]));
    const set = battleSets.find((entry) => entry.slug === characterSlug);
    return (set?.battles ?? []).map((battle) => ({
      battle,
      trial: names.get(battle.difficulty),
    }));
  }, [battleSets, trialList, characterSlug]);

  if (error) {
    return (
      <DataFetchError
        title="Could not load Heart Trial enemies"
        message={error.message}
        onRetry={retry}
      />
    );
  }
  if (loading) {
    return <LoadingRows rows={4} label="Loading Heart Trial enemies" />;
  }
  if (battles.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        No enemy lineups are recorded for this character.
      </Text>
    );
  }
  return (
    <HeartTrialBattleTable
      rows={battles.map(({ battle, trial }) => ({
        key: String(battle.difficulty),
        label: (
          <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
            {trial?.name ?? `Difficulty ${battle.difficulty}`}
          </Text>
        ),
        battle,
      }))}
    />
  );
}

function SectionShell({ children }: { children: ReactNode }) {
  const { accent } = useGradientAccent();
  return (
    <CollapsibleSectionCard
      id="affection-section"
      color={accent.primary}
      header={
        <Stack gap={2}>
          <Title order={2} size="h3">
            Affection
          </Title>
          <Text size="sm" c="dimmed">
            Affection level rewards, favourite gifts, and Heart Trial
            difficulties.
          </Text>
        </Stack>
      }
    >
      <Stack gap="md">
        {/* Kept out of the header, which is the collapse toggle button. */}
        <Anchor component={Link} to="/affection" size="sm">
          All gifts and affection levels
        </Anchor>
        {children}
      </Stack>
    </CollapsibleSectionCard>
  );
}

export default function CharacterAffectionSection({
  characterSlug,
  factions,
  quality,
}: {
  characterSlug: string;
  factions: FactionSlug[];
  quality: Quality;
}) {
  const tracksResult = useAffectionRewards();
  const giftsResult = useAffectionGifts();
  const trialsResult = useHeartTrials();
  const { ref, near } = useNearViewport<HTMLDivElement>();
  const [showEnemies, setShowEnemies] = useState(false);
  const tracks = tracksResult.data;
  const gifts = giftsResult.data;
  const trialList = trialsResult.data;

  const track = useMemo(
    () => tracks.find((entry) => entry.slug === characterSlug),
    [tracks, characterSlug],
  );
  const levels = useMemo(
    () => (track ? groupRewardsByLevel(track.rewards) : []),
    [track],
  );
  const favouriteGifts = useMemo(
    () =>
      gifts.filter(
        (gift) => gift.faction_slug && factions.includes(gift.faction_slug),
      ),
    [gifts, factions],
  );
  const trials = useMemo(
    () => heartTrialsForCharacter(trialList, characterSlug, quality),
    [trialList, characterSlug, quality],
  );

  const error = tracksResult.error ?? giftsResult.error ?? trialsResult.error;
  if (error) {
    return (
      <SectionShell>
        <DataFetchError
          title="Could not load affection data"
          message={error.message}
          onRetry={() =>
            retryFailedDataSources(
              [tracksResult.error, tracksResult.retry],
              [giftsResult.error, giftsResult.retry],
              [trialsResult.error, trialsResult.retry],
            )
          }
        />
      </SectionShell>
    );
  }
  if (
    levels.length === 0 &&
    favouriteGifts.length === 0 &&
    trials.length === 0
  ) {
    return null;
  }
  return (
    <SectionShell>
      <Box ref={ref}>
        <Stack gap="md">
          {levels.length > 0 &&
            (near ? (
              <AffectionRewardLevels levels={levels} />
            ) : (
              <LoadingRows
                rows={levels.length}
                label="Loading affection rewards"
              />
            ))}
          {favouriteGifts.length > 0 && (
            <Stack gap="xs">
              <Text size="sm" fw={600}>
                Favourite gifts
              </Text>
              <Group gap="xs">
                {favouriteGifts.map((gift) => (
                  <ResourceBadge key={gift.slug} slug={gift.resource_slug} />
                ))}
              </Group>
            </Stack>
          )}
          {trials.length > 0 && (
            <Stack gap="xs">
              <Group gap="sm" justify="space-between">
                <Text size="sm" fw={600}>
                  Heart Trial
                </Text>
                <Anchor
                  component={Link}
                  to="/affection?tab=heart-trial"
                  size="sm"
                >
                  All difficulties
                </Anchor>
              </Group>
              <HeartTrialTable
                labelHeader="Difficulty"
                rows={trials.map(({ trial, tier }) => ({
                  key: trial.slug,
                  label: (
                    <Stack gap={0} style={{ whiteSpace: 'nowrap' }}>
                      <Text size="sm" fw={600}>
                        {trial.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        Affection Lv. {trial.unlock_level}
                      </Text>
                    </Stack>
                  ),
                  tier,
                }))}
              />
              <Group gap="sm" justify="space-between">
                <Text size="sm" fw={600}>
                  Heart Trial enemies
                </Text>
                <Button
                  variant="subtle"
                  size="compact-sm"
                  aria-expanded={showEnemies}
                  onClick={() => setShowEnemies((shown) => !shown)}
                >
                  {showEnemies ? 'Hide enemies' : 'Show enemies'}
                </Button>
              </Group>
              {showEnemies && (
                <HeartTrialEnemies
                  characterSlug={characterSlug}
                  trialList={trialList}
                />
              )}
            </Stack>
          )}
        </Stack>
      </Box>
    </SectionShell>
  );
}
