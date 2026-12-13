import DetailPageHero from '@/components/common/DetailPageHero';
import DetailPageNavigation from '@/components/common/DetailPageNavigation';
import ChangeHistory from '@/components/common/ChangeHistory';
import DetailPageTitle from '@/components/common/DetailPageTitle';
import LastUpdated from '@/components/common/LastUpdated';
import { DetailPageLoading } from '@/components/layout/PageLoadingSkeleton';
import TwOnlyNotice from '@/components/common/TwOnlyNotice';
import EntityNotFound from '@/components/ui/EntityNotFound';
import RegionBadges from '@/components/ui/RegionBadges';
import PageFetchError from '@/components/ui/PageFetchError';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import CharacterTag from '@/features/characters/components/CharacterTag';
import {
  useLoreChapters,
  useLoreDates,
  useLoreScriptChanges,
  useLoreScripts,
} from '@/features/wiki/hooks/use-wiki-data';
import ScriptView from '@/features/wiki/lore/components/ScriptView';
import { countScriptLines, scriptSources } from '@/features/wiki/lore/utils';
import { useAdjacentItems, useDarkMode, useGradientAccent } from '@/hooks';
import { Badge, Box, Container, Group, Stack } from '@mantine/core';
import { useMemo } from 'react';
import { useParams } from 'react-router';

function lorePath(tab: string, search?: string): string {
  const params = new URLSearchParams({ tab });
  if (search) params.set('search', search);
  return `/lore?${params.toString()}`;
}

export default function LoreScriptPage() {
  const { slug } = useParams<{ slug: string }>();
  const isDark = useDarkMode();
  const { accent } = useGradientAccent();
  const scripts = useLoreScripts();
  const chapters = useLoreChapters();
  const dates = useLoreDates();
  const { data: changesData } = useLoreScriptChanges();

  const script = useMemo(
    () => scripts.data.find((entry) => entry.slug === slug),
    [scripts.data, slug],
  );
  const sources = useMemo(() => {
    const scriptBySlug = new Map(
      scripts.data.map((entry) => [entry.slug, entry]),
    );
    return scriptSources(chapters.data, dates.data).map((source) => ({
      ...source,
      slug: source.script,
      is_global: scriptBySlug.get(source.script)?.is_global,
    }));
  }, [scripts.data, chapters.data, dates.data]);
  const source = sources.find((entry) => entry.slug === slug);
  const { previousItem, nextItem } = useAdjacentItems(
    sources,
    source,
    (entry) => ({
      label: entry.name,
      path: `/lore/scripts/${entry.slug}`,
    }),
  );

  const loading = scripts.loading || chapters.loading || dates.loading;
  const error = scripts.error ?? chapters.error ?? dates.error;
  if (loading) return <DetailPageLoading />;
  if (error) {
    return (
      <PageFetchError
        title="Could not load the script"
        message={error.message}
        onRetry={() => {
          scripts.retry();
          chapters.retry();
          dates.retry();
        }}
      />
    );
  }
  if (!script) {
    return (
      <EntityNotFound
        entityType="Script"
        name={slug}
        backLabel="Back to Lore"
        backPath="/lore"
      />
    );
  }

  const isDate = script.kind === 'date';
  const breadcrumbItems = isDate
    ? [
        { label: 'Lore', path: '/lore' },
        { label: 'Dates', path: lorePath('dates') },
        { label: script.name },
      ]
    : [
        { label: 'Lore', path: '/lore' },
        ...(source?.group
          ? [{ label: source.group, path: lorePath('story', source.group) }]
          : []),
        { label: script.name },
      ];

  return (
    <Box>
      <DetailPageHero
        isDark={isDark}
        qualityColor={accent.primary}
        secondaryColor={accent.secondary}
        reportEntityType="lore script"
        size={PAGE_WIDTH.READING}
        breadcrumbItems={breadcrumbItems}
      >
        <Stack gap={6}>
          <DetailPageTitle>{script.name}</DetailPageTitle>
          <LastUpdated timestamp={script.last_updated} />
          <Group gap="sm">
            <Badge variant="light" color={accent.primary}>
              {isDate ? 'Date story' : 'Story stage'}
            </Badge>
            <Badge variant="light" color="gray">
              {countScriptLines(script.lines)} lines
            </Badge>
            {isDate && source?.groupSlug && (
              <CharacterTag slug={source.groupSlug} />
            )}
            <RegionBadges
              isGlobal={script.is_global}
              machineTranslated={script.machine_translated}
              context="detail"
            />
          </Group>
        </Stack>
      </DetailPageHero>

      <Container size={PAGE_WIDTH.READING} py={{ base: 'lg', sm: 'xl' }}>
        <TwOnlyNotice isGlobal={script.is_global} subject="This story" />
        <StaticSurface p={{ base: 'md', sm: 'lg' }}>
          <ScriptView key={script.slug} lines={script.lines} />
        </StaticSurface>
        <ChangeHistory history={changesData[script.slug]} />
        <DetailPageNavigation previousItem={previousItem} nextItem={nextItem} />
      </Container>
    </Box>
  );
}
