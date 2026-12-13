import { Badge, type MantineSize } from '@mantine/core';
import { SCHEDULE_STATUS_COLOR } from '@/utils/schedule-status';
import { formatIsoDate } from '@/utils/timestamps';

/**
 * Marks an entry that arrives on a later date, e.g. "Unlocks Aug 2, 2026".
 * `label` names what happens on that day in the page's own words.
 */
export default function UpcomingReleaseBadge({
  label,
  date,
  size = 'sm',
}: {
  label: string;
  /** YYYY-MM-DD calendar date. */
  date: string;
  size?: MantineSize;
}) {
  return (
    <Badge variant="light" color={SCHEDULE_STATUS_COLOR.upcoming} size={size}>
      {label} <time dateTime={date}>{formatIsoDate(date)}</time>
    </Badge>
  );
}
