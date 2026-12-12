import { Alert } from '@mantine/core';
import { IoGlobeOutline } from 'react-icons/io5';
import { useRegionFilter } from '@/hooks/use-region-filter';
import { TW_ONLY_EXPLANATION } from '@/utils/region';

interface TwOnlyNoticeProps {
  isGlobal?: boolean | null;
  /** What the page shows, e.g. "This character". */
  subject?: string;
}

/** Detail-page banner for entries that only exist on the TW/CN server. */
export default function TwOnlyNotice({
  isGlobal,
  subject = 'This entry',
}: TwOnlyNoticeProps) {
  const { globalOnly } = useRegionFilter();
  if (isGlobal !== false) return null;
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
