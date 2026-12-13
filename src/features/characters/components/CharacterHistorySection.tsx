import { Box, Skeleton } from '@mantine/core';
import { useCallback, useState } from 'react';
import {
  ChangeHistoryBody,
  ChangeHistoryCard,
} from '@/components/common/ChangeHistory';
import { LoadingRegion } from '@/components/layout/PageLoadingSkeleton';
import DataFetchError from '@/components/ui/DataFetchError';
import { useCharacterChanges } from '@/features/characters/hooks/use-characters-data';

/** Mounting this fetches the full character change history. */
function LoadedCharacterHistory({ historyKey }: { historyKey: string }) {
  const { data, loading, error, retry } = useCharacterChanges();
  if (error) {
    return (
      <DataFetchError
        title="Could not load change history"
        message={error.message}
        onRetry={retry}
      />
    );
  }
  if (loading) {
    return (
      <LoadingRegion label="Loading change history">
        <Skeleton height={84} radius="md" />
      </LoadingRegion>
    );
  }
  return <ChangeHistoryBody history={data[historyKey]} />;
}

/**
 * Character History section. The full change history is several megabytes,
 * so it is fetched only once the reader expands the section; `historyKey` and
 * the header's `updateCount` come from the small change index the page
 * already has.
 */
export default function CharacterHistorySection({
  historyKey,
  updateCount,
}: {
  historyKey: string;
  updateCount: number | undefined;
}) {
  const [requested, setRequested] = useState(false);
  const handleExpandedChange = useCallback((expanded: boolean) => {
    if (expanded) setRequested(true);
  }, []);

  return (
    <Box id="history-section">
      <ChangeHistoryCard
        updateCount={updateCount}
        onExpandedChange={handleExpandedChange}
      >
        {requested && <LoadedCharacterHistory historyKey={historyKey} />}
      </ChangeHistoryCard>
    </Box>
  );
}
