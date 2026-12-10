import { useContext, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Collapse,
  Group,
  Stack,
  Text,
  Timeline,
} from '@mantine/core';
import { IoAddCircle, IoCheckmarkCircle, IoCloseCircle } from 'react-icons/io5';
import { ChangeRecordCard } from '@/components/common/ChangeHistory';
import EntityFilter from '@/components/common/EntityFilter';
import {
  FilterChipGroup,
  FilterSection,
} from '@/components/common/FilterControls';
import { ListPageLoading } from '@/components/layout/PageLoadingSkeleton';
import FilterPopoverButton from '@/components/layout/FilterPopoverButton';
import DataFetchError from '@/components/ui/DataFetchError';
import PaginationControl from '@/components/ui/PaginationControl';
import { IMAGE_SIZE } from '@/constants/ui';
import { useFilterPanel, useGradientAccent, usePageSize } from '@/hooks';
import { getPageSizeStorageKey, usePagination } from '@/hooks/use-pagination';
import { LocaleContext } from '@/contexts/locale';
import { changesPath, dataPath } from '@/utils/data-paths';
import type { SupportedLocale } from '@/utils/data-paths';
import type { ChangesFile, FieldDiff } from '@/types/changes';
import { useToggleSet } from './use-toggle-set';

interface DataEvent {
  id: string;
  timestamp: number;
  entityId: string;
  entityName: string;
  category: string;
  categoryLabel: string;
  eventType: 'updated' | 'removed' | 'readded';
  fields?: Record<string, FieldDiff>;
}

// Every data file a hook loads belongs here, except changelog.json (not entity
// data) and lore-scripts.json (its history is mostly whole dialogue scripts, and
// the 4 MB file would be fetched just to resolve names). A unit test enforces this.
const DATA_FILES: { file: string; label: string }[] = [
  { file: 'characters', label: 'Characters' },
  { file: 'artifacts', label: 'Artifacts' },
  { file: 'tier-lists', label: 'Tier Lists' },
  { file: 'teams', label: 'Teams' },
  { file: 'noble-phantasm', label: 'Noble Phantasms' },
  { file: 'relic', label: 'Relics' },
  { file: 'golden-alliances', label: 'Golden Alliances' },
  { file: 'codes', label: 'Codes' },
  { file: 'events', label: 'Events' },
  { file: 'factions', label: 'Factions' },
  { file: 'gear', label: 'Gear' },
  { file: 'gear-sets', label: 'Gear Sets' },
  { file: 'gear-resonance', label: 'Gear Resonance' },
  { file: 'howlkins', label: 'Howlkins' },
  { file: 'howlkin-stars', label: 'Howlkin Stars' },
  { file: 'resources', label: 'Resources' },
  { file: 'status-effects', label: 'Status Effects' },
  { file: 'subclasses', label: 'Subclasses' },
  { file: 'wyrms', label: 'Wyrms' },
  { file: 'wyrmspells', label: 'Wyrmspells' },
  { file: 'useful-links', label: 'Useful Links' },
  { file: 'avatars', label: 'Avatars' },
  { file: 'avatar-frames', label: 'Avatar Frames' },
  { file: 'titles', label: 'Titles' },
  { file: 'badges', label: 'Badges' },
  { file: 'chat-bubbles', label: 'Chat Bubbles' },
  { file: 'halos', label: 'Halos' },
  { file: 'chat-stickers', label: 'Chat Stickers' },
  { file: 'wallpapers', label: 'Wallpapers' },
  { file: 'lobby-themes', label: 'Lobby Themes' },
  { file: 'steward-skins', label: 'Steward Skins' },
  { file: 'guild-emblems', label: 'Guild Emblems' },
  { file: 'music', label: 'Music' },
  { file: 'lore-chapters', label: 'Story Chapters' },
  { file: 'lore-glossary', label: 'Glossary' },
  { file: 'lore-dates', label: 'Date Stories' },
  { file: 'lore-letters', label: 'Letters' },
  { file: 'banners', label: 'Banners' },
  { file: 'bosses', label: 'Bosses' },
  { file: 'talent-trees', label: 'Talent Trees' },
  { file: 'star-charts', label: 'Star Charts' },
  { file: 'runestones', label: 'Runestones' },
  { file: 'runestone-summons', label: 'Runestone Summon' },
  { file: 'oracle-scrolls', label: 'Oracle Scrolls' },
  { file: 'trials', label: 'Trials' },
  { file: 'trial-battles', label: 'Trial Boss Floors' },
  { file: 'rift-weather', label: 'Temporal Rift Weather' },
  { file: 'rift-seasons', label: 'Temporal Rift Seasons' },
  { file: 'affection-rewards', label: 'Affection Rewards' },
  { file: 'affection-gifts', label: 'Affection Gifts' },
  { file: 'affection-levels', label: 'Affection Levels' },
  { file: 'affection-bonuses', label: 'Total Affection' },
  { file: 'heart-trials', label: 'Heart Trials' },
  { file: 'heart-trial-battles', label: 'Heart Trial Battles' },
  { file: 'awakening-quests', label: 'Awakening Quests' },
  { file: 'main-story', label: 'Main Story' },
  { file: 'oaths', label: 'Oaths' },
  { file: 'oath-ratings', label: 'Oath Ratings' },
  { file: 'oath-values', label: 'Oath Values' },
  { file: 'oath-levels', label: 'Oath Levels' },
  { file: 'oath-advancement', label: 'Oath Advanced' },
  { file: 'stellar-power', label: 'Stellar Power' },
  { file: 'dragon-crown', label: 'Dragon Crown' },
  { file: 'item-sources', label: 'Item Sources' },
  { file: 'star-levels', label: 'Star Levels' },
];

// Categories keyed by `slug` in their changes file, with a separate `name` field
// in their data file to resolve for display. Categories not listed here (teams,
// tier-lists, codes, useful-links) are already keyed by their display identifier.
const SLUG_KEYED_FILES = new Set([
  'characters',
  'artifacts',
  'noble-phantasm',
  'relic',
  'golden-alliances',
  'events',
  'factions',
  'gear',
  'gear-sets',
  'gear-resonance',
  'howlkins',
  'howlkin-stars',
  'resources',
  'status-effects',
  'subclasses',
  'wyrms',
  'wyrmspells',
  'avatars',
  'avatar-frames',
  'titles',
  'badges',
  'chat-bubbles',
  'halos',
  'chat-stickers',
  'wallpapers',
  'lobby-themes',
  'steward-skins',
  'guild-emblems',
  'music',
  'lore-chapters',
  'lore-glossary',
  'lore-dates',
  'lore-letters',
  'banners',
  'bosses',
  'talent-trees',
  'star-charts',
  'runestones',
  'runestone-summons',
  'oracle-scrolls',
  'trials',
  'trial-battles',
  'rift-weather',
  'rift-seasons',
  'affection-rewards',
  'affection-gifts',
  'affection-levels',
  'affection-bonuses',
  'heart-trials',
  'stellar-power',
  'dragon-crown',
  'heart-trial-battles',
  'awakening-quests',
  'main-story',
  'oaths',
  'oath-ratings',
  'oath-values',
  'oath-levels',
  'oath-advancement',
  'item-sources',
  'star-levels',
]);

interface CategoryResult {
  events: DataEvent[];
  failed?: string;
}

const DATA_PAGE_SIZE = 15;
const CHANGELOG_PAGE_SIZE_OPTIONS = [10, 20, 30, 50] as const;

const EVENT_TYPE_COLOR: Record<DataEvent['eventType'], string> = {
  updated: 'blue',
  removed: 'red',
  readded: 'green',
};

const EVENT_TYPE_LABEL: Record<DataEvent['eventType'], string> = {
  updated: 'Updated',
  removed: 'Removed',
  readded: 'Re-added',
};

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatEntityName(entityId: string): string {
  if (entityId.includes('__')) {
    return entityId.slice(0, entityId.indexOf('__'));
  }
  return entityId;
}

/** Fetches `{slug, name}` records for a category and maps slug → name, if applicable. */
async function fetchSlugNameMap(
  base: string,
  file: string,
  locale: SupportedLocale,
): Promise<Map<string, string> | null> {
  if (!SLUG_KEYED_FILES.has(file)) return null;
  try {
    const res = await fetch(`${base}${dataPath(`${file}.json`, locale)}`);
    if (!res.ok) return null;
    const entities: { slug?: string; name?: string }[] = await res.json();
    const map = new Map<string, string>();
    for (const entity of entities) {
      if (entity.slug && entity.name) map.set(entity.slug, entity.name);
    }
    return map;
  } catch {
    return null;
  }
}

export default function DataHistoryTab() {
  const { accent } = useGradientAccent();
  const { locale } = useContext(LocaleContext);
  const [events, setEvents] = useState<DataEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedCategories, setFailedCategories] = useState<string[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const { isOpen: filterOpen, toggle: toggleFilter } = useFilterPanel();
  const {
    set: expandedIds,
    toggle: toggleExpanded,
    clear: clearExpanded,
  } = useToggleSet<string>();

  useEffect(() => {
    let isCancelled = false;
    queueMicrotask(() => {
      if (!isCancelled) setLoading(true);
    });
    const base = import.meta.env.BASE_URL ?? '/';
    Promise.all(
      DATA_FILES.map(async ({ file, label }): Promise<CategoryResult> => {
        try {
          const [changesRes, nameMap] = await Promise.all([
            fetch(`${base}${changesPath(`${file}.json`, locale)}`),
            fetchSlugNameMap(base, file, locale),
          ]);
          // A missing changes file just means no history for that category.
          // The dev server answers missing files with index.html instead of a 404.
          if (
            changesRes.status === 404 ||
            changesRes.headers.get('content-type')?.includes('text/html')
          ) {
            return { events: [] };
          }
          if (!changesRes.ok) return { events: [], failed: label };
          const data: ChangesFile = await changesRes.json();

          const out: DataEvent[] = [];
          for (const [entityId, entity] of Object.entries(data)) {
            const slug = formatEntityName(entityId);
            const entityName = nameMap?.get(slug) ?? slug;
            entity.changes.forEach((change, i) => {
              out.push({
                id: `${file}__${entityId}__${i}`,
                timestamp: change.timestamp,
                entityId,
                entityName,
                category: file,
                categoryLabel: label,
                eventType:
                  change.type === 'removed'
                    ? 'removed'
                    : change.type === 'readded'
                      ? 'readded'
                      : 'updated',
                fields: change.fields,
              });
            });
          }
          return { events: out };
        } catch {
          return { events: [], failed: label };
        }
      }),
    ).then((results) => {
      if (isCancelled) return;
      const all = results
        .flatMap((r) => r.events)
        .sort((a, b) => b.timestamp - a.timestamp);
      setEvents(all);
      setFailedCategories(results.flatMap((r) => (r.failed ? [r.failed] : [])));
      setLoading(false);
    });

    return () => {
      isCancelled = true;
    };
  }, [locale, reloadKey]);

  const filtered =
    selectedCategories.length === 0
      ? events
      : events.filter((e) => selectedCategories.includes(e.category));

  const filterKey = selectedCategories.join(',');
  const { pageSize, setPageSize, pageSizeOptions } = usePageSize(
    CHANGELOG_PAGE_SIZE_OPTIONS,
    {
      defaultSize: DATA_PAGE_SIZE,
      storageKey: getPageSizeStorageKey('changelog:data'),
    },
  );

  const { page, setPage, totalPages, offset } = usePagination(
    filtered.length,
    pageSize,
    filterKey,
  );
  const pageItems = filtered.slice(offset, offset + pageSize);

  const categoryChipOptions = DATA_FILES.filter(({ file }) =>
    events.some((e) => e.category === file),
  ).map(({ file, label }) => ({ value: file, label }));

  function clearFilters() {
    setSelectedCategories([]);
    clearExpanded();
  }

  const filterContent = (
    <EntityFilter
      onClear={clearFilters}
      hasActiveFilters={selectedCategories.length > 0}
      afterGroups={
        <FilterSection label="Category">
          <FilterChipGroup
            value={selectedCategories}
            onChange={(values) => {
              setSelectedCategories(values);
              clearExpanded();
            }}
            options={categoryChipOptions}
          />
        </FilterSection>
      }
    />
  );

  if (loading) return <ListPageLoading showPagination />;

  const loadError =
    failedCategories.length > 0 ? (
      <DataFetchError
        title="Could not load data history"
        message={
          events.length > 0
            ? `Some categories failed to load: ${failedCategories.join(', ')}.`
            : undefined
        }
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    ) : null;

  if (events.length === 0) {
    if (loadError) return loadError;
    return (
      <Text c="dimmed" ta="center" py="lg">
        No data change history available yet.
      </Text>
    );
  }

  return (
    <Stack gap="md">
      {loadError}

      {/* Filter bar */}
      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
        <Text size="sm" c="dimmed">
          {filtered.length} change{filtered.length !== 1 ? 's' : ''}
        </Text>
        <FilterPopoverButton
          filterCount={selectedCategories.length}
          filterOpen={filterOpen}
          onFilterToggle={toggleFilter}
        >
          {filterContent}
        </FilterPopoverButton>
      </Group>

      {filtered.length === 0 ? (
        <Text c="dimmed" ta="center" py="lg">
          No changes recorded for this category.
        </Text>
      ) : (
        <>
          <Timeline active={-1} bulletSize={28} lineWidth={2}>
            {pageItems.map((event) => {
              const isExpanded = expandedIds.has(event.id);
              const hasFields =
                !!event.fields && Object.keys(event.fields).length > 0;
              const eventColor = EVENT_TYPE_COLOR[event.eventType];

              return (
                <Timeline.Item
                  key={event.id}
                  color={eventColor}
                  bullet={
                    event.eventType === 'removed' ? (
                      <IoCloseCircle size={IMAGE_SIZE.ICON_LG} />
                    ) : event.eventType === 'readded' ? (
                      <IoAddCircle size={IMAGE_SIZE.ICON_LG} />
                    ) : (
                      <IoCheckmarkCircle size={IMAGE_SIZE.ICON_LG} />
                    )
                  }
                  title={
                    <Group justify="space-between" wrap="wrap" gap="xs">
                      <Group gap="xs" wrap="wrap">
                        <Text fw={600} size="sm">
                          {event.entityName}
                        </Text>
                        <Badge
                          size="xs"
                          variant="light"
                          color={accent.secondary}
                        >
                          {event.categoryLabel}
                        </Badge>
                        <Badge size="xs" variant="dot" color={eventColor}>
                          {EVENT_TYPE_LABEL[event.eventType]}
                        </Badge>
                      </Group>
                      <Group gap="xs">
                        <Text size="xs" c="dimmed">
                          {formatShortDate(new Date(event.timestamp * 1000))}
                        </Text>
                        {hasFields && (
                          <Button
                            size="compact-xs"
                            variant="subtle"
                            color={accent.primary}
                            onClick={() => toggleExpanded(event.id)}
                          >
                            {isExpanded ? 'Minimize' : 'Details'}
                          </Button>
                        )}
                      </Group>
                    </Group>
                  }
                >
                  {hasFields && (
                    <Collapse expanded={isExpanded}>
                      <Box mt="xs">
                        <ChangeRecordCard
                          record={{
                            timestamp: event.timestamp,
                            fields: event.fields as Record<string, FieldDiff>,
                          }}
                        />
                      </Box>
                    </Collapse>
                  )}
                </Timeline.Item>
              );
            })}
          </Timeline>

          <PaginationControl
            currentPage={page}
            totalPages={totalPages}
            onChange={(p) => {
              setPage(p);
              clearExpanded();
            }}
            totalItems={filtered.length}
            pageSize={pageSize}
            pageSizeOptions={pageSizeOptions}
            onPageSizeChange={setPageSize}
            scrollToTop
          />
        </>
      )}
    </Stack>
  );
}
