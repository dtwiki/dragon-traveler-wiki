/** Where a dated entry (a banner, event or Temporal Rift season) stands today. */
export type ScheduleStatus = 'upcoming' | 'live' | 'ended';

export const SCHEDULE_STATUSES: readonly ScheduleStatus[] = [
  'upcoming',
  'live',
  'ended',
];

export const SCHEDULE_STATUS_LABEL: Record<ScheduleStatus, string> = {
  upcoming: 'Upcoming',
  live: 'Live',
  ended: 'Ended',
};

export const SCHEDULE_STATUS_COLOR: Record<ScheduleStatus, string> = {
  upcoming: 'blue',
  live: 'green',
  ended: 'gray',
};
