import { useChangelog } from '@/features/wiki/hooks/use-wiki-data';
import { useGradientAccent, usePageSize, useTabParam } from '@/hooks';
import { getPageSizeStorageKey, usePagination } from '@/hooks/use-pagination';
import ListPageHeader from '@/components/layout/ListPageHeader';
import { Container, Stack, Tabs } from '@mantine/core';
import { useMemo, useState } from 'react';
import SiteUpdatesTab from './SiteUpdatesTab';
import DataHistoryTab from './DataHistoryTab';
import { useToggleSet } from './use-toggle-set';
import { PAGE_SIZES, PAGE_WIDTH } from '@/constants/ui';
import { getLatestTimestamp } from '@/utils';

export default function Changelog() {
  const { accent } = useGradientAccent();
  const { data: changelog, loading, error, retry } = useChangelog();
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp(changelog),
    [changelog],
  );
  const [activeTab, handleTabChange] = useTabParam('tab', 'site', [
    'site',
    'data',
  ]);
  // Data History fetches on mount, so defer it until the tab is first opened
  // and keep it mounted afterwards to preserve its filters and page.
  const [dataTabVisited, setDataTabVisited] = useState(activeTab === 'data');
  if (activeTab === 'data' && !dataTabVisited) setDataTabVisited(true);
  const {
    set: expandedEntries,
    toggle: toggleEntry,
    clear: clearEntries,
  } = useToggleSet<number>();

  const { pageSize, setPageSize, pageSizeOptions } = usePageSize(
    PAGE_SIZES.FEED.OPTIONS,
    {
      defaultSize: PAGE_SIZES.FEED.DEFAULT,
      storageKey: getPageSizeStorageKey('changelog:site'),
    },
  );

  const { page, setPage, totalPages, offset } = usePagination(
    changelog.length,
    pageSize,
    String(changelog.length),
  );
  const paginatedChangelog = changelog.slice(offset, offset + pageSize);

  return (
    <Container size={PAGE_WIDTH.READING} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="lg">
        <ListPageHeader
          title="Changelog"
          timestamp={mostRecentUpdate}
          description="Track updates to the Dragon Traveler Wiki"
        />

        <Tabs value={activeTab} onChange={handleTabChange}>
          <Tabs.List>
            <Tabs.Tab value="site">Site Updates</Tabs.Tab>
            <Tabs.Tab value="data">Data History</Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="site" pt="md">
            <SiteUpdatesTab
              loading={loading}
              error={error}
              onRetry={retry}
              changelog={changelog}
              paginatedChangelog={paginatedChangelog}
              offset={offset}
              expandedEntries={expandedEntries}
              onToggleEntry={toggleEntry}
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              onClearExpanded={clearEntries}
              pageSize={pageSize}
              pageSizeOptions={pageSizeOptions}
              onPageSizeChange={setPageSize}
              accent={accent}
            />
          </Tabs.Panel>

          <Tabs.Panel value="data" pt="md">
            {dataTabVisited && <DataHistoryTab />}
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
