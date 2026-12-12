import { CLASS_ICON_MAP } from '@/assets';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import SafeImage from '@/components/ui/SafeImage';
import { CLASS_COLOR } from '@/constants/class-colors';
import { IMAGE_SIZE, PAGE_WIDTH } from '@/constants/ui';
import { useTalentTrees } from '@/features/wiki/hooks/use-wiki-data';
import TalentTreeView from '@/features/wiki/talent-trees/components/TalentTreeView';
import { getLatestTimestamp } from '@/utils';
import {
  resolveTabParam,
  setDefaultOmittingSearchParam,
} from '@/utils/search-param-tabs';
import { Box, Container, Group, Stack, Tabs } from '@mantine/core';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router';

const CLASS_PARAM = 'class';
const NODE_PARAM = 'node';

export default function TalentTreesPage() {
  const { data: trees, loading, error, retry } = useTalentTrees();
  const [searchParams, setSearchParams] = useSearchParams();
  const classSlugs = useMemo(() => trees.map((tree) => tree.slug), [trees]);
  const defaultClass = classSlugs[0] ?? 'guardian';
  const activeClass = resolveTabParam(
    searchParams.get(CLASS_PARAM),
    defaultClass,
    classSlugs,
  );
  const tree = trees.find((entry) => entry.slug === activeClass) ?? trees[0];
  const selectedNode = searchParams.get(NODE_PARAM) ?? undefined;
  const mostRecentUpdate = useMemo(() => getLatestTimestamp(trees), [trees]);

  function selectClass(value: string | null) {
    setSearchParams((previous) => {
      const next = setDefaultOmittingSearchParam(
        previous,
        CLASS_PARAM,
        value,
        defaultClass,
      );
      next.delete(NODE_PARAM);
      return next;
    });
  }

  function selectNode(slug: string | null) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (slug) next.set(NODE_PARAM, slug);
        else next.delete(NODE_PARAM);
        return next;
      },
      { replace: true },
    );
  }

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Talent Trees"
          timestamp={mostRecentUpdate}
          description="Each class's talent tree: the stats, subclasses and passives of every node, what it needs first and what each level costs."
        >
          <Group gap="xs">
            <ExportButton data={trees} filename="talent-trees.json" />
            <DataCorrectionButton entityType="talent tree" />
          </Group>
        </ListPageHeader>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={retry}
          errorTitle="Could not load the talent trees"
          hasData={trees.length > 0}
          emptyMessage="No talent tree data available yet."
          loadingFallback={<CardGridLoading cardHeight={110} />}
        >
          <Tabs
            value={tree?.slug ?? null}
            onChange={selectClass}
            keepMounted={false}
          >
            <Tabs.List>
              {trees.map((entry) => (
                <Tabs.Tab
                  key={entry.slug}
                  value={entry.slug}
                  leftSection={
                    // Class icons are white, so they sit on the class colour
                    // to stay visible in the light scheme.
                    <Box
                      w={24}
                      h={24}
                      bg={`var(--mantine-color-${
                        (CLASS_COLOR as Record<string, string | undefined>)[
                          entry.slug
                        ] ?? 'gray'
                      }-filled)`}
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: '50%',
                      }}
                    >
                      <SafeImage
                        src={
                          (
                            CLASS_ICON_MAP as Record<string, string | undefined>
                          )[entry.slug]
                        }
                        alt=""
                        w={IMAGE_SIZE.ICON_MD}
                        h={IMAGE_SIZE.ICON_MD}
                        fit="contain"
                      />
                    </Box>
                  }
                >
                  {entry.name}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            {tree && (
              <Tabs.Panel value={tree.slug} pt="md">
                <TalentTreeView
                  tree={tree}
                  selectedSlug={selectedNode}
                  onSelect={selectNode}
                />
              </Tabs.Panel>
            )}
          </Tabs>
        </ListPageShell>
      </Stack>
    </Container>
  );
}
