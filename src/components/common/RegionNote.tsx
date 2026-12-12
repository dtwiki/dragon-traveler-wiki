import { Alert, Anchor, Text, type MantineSpacing } from '@mantine/core';
import { IoGlobeOutline } from 'react-icons/io5';
import { useRegionFilter } from '@/hooks/use-region-filter';
import {
  countTwOnly,
  TW_ONLY_EXPLANATION,
  type RegionScoped,
} from '@/utils/region';

/** Share of TW/CN-only entries above which a list explains the badge up front. */
const MOSTLY_TW_SHARE = 0.25;

interface RegionNoteProps {
  /** The unfiltered entries of the list. */
  items: readonly RegionScoped[];
  /** Plural noun for the entries, e.g. "bosses". */
  noun?: string;
  mb?: MantineSpacing;
}

/**
 * Explains TW/CN-only entries on lists where many of them appear, and says
 * how many are hidden when the reader chose "Global only".
 */
export default function RegionNote({
  items,
  noun = 'entries',
  mb,
}: RegionNoteProps) {
  const { globalOnly, setRegionMode } = useRegionFilter();
  const twOnly = countTwOnly(items);
  if (twOnly === 0) return null;

  if (globalOnly) {
    return (
      <Text size="sm" c="dimmed" mb={mb}>
        {twOnly} TW/CN-only {noun} hidden by the Global only setting.{' '}
        <Anchor
          component="button"
          size="sm"
          onClick={() => setRegionMode('all')}
        >
          Show them
        </Anchor>
      </Text>
    );
  }

  if (twOnly / items.length < MOSTLY_TW_SHARE) return null;
  return (
    <Alert
      variant="light"
      color="gray"
      mb={mb}
      icon={<IoGlobeOutline aria-hidden />}
    >
      {twOnly} of these {items.length} {noun} are marked TW / CN.{' '}
      {TW_ONLY_EXPLANATION}{' '}
      <Anchor
        component="button"
        size="sm"
        onClick={() => setRegionMode('global')}
      >
        Show Global only
      </Anchor>
    </Alert>
  );
}
