import { Badge } from '@mantine/core';
import { formatIsoDate } from '@/utils/timestamps';

/** The day an entry came out on the TW/CN server, e.g. "TW release Aug 2, 2026". */
export default function TwReleaseBadge({
  date,
}: {
  /** YYYY-MM-DD calendar date. */
  date: string;
}) {
  return (
    <Badge variant="light" color="gray" size="sm">
      TW release <time dateTime={date}>{formatIsoDate(date)}</time>
    </Badge>
  );
}
