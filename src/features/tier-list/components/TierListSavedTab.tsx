import { SimpleGrid } from '@mantine/core';
import EntityActionButtons from '@/components/common/EntityActionButtons';
import NoResultsSuggestions from '@/components/ui/NoResultsSuggestions';
import NoSavedItemsState from '@/components/ui/NoSavedItemsState';
import type { Character } from '@/features/characters/types';
import TierListCard from '@/features/tier-list/components/TierListCard';
import TierListTable from '@/features/tier-list/components/TierListTable';
import type { TierList as TierListType } from '@/features/tier-list/types';
import { getSavedTierListRoutePath } from '@/features/tier-list/utils/tier-list-route';

interface TierListSavedTabProps {
  savedTierLists: TierListType[];
  filteredSavedTierLists: TierListType[];
  charMap: Map<string, Character>;
  characterByIdentity: Map<string, Character>;
  viewMode: string;
  search: string;
  onClearFilters: () => void;
  onOpenFilters: () => void;
  onRequestEdit: (tierList: TierListType) => void;
  onRequestDelete: (name: string) => void;
  onGoToBuilder: () => void;
}

export default function TierListSavedTab({
  savedTierLists,
  filteredSavedTierLists,
  charMap,
  characterByIdentity,
  viewMode,
  search,
  onClearFilters,
  onOpenFilters,
  onRequestEdit,
  onRequestDelete,
  onGoToBuilder,
}: TierListSavedTabProps) {
  if (savedTierLists.length === 0) {
    return (
      <NoSavedItemsState
        title="No saved tier lists yet"
        description={`Use the "Create Your Own" tab to build and save a tier list.`}
        actionLabel="Go to Builder"
        onAction={onGoToBuilder}
      />
    );
  }

  if (filteredSavedTierLists.length === 0) {
    return (
      <NoResultsSuggestions
        title={
          search ? 'No saved tier lists found' : 'No matching saved tier lists'
        }
        message={
          search
            ? 'No saved tier lists match your search.'
            : 'No saved tier lists match the current filters.'
        }
        onReset={onClearFilters}
        onOpenFilters={onOpenFilters}
      />
    );
  }

  if (viewMode === 'grid') {
    return (
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        {filteredSavedTierLists.map((tierList) => (
          <TierListCard
            key={tierList.name}
            tierList={tierList}
            charMap={charMap}
            characterByIdentity={characterByIdentity}
            to={getSavedTierListRoutePath(tierList)}
            actions={
              <EntityActionButtons
                onEdit={() => onRequestEdit(tierList)}
                onDelete={() => onRequestDelete(tierList.name)}
                size="compact-xs"
                variant="subtle"
                stopPropagation
              />
            }
          />
        ))}
      </SimpleGrid>
    );
  }

  return (
    <TierListTable
      tierLists={filteredSavedTierLists}
      getKey={(tierList) => tierList.name}
      getPath={getSavedTierListRoutePath}
      renderActions={(tierList) => (
        <EntityActionButtons
          onEdit={() => onRequestEdit(tierList)}
          onDelete={() => onRequestDelete(tierList.name)}
          size="compact-xs"
          variant="subtle"
          stopPropagation
        />
      )}
    />
  );
}
