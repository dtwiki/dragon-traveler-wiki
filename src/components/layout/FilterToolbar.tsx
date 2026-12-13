import ViewToggle from '@/components/ui/ViewToggle';
import { Z_INDEX } from '@/constants/ui';
import { useIsMobile } from '@/hooks';
import type { ViewMode } from '@/hooks/use-filters';
import { FilterSearchInput } from '@/components/common/FilterControls';
import { Box, CloseButton, Group, Text } from '@mantine/core';
import { type ReactNode, type Ref } from 'react';
import { pluralize } from '@/utils/string';
import FilterPopoverButton from './FilterPopoverButton';

export type ToolbarViewProps =
  | { viewMode: ViewMode; onViewModeChange: (mode: ViewMode) => void }
  | { viewMode?: undefined; onViewModeChange?: undefined };

/** A Filters button and its panel; leave out for lists without filters. */
export type ToolbarFilterProps =
  | {
      filterContent: ReactNode;
      filterCount: number;
      filterOpen: boolean;
      onFilterToggle: () => void;
    }
  | {
      filterContent?: undefined;
      filterCount?: undefined;
      filterOpen?: undefined;
      onFilterToggle?: undefined;
    };

export interface ToolbarBaseProps {
  count: number;
  noun: string;
  /** For nouns `pluralize` gets wrong, such as "entry". */
  pluralNoun?: string;
  /** Shown after the count, e.g. what the numbers are based on. */
  countDetail?: ReactNode;
  /** Shows a name search in the toolbar instead of inside the filter panel. */
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  /** Extra buttons after the view toggle and filters, such as bulk actions. */
  actions?: ReactNode;
}

type FilterToolbarProps = ToolbarBaseProps &
  ToolbarViewProps &
  ToolbarFilterProps & { ref?: Ref<HTMLDivElement> };

/** Where the toolbar sticks on phones, below the app header. */
export const FILTER_TOOLBAR_STICKY_TOP =
  'calc(var(--app-shell-header-offset, 0px) + var(--mantine-spacing-xs))';

function formatListCount(
  count: number,
  noun: string,
  pluralNoun = pluralize(noun),
): string {
  return `${count} ${count === 1 ? noun : pluralNoun}`;
}

export default function FilterToolbar({
  count,
  noun,
  pluralNoun,
  countDetail,
  viewMode,
  onViewModeChange,
  filterContent,
  filterCount,
  filterOpen,
  onFilterToggle,
  search,
  onSearchChange,
  searchPlaceholder = 'Search by name...',
  actions,
  ref,
}: FilterToolbarProps) {
  const isMobile = useIsMobile();
  const hasButtons =
    viewMode !== undefined || onFilterToggle !== undefined || !!actions;

  return (
    <Box
      ref={ref}
      className={isMobile ? 'dt-themed-surface' : undefined}
      style={
        isMobile
          ? {
              position: 'sticky',
              top: FILTER_TOOLBAR_STICKY_TOP,
              zIndex: Z_INDEX.STICKY,
              padding: 'var(--mantine-spacing-xs)',
              borderRadius: 'var(--mantine-radius-md)',
              border: '1px solid var(--mantine-color-default-border)',
            }
          : undefined
      }
    >
      <Group justify="space-between" align="center" wrap="wrap" gap="xs">
        <Text
          size="sm"
          c="dimmed"
          // Announces the new result count as filters and searches change it.
          aria-live="polite"
          aria-atomic
          // Phones: a long count wraps instead of pushing the buttons down.
          style={isMobile ? { flex: '1 1 0', minWidth: 0 } : undefined}
        >
          {formatListCount(count, noun, pluralNoun)}
          {countDetail}
        </Text>
        {onSearchChange && (
          <FilterSearchInput
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={search ?? ''}
            onSearch={onSearchChange}
            size={isMobile ? 'md' : 'xs'}
            // Phones: its own full-width row below the count and buttons.
            style={
              isMobile
                ? { flex: '1 1 100%', order: 1 }
                : { flex: '1 1 12rem', maxWidth: 360 }
            }
            rightSection={
              search ? (
                <CloseButton
                  size="sm"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                />
              ) : null
            }
          />
        )}
        {hasButtons && (
          <Group gap="xs" wrap="nowrap">
            {viewMode !== undefined && (
              <ViewToggle viewMode={viewMode} onChange={onViewModeChange} />
            )}
            {onFilterToggle && (
              <FilterPopoverButton
                filterCount={filterCount}
                filterOpen={filterOpen}
                onFilterToggle={onFilterToggle}
              >
                {filterContent}
              </FilterPopoverButton>
            )}
            {actions}
          </Group>
        )}
      </Group>
    </Box>
  );
}
