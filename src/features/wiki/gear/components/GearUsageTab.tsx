import { Badge, Table, Text } from '@mantine/core';
import DataTable from '@/components/ui/DataTable';
import { getGearIcon } from '@/assets';
import EntityTableLinkCell from '@/components/common/EntityTableLinkCell';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { ViewModeLoading } from '@/components/layout/PageLoadingSkeleton';
import type { Character } from '@/features/characters/types';
import { IMAGE_SIZE } from '@/constants/ui';
import SafeImage from '@/components/ui/SafeImage';
import SortableTh from '@/components/ui/SortableTh';
import GearTypeTag from '@/features/wiki/gear/components/GearTypeTag';
import { getGearSetName, getGearSetPath } from '@/features/wiki/gear/utils';
import type { Gear, GearSet } from '@/features/wiki/gear/types';
import type { useMobileTooltip } from '@/hooks';
import type {
  EntityUsage,
  UsageQualityFilter,
} from '@/features/wiki/usage/entity-usage';
import UsageCharacterPortraits from '@/features/wiki/usage/components/UsageCharacterPortraits';
import UsageFilterControls from '@/features/wiki/usage/components/UsageFilterControls';
import { useGradientAccent } from '@/hooks';

type GearItemUsage = EntityUsage<Gear, Character>;

interface GearUsageTabProps {
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  gearSets: GearSet[];
  gearSetBySlug: Map<string, GearSet>;
  filteredGearItemUsage: GearItemUsage[];
  usageEligibleCharacters: Character[];
  usageFilterCount: number;
  usageFilterOpen: boolean;
  onUsageFilterToggle: () => void;
  usageSearch: string;
  onUsageSearchChange: (value: string) => void;
  onResetUsageFilters: () => void;
  usageQualityFilter: UsageQualityFilter;
  onUsageQualityFilterChange: (value: UsageQualityFilter) => void;
  usageQualityOptions: { value: UsageQualityFilter; label: string }[];
  usageSortCol: string | null;
  usageSortDir: 'asc' | 'desc';
  onUsageSort: (col: string) => void;
  usagePageItems: GearItemUsage[];
  expandedUsageItems: Set<string>;
  onToggleExpandedUsageItem: (slug: string) => void;
  usagePage: number;
  usageTotalPages: number;
  onUsagePageChange: (page: number) => void;
  usagePageSize: number;
  usagePageSizeOptions: readonly number[];
  onUsagePageSizeChange: (pageSize: number) => void;
  tooltipProps: ReturnType<typeof useMobileTooltip>;
}

export default function GearUsageTab({
  loading,
  error,
  onRetry,
  gearSets,
  gearSetBySlug,
  filteredGearItemUsage,
  usageEligibleCharacters,
  usageFilterCount,
  usageFilterOpen,
  onUsageFilterToggle,
  usageSearch,
  onUsageSearchChange,
  onResetUsageFilters,
  usageQualityFilter,
  onUsageQualityFilterChange,
  usageQualityOptions,
  usageSortCol,
  usageSortDir,
  onUsageSort,
  usagePageItems,
  expandedUsageItems,
  onToggleExpandedUsageItem,
  usagePage,
  usageTotalPages,
  onUsagePageChange,
  usagePageSize,
  usagePageSizeOptions,
  onUsagePageSizeChange,
  tooltipProps,
}: GearUsageTabProps) {
  const { accent } = useGradientAccent();
  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      errorTitle="Could not load gear usage"
      hasData={gearSets.length > 0}
      emptyMessage="No gear set data available yet."
      loadingFallback={
        <ViewModeLoading
          viewMode="list"
          listType="table"
          withToolbar
          showPagination
        />
      }
    >
      <FilteredListShell
        count={filteredGearItemUsage.length}
        noun="gear item"
        countDetail={
          <>
            {' '}
            · based on {usageEligibleCharacters.length}{' '}
            {usageEligibleCharacters.length === 1 ? 'character' : 'characters'}
          </>
        }
        search={usageSearch}
        onSearchChange={onUsageSearchChange}
        searchPlaceholder="Search by gear or set..."
        filterContent={
          <UsageFilterControls
            filterCount={usageFilterCount}
            onReset={onResetUsageFilters}
            qualityFilter={usageQualityFilter}
            onQualityFilterChange={onUsageQualityFilterChange}
            qualityOptions={usageQualityOptions}
            accent={accent}
          />
        }
        filterCount={usageFilterCount}
        filterOpen={usageFilterOpen}
        onFilterToggle={onUsageFilterToggle}
        onResetFilters={onResetUsageFilters}
        emptyMessage="No gear matches the current filters."
        page={usagePage}
        totalPages={usageTotalPages}
        onPageChange={onUsagePageChange}
        pageSize={usagePageSize}
        pageSizeOptions={usagePageSizeOptions}
        onPageSizeChange={onUsagePageSizeChange}
      >
        <DataTable minWidth={800} highlightOnHover stickyHeader>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Icon</Table.Th>
              <SortableTh
                sortKey="name"
                sortCol={usageSortCol}
                sortDir={usageSortDir}
                onSort={onUsageSort}
              >
                Name
              </SortableTh>
              <SortableTh
                sortKey="type"
                sortCol={usageSortCol}
                sortDir={usageSortDir}
                onSort={onUsageSort}
              >
                Type
              </SortableTh>
              <SortableTh
                sortKey="set"
                sortCol={usageSortCol}
                sortDir={usageSortDir}
                onSort={onUsageSort}
              >
                Set
              </SortableTh>
              <SortableTh
                sortKey="count"
                sortCol={usageSortCol}
                sortDir={usageSortDir}
                onSort={onUsageSort}
              >
                Characters
              </SortableTh>
              <Table.Th>Used By</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {usagePageItems.map(
              ({ item, characters: usingCharacters, count, percentage }) => {
                const iconSrc = getGearIcon(item.type, item.slug);
                const setName = getGearSetName(item, gearSetBySlug);
                return (
                  <Table.Tr key={item.slug}>
                    <Table.Td>
                      {iconSrc && (
                        <SafeImage
                          src={iconSrc}
                          alt={item.name}
                          w={IMAGE_SIZE.PORTRAIT_SM}
                          h={IMAGE_SIZE.PORTRAIT_SM}
                          fit="contain"
                          loading="lazy"
                        />
                      )}
                    </Table.Td>
                    <EntityTableLinkCell to={getGearSetPath(item)}>
                      {item.name}
                    </EntityTableLinkCell>
                    <Table.Td>
                      <GearTypeTag type={item.type} />
                    </Table.Td>
                    <Table.Td>
                      {setName && (
                        <Badge
                          variant="light"
                          size="sm"
                          color={accent.secondary}
                        >
                          {setName}
                        </Badge>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" size="sm" color={accent.tertiary}>
                        {count} ({percentage}%)
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {usingCharacters.length > 0 ? (
                        <UsageCharacterPortraits
                          itemSlug={item.slug}
                          characters={usingCharacters}
                          expanded={expandedUsageItems.has(item.slug)}
                          onToggleExpanded={() =>
                            onToggleExpandedUsageItem(item.slug)
                          }
                          tooltipProps={tooltipProps}
                        />
                      ) : (
                        <Text size="sm" c="dimmed">
                          —
                        </Text>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              },
            )}
          </Table.Tbody>
        </DataTable>
      </FilteredListShell>
    </ListPageShell>
  );
}
