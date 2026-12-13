import { Badge, type MantineSize } from '@mantine/core';
import {
  SCHEDULE_STATUS_COLOR,
  SCHEDULE_STATUS_LABEL,
  type ScheduleStatus,
} from '@/utils/schedule-status';

/** Upcoming / Live / Ended badge shared by banners, events and rift seasons. */
export default function StatusBadge({
  status,
  size = 'sm',
}: {
  status: ScheduleStatus;
  size?: MantineSize;
}) {
  return (
    <Badge variant="light" color={SCHEDULE_STATUS_COLOR[status]} size={size}>
      {SCHEDULE_STATUS_LABEL[status]}
    </Badge>
  );
}
