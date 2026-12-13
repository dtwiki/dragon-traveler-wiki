import {
  ActionIcon,
  Alert,
  Button,
  Container,
  Group,
  Menu,
  SegmentedControl,
  Stack,
  Tabs,
  Text,
} from '@mantine/core';
import {
  IoCheckmark,
  IoCloseCircleOutline,
  IoEllipsisHorizontal,
  IoInformationCircleOutline,
} from 'react-icons/io5';
import { FilterSection } from '@/components/common/FilterControls';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { ViewModeLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import SuggestModal from '@/components/tools/SuggestModal';
import TabCount from '@/components/ui/TabCount';
import { CODE_GRID_COLS, IMAGE_SIZE, PAGE_WIDTH } from '@/constants/ui';
import CodeBulkModals from '@/features/wiki/codes/components/CodeBulkModals';
import CodeCollection from '@/features/wiki/codes/components/CodeCollection';
import CodeRewardSummary from '@/features/wiki/codes/components/CodeRewardSummary';
import { useCodesPage } from '@/features/wiki/codes/hooks/use-codes-page';
import {
  buildCodeRewardFields,
  CODE_FIELDS,
} from '@/features/wiki/codes/suggestion-fields';
import {
  useFilterPanel,
  useGradientAccent,
  useIsMobile,
  useMobileTooltip,
} from '@/hooks';
import {
  CODE_VIEW_OPTIONS,
  DEFAULT_CODE_VIEW,
  type CodeView,
} from '@/features/wiki/codes/code-catalog';
import type { Code } from '@/features/wiki/codes/types';
import type { Resource } from '@/features/wiki/resources/types';
import { useMemo } from 'react';

export default function CodesPageContent({
  codes,
  resources,
  loading,
  error,
  onRetry,
}: {
  codes: Code[];
  resources: Resource[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}) {
  const { accent } = useGradientAccent();
  const tooltipProps = useMobileTooltip();
  const isMobile = useIsMobile();
  const page = useCodesPage(codes);
  const rewardFields = useMemo(
    () => buildCodeRewardFields(resources),
    [resources],
  );

  const { isOpen: filterOpen, toggle: toggleFilter } = useFilterPanel();

  const bulkActions = isMobile ? (
    <Menu position="bottom-end" shadow="md" withinPortal>
      <Menu.Target>
        <ActionIcon variant="default" size="lg" aria-label="Bulk actions">
          <IoEllipsisHorizontal size={IMAGE_SIZE.ICON_MD} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          leftSection={<IoCheckmark size={14} />}
          onClick={page.openMarkAll}
        >
          Mark All Redeemed
        </Menu.Item>
        <Menu.Item
          color="red"
          leftSection={<IoCloseCircleOutline size={14} />}
          onClick={page.openClearAll}
        >
          Clear All Redeemed
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  ) : (
    <>
      <Button
        size="xs"
        variant="light"
        color={accent.primary}
        leftSection={<IoCheckmark size={14} />}
        onClick={page.openMarkAll}
      >
        Mark All Redeemed
      </Button>
      <Button
        size="xs"
        variant="light"
        color="red"
        leftSection={<IoCloseCircleOutline size={14} />}
        onClick={page.openClearAll}
      >
        Clear All Redeemed
      </Button>
    </>
  );

  const results = (
    <>
      <CodeRewardSummary
        tab={page.tab}
        view={page.view}
        opened={page.rewardsOpen}
        onToggle={page.toggleRewards}
        unclaimedRewards={page.unclaimedRewards}
        claimedRewards={page.claimedRewards}
        accentColor={accent.primary}
      />
      <CodeCollection
        codes={page.pageItems}
        viewMode={page.viewMode}
        redeemed={page.redeemed}
        onToggleRedeemed={page.toggleRedeemed}
        accentColor={accent.primary}
        tooltipProps={tooltipProps}
      />
    </>
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader title="Codes" timestamp={page.mostRecentUpdate}>
          <Group gap="xs">
            <SuggestModal
              buttonLabel="Suggest a Code"
              modalTitle="Suggest a New Code"
              issueTitle="[Code] New code suggestion"
              fields={CODE_FIELDS}
              arrayFields={rewardFields}
              excludeFromJson={['source']}
            />
            <ExportButton data={codes} filename="codes.json" />
            <DataCorrectionButton entityType="code" />
          </Group>
        </ListPageHeader>

        <Alert
          icon={<IoInformationCircleOutline size={20} />}
          title="How to redeem"
          color={accent.primary}
          variant="light"
        >
          <Text size="sm">
            Codes are redeemed in-game via{' '}
            <strong>Settings &gt; Redeem Code</strong>. Each code can only be
            used once per account. Codes are case-sensitive and must be entered
            without leading or trailing spaces.
          </Text>
        </Alert>

        <Tabs value={page.tab} onChange={page.setTab}>
          <Tabs.List>
            <Tabs.Tab
              value="active"
              rightSection={<TabCount count={page.activeCount} />}
            >
              Active Codes
            </Tabs.Tab>
            <Tabs.Tab
              value="expired"
              rightSection={<TabCount count={page.expiredCount} />}
            >
              Expired Codes
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={onRetry}
          hasData={codes.length > 0}
          emptyMessage="No codes have been added yet."
          errorTitle="Could not load codes"
          loadingFallback={
            <ViewModeLoading
              viewMode={page.viewMode}
              cards={9}
              cardHeight={180}
              gridCols={CODE_GRID_COLS}
              showPagination
              label="Loading codes"
            />
          }
        >
          <FilteredListShell
            count={page.filtered.length}
            noun="code"
            search={page.search}
            onSearchChange={page.setSearch}
            searchPlaceholder="Search codes..."
            viewMode={page.viewMode}
            onViewModeChange={page.setViewMode}
            filterContent={
              <FilterSection label="Codes">
                <SegmentedControl
                  value={page.view}
                  onChange={(value) => page.setView(value as CodeView)}
                  data={CODE_VIEW_OPTIONS}
                  color={accent.primary}
                  size="xs"
                />
              </FilterSection>
            }
            filterCount={page.view === DEFAULT_CODE_VIEW ? 0 : 1}
            filterOpen={filterOpen}
            onFilterToggle={toggleFilter}
            actions={bulkActions}
            emptyMessage={page.emptyState.message}
            onResetFilters={() => {
              page.setSearch('');
              page.setView('all');
            }}
            resetLabel="Show all codes"
            gridContent={results}
            tableContent={results}
            page={page.page}
            totalPages={page.totalPages}
            onPageChange={page.setPage}
            pageSize={page.pageSize}
            pageSizeOptions={page.pageSizeOptions}
            onPageSizeChange={page.setPageSize}
          />
        </ListPageShell>
        <CodeBulkModals page={page} accentColor={accent.primary} />
      </Stack>
    </Container>
  );
}
