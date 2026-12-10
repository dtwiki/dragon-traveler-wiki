import { Box, Skeleton } from '@mantine/core';
import ChangeHistory from '@/components/common/ChangeHistory';
import { LoadingRegion } from '@/components/layout/PageLoadingSkeleton';
import DataFetchError from '@/components/ui/DataFetchError';
import { useCharacterChanges } from '@/features/characters/hooks/use-characters-data';
import { useNearViewport } from '@/hooks';

function HistoryPlaceholder() {
  return (
    <Box mt="xl">
      <LoadingRegion label="Loading change history">
        <Skeleton height={84} radius="md" />
      </LoadingRegion>
    </Box>
  );
}

/** Mounting this fetches the full character change history. */
function LoadedCharacterHistory({ historyKey }: { historyKey: string }) {
  const { data, loading, error, retry } = useCharacterChanges();
  if (error) {
    return (
      <Box mt="xl">
        <DataFetchError
          title="Could not load change history"
          message={error.message}
          onRetry={retry}
        />
      </Box>
    );
  }
  if (loading) return <HistoryPlaceholder />;
  return <ChangeHistory history={data[historyKey]} />;
}

/**
 * Character History section. The full change history is several megabytes,
 * so it is fetched only once the section nears the viewport; `historyKey`
 * comes from the small change index the page already has.
 */
export default function CharacterHistorySection({
  historyKey,
}: {
  historyKey: string;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <Box id="history-section" ref={ref}>
      {near ? (
        <LoadedCharacterHistory historyKey={historyKey} />
      ) : (
        <HistoryPlaceholder />
      )}
    </Box>
  );
}
