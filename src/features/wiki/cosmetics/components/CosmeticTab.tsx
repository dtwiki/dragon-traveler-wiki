import type { ChipFilterGroup } from '@/components/common/EntityFilter';
import EntitySummaryCard from '@/components/common/EntitySummaryCard';
import EntityFilter from '@/components/common/EntityFilter';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { ViewModeLoading } from '@/components/layout/PageLoadingSkeleton';
import InlineMarkup from '@/components/ui/InlineMarkup';
import QualityIcon from '@/components/ui/QualityIcon';
import RegionBadges from '@/components/ui/RegionBadges';
import SortableTh from '@/components/ui/SortableTh';
import { getMinWidthStyle } from '@/constants/styles';
import { STORAGE_KEY } from '@/constants/ui';
import { useFilteredPageData, useSearchParamFilter } from '@/hooks';
import {
  Badge,
  Group,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Text,
  type SimpleGridProps,
} from '@mantine/core';
import type { ReactNode } from 'react';
import type { CollectibleBase, CosmeticTabId } from '../types';
import {
  compareCosmetics,
  EMPTY_COSMETIC_FILTERS,
  isUpcoming,
  matchesCosmeticFilters,
  type CosmeticFilters,
} from '../utils';
import { formatIsoDate } from '@/utils/timestamps';

const TODAY = new Date().toISOString().slice(0, 10);

function CosmeticStatusBadges({ item }: { item: CollectibleBase }) {
  return (
    <>
      {isUpcoming(item, TODAY) && (
        <Badge variant="light" color="blue" size="sm">
          Releases{' '}
          <time dateTime={item.release_date ?? undefined}>
            {formatIsoDate(item.release_date ?? '')}
          </time>
        </Badge>
      )}
      {item.tw_release_date && (
        <Badge variant="light" color="gray" size="sm">
          TW release{' '}
          <time dateTime={item.tw_release_date}>
            {formatIsoDate(item.tw_release_date)}
          </time>
        </Badge>
      )}
      {item.hidden && (
        <Badge variant="light" color="gray" size="sm">
          Hidden
        </Badge>
      )}
      {item.animated && (
        <Badge variant="light" color="grape" size="sm">
          Animated
        </Badge>
      )}
    </>
  );
}

interface CosmeticTabProps<T extends CollectibleBase> {
  tab: CosmeticTabId;
  noun: string;
  items: T[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  filterGroups: ChipFilterGroup[];
  gridCols: SimpleGridProps['cols'];
  /** Height of the preview area on grid cards, so cards line up. */
  previewHeight: number;
  renderPreview: (item: T, view: 'grid' | 'table') => ReactNode;
  /** Extra badges, such as an avatar's kind or a series tier. */
  renderMetadata?: (item: T) => ReactNode;
}

/** One cosmetic type as a filterable gallery and table. */
export default function CosmeticTab<T extends CollectibleBase>({
  tab,
  noun,
  items,
  loading,
  error,
  onRetry,
  filterGroups,
  gridCols,
  previewHeight,
  renderPreview,
  renderMetadata,
}: CosmeticTabProps<T>) {
  const {
    filters,
    setFilters,
    resetFilters,
    filterOpen,
    toggleFilter,
    viewMode,
    setViewMode,
    sortCol,
    sortDir,
    handleSort,
    pageItems,
    filtered,
    page,
    setPage,
    totalPages,
    pageSize,
    setPageSize,
    pageSizeOptions,
    activeFilterCount,
  } = useFilteredPageData<T, CosmeticFilters>(items, {
    emptyFilters: EMPTY_COSMETIC_FILTERS,
    storageKeys: {
      filters: `${STORAGE_KEY.COSMETIC_FILTERS}:${tab}`,
      viewMode: STORAGE_KEY.COSMETIC_VIEW_MODE,
      sort: `${STORAGE_KEY.COSMETIC_SORT}:${tab}`,
    },
    defaultViewMode: 'grid',
    filterFn: matchesCosmeticFilters,
    sortFn: compareCosmetics,
  });
  useSearchParamFilter(setFilters);

  const showQuality = items.some((item) => item.quality);
  const showUnlock = items.some((item) => item.unlock);
  const showDescription = items.some((item) => item.description);

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      errorTitle={`Could not load ${noun}s`}
      hasData={items.length > 0}
      emptyMessage={`No ${noun} data available yet.`}
      loadingFallback={
        <ViewModeLoading
          viewMode={viewMode}
          listType="table"
          gridCols={gridCols}
          withToolbar
          showPagination
        />
      }
    >
      <FilteredListShell
        search={filters.search}
        onSearchChange={(value) => setFilters({ ...filters, search: value })}
        searchPlaceholder="Search by name, description or unlock..."
        count={filtered.length}
        noun={noun}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        filterCount={activeFilterCount}
        filterOpen={filterOpen}
        onFilterToggle={toggleFilter}
        onResetFilters={resetFilters}
        filterContent={
          <EntityFilter
            groups={filterGroups}
            selected={{
              qualities: filters.qualities,
              kinds: filters.kinds,
              visibility: filters.visibility,
            }}
            onChange={(key, values) =>
              setFilters({ ...filters, [key]: values })
            }
            onClear={resetFilters}
          />
        }
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        pageSize={pageSize}
        pageSizeOptions={pageSizeOptions}
        onPageSizeChange={setPageSize}
        gridContent={
          <SimpleGrid cols={gridCols} spacing="sm">
            {pageItems.map((item) => {
              const extraUnlock =
                item.unlock && item.unlock !== item.description
                  ? item.unlock
                  : undefined;
              return (
                <EntitySummaryCard
                  key={item.slug}
                  title={item.name}
                  media={renderPreview(item, 'grid')}
                  mediaHeight={previewHeight}
                  titleAccessory={
                    <Group gap={6} wrap="wrap">
                      {item.quality && <QualityIcon quality={item.quality} />}
                      <RegionBadges
                        isGlobal={item.is_global}
                        machineTranslated={item.machine_translated}
                      />
                    </Group>
                  }
                  metadata={
                    <Group gap={4} wrap="wrap">
                      {renderMetadata?.(item)}
                      <CosmeticStatusBadges item={item} />
                    </Group>
                  }
                  description={
                    (item.description || extraUnlock) && (
                      <Stack gap={4}>
                        {item.description && (
                          <Text size="xs" c="dimmed" lineClamp={3}>
                            <InlineMarkup text={item.description} />
                          </Text>
                        )}
                        {extraUnlock && (
                          <Text size="xs" lineClamp={2}>
                            {extraUnlock}
                          </Text>
                        )}
                      </Stack>
                    )
                  }
                />
              );
            })}
          </SimpleGrid>
        }
        tableContent={
          <ScrollArea type="auto" scrollbarSize={6} offsetScrollbars>
            <Table striped highlightOnHover style={getMinWidthStyle(700)}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Preview</Table.Th>
                  <SortableTh
                    sortKey="name"
                    sortCol={sortCol}
                    sortDir={sortDir}
                    onSort={handleSort}
                  >
                    Name
                  </SortableTh>
                  {showQuality && (
                    <SortableTh
                      sortKey="quality"
                      sortCol={sortCol}
                      sortDir={sortDir}
                      onSort={handleSort}
                    >
                      Quality
                    </SortableTh>
                  )}
                  {showDescription && <Table.Th>Description</Table.Th>}
                  {showUnlock && <Table.Th>How to unlock</Table.Th>}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {pageItems.map((item) => (
                  <Table.Tr key={item.slug}>
                    <Table.Td>{renderPreview(item, 'table')}</Table.Td>
                    <Table.Td>
                      <Stack gap={4}>
                        <Text fw={600} size="sm">
                          {item.name}
                        </Text>
                        <Group gap={4}>
                          {renderMetadata?.(item)}
                          <RegionBadges
                            isGlobal={item.is_global}
                            machineTranslated={item.machine_translated}
                          />
                          <CosmeticStatusBadges item={item} />
                        </Group>
                      </Stack>
                    </Table.Td>
                    {showQuality && (
                      <Table.Td>
                        {item.quality && <QualityIcon quality={item.quality} />}
                      </Table.Td>
                    )}
                    {showDescription && (
                      <Table.Td>
                        <Text size="sm" c="dimmed" lineClamp={3}>
                          <InlineMarkup text={item.description ?? ''} />
                        </Text>
                      </Table.Td>
                    )}
                    {showUnlock && (
                      <Table.Td>
                        <Text size="sm" lineClamp={3}>
                          {item.unlock}
                        </Text>
                      </Table.Td>
                    )}
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        }
      />
    </ListPageShell>
  );
}
