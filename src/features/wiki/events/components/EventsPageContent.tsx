import {
  Alert,
  Container,
  Group,
  ScrollArea,
  Stack,
  Tabs,
  Text,
} from '@mantine/core';
import { IoCalendarOutline, IoInformationCircleOutline } from 'react-icons/io5';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { EventCardsLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import TabCount from '@/components/ui/TabCount';
import { IMAGE_SIZE, PAGE_WIDTH } from '@/constants/ui';
import type { Character } from '@/features/characters/types';
import EventCollection from '@/features/wiki/events/components/EventCollection';
import EventFilter from '@/features/wiki/events/components/EventFilter';
import { useEventsPage } from '@/features/wiki/events/hooks/use-events-page';
import type { GameEvent } from '@/features/wiki/events/types';
import { useGradientAccent } from '@/hooks';
import { formatIsoDate } from '@/utils/timestamps';

const EVENT_TRACKING_START = '2026-03-09';

interface EventsPageContentProps {
  events: GameEvent[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  portraitByReference: Map<string, string>;
  characterByIdentity: Map<string, Character>;
}

export default function EventsPageContent({
  events,
  loading,
  error,
  onRetry,
  portraitByReference,
  characterByIdentity,
}: EventsPageContentProps) {
  const { accent } = useGradientAccent();
  const pageState = useEventsPage(events);
  const filter = (
    <EventFilter
      filters={pageState.filters}
      onChange={pageState.setFilters}
      serverOptions={pageState.serverOptions}
      typeOptions={pageState.typeOptions}
      characterOptions={pageState.characterOptions}
      portraitByReference={portraitByReference}
    />
  );

  const collection = (
    <EventCollection
      entries={pageState.pageItems}
      viewMode={pageState.viewMode}
      characterByIdentity={characterByIdentity}
    />
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader title="Events" timestamp={pageState.mostRecentUpdate}>
          <Group gap="xs">
            <ExportButton data={events} filename="events.json" />
            <DataCorrectionButton entityType="event" />
          </Group>
        </ListPageHeader>

        <Alert
          icon={<IoInformationCircleOutline size={IMAGE_SIZE.ICON_LG} />}
          color={accent.primary}
          variant="light"
        >
          <Text size="sm">
            Event tracking began on{' '}
            <strong>
              <time dateTime={EVENT_TRACKING_START}>
                {formatIsoDate(EVENT_TRACKING_START)}
              </time>
            </strong>
            . Events active before this date may be missing or have incomplete
            start dates.
          </Text>
        </Alert>

        <Tabs value={pageState.tab} onChange={pageState.setTab}>
          <ScrollArea type="auto" scrollbarSize={5} offsetScrollbars>
            <Tabs.List style={{ flexWrap: 'nowrap', minWidth: 'max-content' }}>
              <Tabs.Tab
                value="active"
                rightSection={<TabCount count={pageState.activeCount} />}
              >
                Active Events
              </Tabs.Tab>
              <Tabs.Tab
                value="past"
                rightSection={<TabCount count={pageState.pastCount} />}
              >
                Past Events
              </Tabs.Tab>
            </Tabs.List>
          </ScrollArea>
        </Tabs>

        <ListPageShell
          loading={loading}
          error={error}
          onRetry={onRetry}
          hasData={events.length > 0}
          emptyMessage="No events have been recorded yet."
          emptyIcon={<IoCalendarOutline size={32} />}
          errorTitle="Could not load events"
          loadingFallback={
            <EventCardsLoading viewMode={pageState.viewMode} showPagination />
          }
        >
          <FilteredListShell
            count={pageState.filtered.length}
            noun="event"
            viewMode={pageState.viewMode}
            onViewModeChange={pageState.setViewMode}
            filterContent={filter}
            filterCount={pageState.activeFilterCount}
            filterOpen={pageState.filterOpen}
            onFilterToggle={pageState.toggleFilter}
            onResetFilters={
              pageState.activeFilterCount > 0
                ? pageState.resetFilters
                : undefined
            }
            emptyMessage={
              pageState.activeFilterCount > 0
                ? `No ${pageState.tab} events match the current filters.`
                : pageState.tab === 'active'
                  ? 'There are no active events right now. Check back later!'
                  : 'No past events have been recorded yet.'
            }
            gridContent={collection}
            tableContent={collection}
            page={pageState.page}
            totalPages={pageState.totalPages}
            onPageChange={pageState.setPage}
            pageSize={pageState.pageSize}
            pageSizeOptions={pageState.pageSizeOptions}
            onPageSizeChange={pageState.setPageSize}
          />
        </ListPageShell>
      </Stack>
    </Container>
  );
}
