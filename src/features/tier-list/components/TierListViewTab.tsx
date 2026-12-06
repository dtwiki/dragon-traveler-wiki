import { SimpleGrid } from '@mantine/core';
import CommunityActions from '@/features/community/CommunityActions';
import NoResultsSuggestions from '@/components/ui/NoResultsSuggestions';
import CommunityLoadMore from '@/features/community/CommunityLoadMore';
import PaginationControl from '@/components/ui/PaginationControl';
import type { Character } from '@/features/characters/types';
import TierListCard from '@/features/tier-list/components/TierListCard';
import TierListTable from '@/features/tier-list/components/TierListTable';
import type { TierList as TierListType } from '@/features/tier-list/types';
import { getTierListRoutePath } from '@/features/tier-list/utils/tier-list-route';

interface TierListViewTabProps {
  paginatedTierLists: TierListType[];
  filteredTierLists: TierListType[];
  charMap: Map<string, Character>;
  characterByIdentity: Map<string, Character>;
  viewMode: string;
  search: string;
  onClearFilters: () => void;
  onOpenFilters: () => void;
  onRequestEdit: (tierList: TierListType) => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize: number;
  pageSizeOptions: readonly number[];
  onPageSizeChange: (pageSize: number) => void;
  hasMore: boolean;
  loadedCount: number;
  paginationTotal: number;
  loadingMore: boolean;
  onLoadMore: () => void;
}

export default function TierListViewTab({
  paginatedTierLists,
  filteredTierLists,
  charMap,
  characterByIdentity,
  viewMode,
  search,
  onClearFilters,
  onOpenFilters,
  onRequestEdit,
  page,
  totalPages,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  hasMore,
  loadedCount,
  paginationTotal,
  loadingMore,
  onLoadMore,
}: TierListViewTabProps) {
  return (
    <>
      {filteredTierLists.length === 0 && (
        <NoResultsSuggestions
          title={search ? 'No tier lists found' : 'No matching tier lists'}
          message={
            search
              ? 'No tier lists match your search.'
              : 'No tier lists match the current filters.'
          }
          onReset={onClearFilters}
          onOpenFilters={onOpenFilters}
        />
      )}

      {viewMode === 'grid' ? (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {paginatedTierLists.map((tierList) => (
            <TierListCard
              key={tierList.community?.id ?? tierList.name}
              tierList={tierList}
              charMap={charMap}
              characterByIdentity={characterByIdentity}
              to={getTierListRoutePath(tierList)}
              actions={
                tierList.community ? (
                  <CommunityActions
                    community={tierList.community}
                    onEdit={() => onRequestEdit(tierList)}
                    onDeleted={() => window.location.reload()}
                  />
                ) : null
              }
            />
          ))}
        </SimpleGrid>
      ) : (
        <TierListTable
          tierLists={paginatedTierLists}
          getKey={(tierList) => tierList.community?.id ?? tierList.name}
          getPath={getTierListRoutePath}
          showAuthor
          renderActions={(tierList) =>
            tierList.community && (
              <CommunityActions
                community={tierList.community}
                onEdit={() => onRequestEdit(tierList)}
                onDeleted={() => window.location.reload()}
              />
            )
          }
        />
      )}

      <PaginationControl
        currentPage={page}
        totalPages={totalPages}
        onChange={onPageChange}
        totalItems={paginationTotal}
        pageSize={pageSize}
        pageSizeOptions={pageSizeOptions}
        onPageSizeChange={onPageSizeChange}
      />

      <CommunityLoadMore
        hasMore={hasMore}
        loadingMore={loadingMore}
        onLoadMore={onLoadMore}
        atLastPage={page * pageSize >= filteredTierLists.length}
        loadedCount={loadedCount}
      />
    </>
  );
}
