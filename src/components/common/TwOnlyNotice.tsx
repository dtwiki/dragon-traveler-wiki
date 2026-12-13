import { Alert } from '@mantine/core';
import { IoGlobeOutline } from 'react-icons/io5';
import { useRegionFilter } from '@/hooks/use-region-filter';
import { getRegionStatus, TW_ONLY_EXPLANATION } from '@/utils/region';
import { formatIsoDate } from '@/utils/timestamps';

interface TwOnlyNoticeProps {
  isGlobal?: boolean | null;
  /** Announced global release date, for entries scheduled for global. */
  globalReleaseDate?: string | null;
  /** What the page shows, e.g. "This character". */
  subject?: string;
}

/**
 * Detail-page banner for entries that only exist on the TW/CN server, or that
 * are announced for the global server but not out there yet.
 */
export default function TwOnlyNotice({
  isGlobal,
  globalReleaseDate,
  subject = 'This entry',
}: TwOnlyNoticeProps) {
  const { globalOnly } = useRegionFilter();
  const status = getRegionStatus(isGlobal, globalReleaseDate);
  if (status === 'global') return null;

  if (status === 'coming-to-global' && globalReleaseDate) {
    return (
      <Alert
        variant="light"
        color="blue"
        mb="lg"
        title="Coming to Global"
        icon={<IoGlobeOutline aria-hidden />}
      >
        {subject} is coming to the global server on{' '}
        <time dateTime={globalReleaseDate}>
          {formatIsoDate(globalReleaseDate)}
        </time>
        . It is already out on the TW/CN server, and details may change before
        the global release.
        {globalOnly &&
          ' Until then it is hidden from lists and search because Settings is set to Global only.'}
      </Alert>
    );
  }

  return (
    <Alert
      variant="light"
      color="gray"
      mb="lg"
      title="TW / CN only"
      icon={<IoGlobeOutline aria-hidden />}
    >
      {subject} is not on the global server. {TW_ONLY_EXPLANATION} Details may
      change before a global release.
      {globalOnly &&
        ' It is hidden from lists and search because Settings is set to Global only.'}
    </Alert>
  );
}
