import DetailPageHero from '@/components/common/DetailPageHero';
import DetailPageNavigation from '@/components/common/DetailPageNavigation';
import DetailPageTitle from '@/components/common/DetailPageTitle';
import { DetailPageLoading } from '@/components/layout/PageLoadingSkeleton';
import EntityNotFound from '@/components/ui/EntityNotFound';
import PageFetchError from '@/components/ui/PageFetchError';
import RegionBadges from '@/components/ui/RegionBadges';
import QualityIcon from '@/components/ui/QualityIcon';
import ResourceBadge from '@/components/ui/ResourceBadge';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import { buildCharacterByIdentityMap } from '@/features/characters/utils/character-route';
import {
  useLoreChapters,
  useMainStory,
} from '@/features/wiki/hooks/use-wiki-data';
import StoryTeamLineup from '@/features/wiki/main-story/components/StoryTeamLineup';
import type {
  IdleRewards,
  MainStoryChapter,
  StoryStage,
} from '@/features/wiki/main-story/types';
import {
  buildStoryStageMap,
  formatRange,
  gearDropLabel,
  hasLineups,
  mainStoryPath,
  stageLabel,
} from '@/features/wiki/main-story/utils';
import { useAdjacentItems, useDarkMode, useGradientAccent } from '@/hooks';
import { isQuality } from '@/utils/quality';
import {
  Anchor,
  Badge,
  Box,
  Container,
  Group,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router';

type StoryStages = ReturnType<typeof buildStoryStageMap>;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <StaticSurface p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Title order={2} size="h3">
          {title}
        </Title>
        {description && (
          <Text size="sm" c="dimmed">
            {description}
          </Text>
        )}
        {children}
      </Stack>
    </StaticSurface>
  );
}

function StoryLink({
  slug,
  storyStages,
}: {
  slug?: string;
  storyStages: StoryStages;
}) {
  if (!slug) return <>—</>;
  const stage = storyStages.get(slug);
  if (!stage) return <>—</>;
  return stage.script ? (
    <Anchor component={Link} to={`/lore/scripts/${stage.script}`} size="sm">
      {stage.name}
    </Anchor>
  ) : (
    <Text size="sm">{stage.name}</Text>
  );
}

function StageTable({
  chapter,
  storyStages,
}: {
  chapter: MainStoryChapter;
  storyStages: StoryStages;
}) {
  return (
    <Table.ScrollContainer minWidth={640}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Stage</Table.Th>
            <Table.Th>Required power</Table.Th>
            <Table.Th>Enemy power</Table.Th>
            <Table.Th>Story</Table.Th>
            <Table.Th>Rewards</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {chapter.stages.map((stage) => (
            <Table.Tr key={stage.stage}>
              <Table.Td style={{ whiteSpace: 'nowrap' }}>
                <Stack gap={0}>
                  <Text size="sm" fw={600}>
                    {stageLabel(chapter.chapter, stage.stage)}
                  </Text>
                  {stage.server_day !== undefined && (
                    <Text size="xs" c="dimmed">
                      Server day {stage.server_day}
                    </Text>
                  )}
                </Stack>
              </Table.Td>
              <Table.Td>{stage.required_power.toLocaleString()}</Table.Td>
              <Table.Td style={{ whiteSpace: 'nowrap' }}>
                <Stack gap={0}>
                  {stage.teams.map((team, index) => (
                    <Text key={index} size="sm">
                      {stage.teams.length > 1 ? `Team ${index + 1}: ` : ''}
                      {team.power.toLocaleString()}
                    </Text>
                  ))}
                </Stack>
              </Table.Td>
              <Table.Td>
                <StoryLink slug={stage.story} storyStages={storyStages} />
              </Table.Td>
              <Table.Td>
                <Group gap={4}>
                  {stage.rewards.map((reward) => (
                    <ResourceBadge
                      key={reward.resource_slug}
                      slug={reward.resource_slug}
                      quantity={reward.quantity}
                    />
                  ))}
                </Group>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function IdleRewardsTable({ rewards }: { rewards: IdleRewards }) {
  return (
    <Stack gap="sm">
      {rewards.resources.length > 0 && (
        <Group gap="xs">
          {rewards.resources.map((income) => (
            <Group key={income.resource_slug} gap={4} wrap="nowrap">
              <ResourceBadge slug={income.resource_slug} />
              <Text size="sm">{formatRange(income.min, income.max)}</Text>
            </Group>
          ))}
        </Group>
      )}
      {rewards.drops.length > 0 && (
        <Table.ScrollContainer minWidth={420}>
          <Table striped verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Drop</Table.Th>
                <Table.Th>Rate</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rewards.drops.map((drop, index) => (
                <Table.Tr key={index}>
                  <Table.Td>
                    {drop.gear_quality ? (
                      <Group gap={6} wrap="nowrap">
                        {isQuality(drop.gear_quality) && (
                          <QualityIcon quality={drop.gear_quality} size={18} />
                        )}
                        <Anchor component={Link} to="/gear" size="sm">
                          {gearDropLabel(drop)}
                        </Anchor>
                      </Group>
                    ) : (
                      <Group gap={4}>
                        {drop.items?.map((item) => (
                          <ResourceBadge
                            key={item.resource_slug}
                            slug={item.resource_slug}
                          />
                        ))}
                      </Group>
                    )}
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: 'nowrap' }}>
                    {formatRange(drop.min_rate, drop.max_rate)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Stack>
  );
}

function StageLineups({
  chapter,
  stage,
  storyStages,
  characterByIdentity,
}: {
  chapter: MainStoryChapter;
  stage: StoryStage;
  storyStages: StoryStages;
  characterByIdentity: ReturnType<typeof buildCharacterByIdentityMap>;
}) {
  return (
    <Stack gap="xs">
      <Group gap="xs" align="baseline">
        <Title order={3} size="h4">
          Stage {stageLabel(chapter.chapter, stage.stage)}
        </Title>
        {stage.story && (
          <StoryLink slug={stage.story} storyStages={storyStages} />
        )}
      </Group>
      <Table.ScrollContainer minWidth={480}>
        <Table striped verticalSpacing="xs">
          <Table.Tbody>
            {stage.teams.map((team, index) => (
              <Table.Tr key={index}>
                <Table.Td w={120}>
                  <Stack gap={0} style={{ whiteSpace: 'nowrap' }}>
                    <Text size="sm" fw={600}>
                      Team {index + 1}
                    </Text>
                    <Text size="xs" c="dimmed">
                      Power {team.power.toLocaleString()}
                    </Text>
                  </Stack>
                </Table.Td>
                <Table.Td>
                  <StoryTeamLineup
                    enemies={team.enemies ?? []}
                    characterByIdentity={characterByIdentity}
                    monsterIconFolder="main_story"
                  />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}

export default function MainStoryDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const isDark = useDarkMode();
  const { accent } = useGradientAccent();
  const chapters = useMainStory();
  const { data: loreChapters } = useLoreChapters();
  const { data: characters } = useCharacters();

  const chapter = useMemo(
    () => chapters.data.find((entry) => entry.slug === slug),
    [chapters.data, slug],
  );
  const storyStages = useMemo(
    () => buildStoryStageMap(loreChapters),
    [loreChapters],
  );
  const characterByIdentity = useMemo(
    () => buildCharacterByIdentityMap(characters),
    [characters],
  );
  const { previousItem, nextItem } = useAdjacentItems(
    chapters.data,
    chapter,
    (entry) => ({ label: entry.name, path: mainStoryPath(entry.slug) }),
  );

  if (chapters.loading) return <DetailPageLoading />;
  if (chapters.error) {
    return (
      <PageFetchError
        title="Could not load the chapter"
        message={chapters.error.message}
        onRetry={chapters.retry}
      />
    );
  }
  if (!chapter) {
    return (
      <EntityNotFound
        entityType="Chapter"
        name={slug}
        backLabel="Back to Main Story"
        backPath="/main-story"
      />
    );
  }

  const lineupStages = chapter.stages.filter(hasLineups);

  return (
    <Box>
      <DetailPageHero
        isDark={isDark}
        qualityColor={accent.primary}
        secondaryColor={accent.secondary}
        breadcrumbItems={[
          { label: 'Main Story', path: '/main-story' },
          { label: chapter.name },
        ]}
      >
        <Stack gap={6}>
          <DetailPageTitle>{chapter.name}</DetailPageTitle>
          <Group gap="xs">
            <Badge variant="light" color={accent.primary}>
              Chapter {chapter.chapter}
            </Badge>
            <Badge variant="light" color="gray">
              {chapter.stage_count} stages
            </Badge>
            <RegionBadges
              isGlobal={chapter.is_global}
              machineTranslated={chapter.machine_translated}
              context="detail"
            />
          </Group>
        </Stack>
      </DetailPageHero>

      <Container size={PAGE_WIDTH.READING} py={{ base: 'lg', sm: 'xl' }}>
        <Stack gap="lg">
          {lineupStages.length > 0 && (
            <Section
              title="Enemy lineups"
              description="Enemies of the chapter's final stage and of the stages its story is played in. Later stages field more than one team."
            >
              {lineupStages.map((stage) => (
                <StageLineups
                  key={stage.stage}
                  chapter={chapter}
                  stage={stage}
                  storyStages={storyStages}
                  characterByIdentity={characterByIdentity}
                />
              ))}
            </Section>
          )}
          {chapter.idle_rewards && (
            <Section
              title="Patrol rewards"
              description="Idle income and drops while patrolling in this chapter, from its first to its last stage; they rise at every boss stage. Gear drops are one random piece of plain gear. Rates are raw game values: higher drops more often, but their unit is not confirmed."
            >
              <IdleRewardsTable rewards={chapter.idle_rewards} />
            </Section>
          )}
          <Section
            title="Boss stages"
            description="Every fourth stage, led by a stronger enemy, plus the final and story stages. Enemy power is the total of each team's enemies."
          >
            <StageTable chapter={chapter} storyStages={storyStages} />
          </Section>
        </Stack>
        <DetailPageNavigation previousItem={previousItem} nextItem={nextItem} />
      </Container>
    </Box>
  );
}
