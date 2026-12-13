import { useElementSize } from '@mantine/hooks';
import type { CSSProperties, ReactNode } from 'react';
import { useIsMobile } from '@/hooks';
import type { ViewMode } from '@/hooks/use-filters';
import NoResultsSuggestions from '@/components/ui/NoResultsSuggestions';
import PaginationControl from '@/components/ui/PaginationControl';
import { pluralize } from '@/utils/string';
import FilterToolbar, {
  FILTER_TOOLBAR_STICKY_TOP,
  type ToolbarBaseProps,
  type ToolbarFilterProps,
} from './FilterToolbar';
import ListPanel from './ListPanel';

/** Lists with a grid/table toggle give both views; others give `children`. */
type FilteredListContentProps =
  | {
      viewMode: ViewMode;
      onViewModeChange: (mode: ViewMode) => void;
      gridContent: ReactNode;
      tableContent: ReactNode;
      children?: undefined;
    }
  | {
      viewMode?: undefined;
      onViewModeChange?: undefined;
      gridContent?: undefined;
      tableContent?: undefined;
      children: ReactNode;
    };

type FilteredListShellProps = ToolbarBaseProps &
  ToolbarFilterProps &
  FilteredListContentProps & {
    onResetFilters?: () => void;
    resetLabel?: string;
    emptyMessage?: string;
    page?: number;
    totalPages?: number;
    onPageChange?: (page: number) => void;
    pageSize?: number;
    pageSizeOptions?: readonly number[];
    onPageSizeChange?: (pageSize: number) => void;
  };

/** The shared list layout: a panel with the toolbar, results and pages. */
export default function FilteredListShell({
  count,
  noun,
  pluralNoun = pluralize(noun),
  countDetail,
  viewMode,
  onViewModeChange,
  filterCount,
  filterOpen,
  onFilterToggle,
  filterContent,
  onResetFilters,
  resetLabel,
  search,
  onSearchChange,
  searchPlaceholder,
  actions,
  emptyMessage,
  gridContent,
  tableContent,
  children,
  page,
  totalPages,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
}: FilteredListShellProps) {
  const defaultEmpty = `No ${pluralNoun} match the current filters.`;
  const isMobile = useIsMobile();
  const { ref: toolbarRef, height: toolbarHeight } = useElementSize();
  // On phones the toolbar sticks too, so sticky table headers go below it.
  const stickyTop = isMobile
    ? ({
        '--dt-data-table-sticky-top': `calc(${FILTER_TOOLBAR_STICKY_TOP} + ${toolbarHeight}px)`,
      } as CSSProperties)
    : undefined;
  const toolbarBase = {
    ref: toolbarRef,
    count,
    noun,
    pluralNoun,
    countDetail,
    search,
    onSearchChange,
    searchPlaceholder,
    actions,
  };
  const filterProps: ToolbarFilterProps = onFilterToggle
    ? {
        filterContent,
        filterCount: filterCount ?? 0,
        filterOpen: filterOpen ?? false,
        onFilterToggle,
      }
    : {};

  return (
    <ListPanel style={stickyTop}>
      {viewMode !== undefined ? (
        <FilterToolbar
          {...toolbarBase}
          {...filterProps}
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
        />
      ) : (
        <FilterToolbar {...toolbarBase} {...filterProps} />
      )}

      {count === 0 ? (
        <NoResultsSuggestions
          title={`No ${pluralNoun} found`}
          message={emptyMessage ?? defaultEmpty}
          onReset={onResetFilters}
          onOpenFilters={onFilterToggle}
          resetLabel={resetLabel}
        />
      ) : viewMode === undefined ? (
        children
      ) : viewMode === 'grid' ? (
        gridContent
      ) : (
        tableContent
      )}

      {page !== undefined && totalPages !== undefined && onPageChange && (
        <PaginationControl
          currentPage={page}
          totalPages={totalPages}
          onChange={onPageChange}
          scrollToTop
          totalItems={count}
          pageSize={pageSize}
          pageSizeOptions={pageSizeOptions}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </ListPanel>
  );
}
