import {
  getBossArt,
  getBossPortrait,
  getBossSkillIcon,
  getCharacterSkinAsset,
} from '@/assets';
import ChangeHistory from '@/components/common/ChangeHistory';
import DetailPageHero from '@/components/common/DetailPageHero';
import DetailPageNavigation from '@/components/common/DetailPageNavigation';
import DetailPageTitle from '@/components/common/DetailPageTitle';
import LastUpdated from '@/components/common/LastUpdated';
import RichText from '@/components/common/RichText';
import SkillTagBadges from '@/components/common/SkillTagBadges';
import { DetailPageLoading } from '@/components/layout/PageLoadingSkeleton';
import SectionJumpNav from '@/components/layout/SectionJumpNav';
import EntityNotFound from '@/components/ui/EntityNotFound';
import FactionTag from '@/components/ui/FactionTag';
import PageFetchError from '@/components/ui/PageFetchError';
import RegionBadges from '@/components/ui/RegionBadges';
import TwOnlyNotice from '@/components/common/TwOnlyNotice';
import ResourceBadge from '@/components/ui/ResourceBadge';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import CharacterTag from '@/features/characters/components/CharacterTag';
import type { Boss } from '@/features/wiki/bosses/types';
import {
  BOSS_MODE_LABEL,
  bossPath,
  isFactionSlug,
} from '@/features/wiki/bosses/utils';
import type { StatusEffect } from '@/features/wiki/status-effects/types';
import {
  useBossChanges,
  useBosses,
  useStatusEffects,
} from '@/features/wiki/hooks/use-wiki-data';
import { useAdjacentItems, useDarkMode, useGradientAccent } from '@/hooks';
import {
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
import { useParams } from 'react-router';
import { formatDateRange } from '@/utils/timestamps';

const SKILL_ICON_SIZE = 48;
const PORTRAIT_SIZE = 96;
const KEY_ART_MAX_HEIGHT = 420;

const BOSS_SECTIONS = [
  { id: 'boss-overview', label: 'Overview' },
  { id: 'boss-strategy', label: 'Strategy' },
  { id: 'boss-skills', label: 'Skills' },
  { id: 'boss-rules', label: 'Event rules' },
  { id: 'boss-runs', label: 'Event runs' },
  { id: 'boss-levels', label: 'Levels' },
  { id: 'boss-history', label: 'History' },
];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <StaticSurface id={id} p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="sm">
        <Title order={2} size="h3">
          {title}
        </Title>
        {children}
      </Stack>
    </StaticSurface>
  );
}

function SkillList({
  boss,
  statusEffects,
}: {
  boss: Boss;
  statusEffects: StatusEffect[];
}) {
  return (
    <Stack gap="md">
      {boss.skills.map((skill, index) => (
        <Group
          key={`${skill.name}-${index}`}
          gap="sm"
          wrap="nowrap"
          align="flex-start"
        >
          {skill.icon && (
            <SafeImage
              src={getBossSkillIcon(skill.icon)}
              alt=""
              w={SKILL_ICON_SIZE}
              h={SKILL_ICON_SIZE}
              fit="contain"
              loading="lazy"
              style={{ flexShrink: 0 }}
            />
          )}
          <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
            <Text fw={700}>{skill.name}</Text>
            <SkillTagBadges tags={skill.tags} />
            <RichText text={skill.description} statusEffects={statusEffects} />
          </Stack>
        </Group>
      ))}
    </Stack>
  );
}

function LevelTable({ boss }: { boss: Boss }) {
  return (
    <Table.ScrollContainer minWidth={480}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Level</Table.Th>
            <Table.Th>Recommended level</Table.Th>
            <Table.Th>Boss power</Table.Th>
            <Table.Th>First-clear rewards</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {boss.levels?.map((level) => (
            <Table.Tr key={level.level}>
              <Table.Td>{level.level}</Table.Td>
              <Table.Td>{level.recommended_level ?? '—'}</Table.Td>
              <Table.Td>{level.boss_power?.toLocaleString() ?? '—'}</Table.Td>
              <Table.Td>
                <Group gap={4}>
                  {level.first_clear_rewards?.map((reward) => (
                    <ResourceBadge
                      key={reward.resource_slug}
                      slug={reward.resource_slug}
                      quantity={reward.quantity}
                    />
                  )) ?? '—'}
                </Group>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

export default function BossDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const isDark = useDarkMode();
  const { accent } = useGradientAccent();
  const bosses = useBosses();
  const { data: statusEffects } = useStatusEffects();
  const { data: changesData } = useBossChanges();

  const boss = useMemo(
    () => bosses.data.find((entry) => entry.slug === slug),
    [bosses.data, slug],
  );
  const { previousItem, nextItem } = useAdjacentItems(
    bosses.data,
    boss,
    (entry) => ({ label: entry.name, path: bossPath(entry.slug) }),
  );

  if (bosses.loading) return <DetailPageLoading />;
  if (bosses.error) {
    return (
      <PageFetchError
        title="Could not load the boss"
        message={bosses.error.message}
        onRetry={bosses.retry}
      />
    );
  }
  if (!boss) {
    return (
      <EntityNotFound
        entityType="Boss"
        name={slug}
        backLabel="Back to Bosses"
        backPath="/bosses"
      />
    );
  }

  const hasArt = boss.mode !== 'boss_challenge';
  const skinCard =
    boss.character_slug && boss.skin_slug
      ? getCharacterSkinAsset(boss.character_slug, boss.skin_slug, 'card')
      : undefined;

  return (
    <Box>
      <DetailPageHero
        isDark={isDark}
        qualityColor={accent.primary}
        secondaryColor={accent.secondary}
        reportEntityType="boss"
        breadcrumbItems={[
          { label: 'Bosses', path: '/bosses' },
          { label: boss.name },
        ]}
      >
        <Group gap="md" wrap="nowrap" align="center">
          <SafeImage
            src={getBossPortrait(boss.slug)}
            alt=""
            w={PORTRAIT_SIZE}
            h={PORTRAIT_SIZE}
            fit="contain"
            style={{ flexShrink: 0 }}
          />
          <Stack gap={6}>
            <DetailPageTitle>{boss.name}</DetailPageTitle>
            <LastUpdated timestamp={boss.last_updated} />
            <Group gap="xs">
              <Badge variant="light" color={accent.primary}>
                {BOSS_MODE_LABEL[boss.mode]}
              </Badge>
              {boss.upcoming && (
                <Badge variant="light" color="blue">
                  Upcoming
                </Badge>
              )}
              {boss.character_slug && (
                <CharacterTag slug={boss.character_slug} size="sm" />
              )}
              <RegionBadges
                isGlobal={boss.is_global}
                machineTranslated={boss.machine_translated}
                context="detail"
              />
            </Group>
          </Stack>
        </Group>
      </DetailPageHero>

      <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
        <TwOnlyNotice isGlobal={boss.is_global} subject="This boss" />
        <SectionJumpNav sections={BOSS_SECTIONS} hiddenFrom="md" />
        <Stack gap="lg">
          {hasArt && (
            <SafeImage
              src={getBossArt(boss.slug)}
              alt={`${boss.name} key art`}
              radius="md"
              fit="cover"
              mah={KEY_ART_MAX_HEIGHT}
            />
          )}
          {(boss.description ||
            boss.faction_slug ||
            boss.bonus_factions?.length) && (
            <Section id="boss-overview" title="Overview">
              {boss.description && (
                <RichText
                  text={boss.description}
                  statusEffects={statusEffects}
                />
              )}
              {isFactionSlug(boss.faction_slug) && (
                <Group gap="xs">
                  <Text size="sm">Only this faction may be deployed:</Text>
                  <FactionTag faction={boss.faction_slug} />
                </Group>
              )}
              {boss.bonus_factions?.length ? (
                <Group gap="xs">
                  <Text size="sm">Bonus damage against this boss:</Text>
                  {boss.bonus_factions.filter(isFactionSlug).map((faction) => (
                    <FactionTag key={faction} faction={faction} />
                  ))}
                </Group>
              ) : null}
            </Section>
          )}
          {skinCard && (
            <SafeImage
              src={skinCard}
              alt={`${boss.name} skin`}
              radius="md"
              fit="contain"
              mah={480}
            />
          )}
          {boss.strategy && (
            <Section id="boss-strategy" title="Strategy">
              <RichText text={boss.strategy} statusEffects={statusEffects} />
            </Section>
          )}
          {boss.skills.length > 0 && (
            <Section id="boss-skills" title="Skills">
              <SkillList boss={boss} statusEffects={statusEffects} />
            </Section>
          )}
          {boss.rules?.length ? (
            <Section id="boss-rules" title="Event rules">
              {boss.rules.map((rule) => (
                <RichText
                  key={rule}
                  text={rule}
                  statusEffects={statusEffects}
                />
              ))}
            </Section>
          ) : null}
          {boss.events?.length ? (
            <Section id="boss-runs" title="Event runs">
              {boss.events.map((event, index) => (
                <Group key={`${event.name}-${index}`} gap="xs">
                  <Text fw={600}>{event.name}</Text>
                  <Text size="sm" c="dimmed">
                    {event.start_date && event.end_date
                      ? formatDateRange(event.start_date, event.end_date)
                      : 'Recurring'}
                  </Text>
                </Group>
              ))}
            </Section>
          ) : null}
          {boss.levels?.length ? (
            <Section id="boss-levels" title="Levels">
              <LevelTable boss={boss} />
              {boss.endless_stage && (
                <Text size="sm" c="dimmed">
                  This boss also has an endless stage.
                </Text>
              )}
            </Section>
          ) : null}
        </Stack>
        {changesData[boss.slug] && (
          <Box id="boss-history">
            <ChangeHistory history={changesData[boss.slug]} />
          </Box>
        )}
        <DetailPageNavigation previousItem={previousItem} nextItem={nextItem} />
      </Container>
    </Box>
  );
}
