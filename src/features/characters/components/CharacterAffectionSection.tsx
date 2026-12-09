import { getAvatarIcon } from '@/assets';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { IMAGE_SIZE } from '@/constants/ui';
import type { AffectionReward } from '@/features/wiki/affection/types';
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
import type { FactionSlug } from '@/types/faction';
import type { Quality } from '@/types/quality';
import { Anchor, Badge, Group, Stack, Table, Text, Title } from '@mantine/core';
import { useMemo } from 'react';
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

export default function CharacterAffectionSection({
  characterSlug,
  factions,
  quality,
}: {
  characterSlug: string;
  factions: FactionSlug[];
  quality: Quality;
}) {
  const { data: tracks } = useAffectionRewards();
  const { data: gifts } = useAffectionGifts();
  const { data: avatarList } = useAvatars();
  const { data: dateList } = useLoreDates();
  const { data: trialList } = useHeartTrials();
  const { data: battleSets } = useHeartTrialBattles();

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
  const avatars = useMemo(
    () => new Map(avatarList.map((avatar) => [avatar.slug, avatar])),
    [avatarList],
  );
  const dates = useMemo(
    () => new Map(dateList.map((date) => [date.slug, date])),
    [dateList],
  );

  const trials = useMemo(
    () => heartTrialsForCharacter(trialList, characterSlug, quality),
    [trialList, characterSlug, quality],
  );

  const battles = useMemo(() => {
    const names = new Map(trialList.map((trial) => [trial.difficulty, trial]));
    const set = battleSets.find((entry) => entry.slug === characterSlug);
    return (set?.battles ?? []).map((battle) => ({
      battle,
      trial: names.get(battle.difficulty),
    }));
  }, [battleSets, trialList, characterSlug]);

  if (
    levels.length === 0 &&
    favouriteGifts.length === 0 &&
    trials.length === 0
  ) {
    return null;
  }
  return (
    <Stack gap="md" id="affection-section">
      <Group gap="sm" justify="space-between">
        <Title order={2} size="h3">
          Affection
        </Title>
        <Anchor component={Link} to="/affection" size="sm">
          Gifts and levels
        </Anchor>
      </Group>
      <StaticSurface p={{ base: 'md', sm: 'lg' }}>
        <Stack gap="md">
          {levels.length > 0 && (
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
          )}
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
            </Stack>
          )}
          {battles.length > 0 && (
            <Stack gap="xs">
              <Text size="sm" fw={600}>
                Heart Trial enemies
              </Text>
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
            </Stack>
          )}
        </Stack>
      </StaticSurface>
    </Stack>
  );
}
