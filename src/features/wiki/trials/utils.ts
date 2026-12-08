import type { RiftSeason, Weekday } from './types.ts';

const WEEKDAY_LABEL: Record<Weekday, string> = {
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
  sunday: 'Sun',
};

/** Short weekday labels, e.g. "Mon, Thu, Sun", or "Every day" when none are listed. */
export function formatOpenDays(days: Weekday[] | undefined): string {
  if (!days?.length) return 'Every day';
  return days.map((day) => WEEKDAY_LABEL[day]).join(', ');
}

export type SeasonStatus = 'past' | 'current' | 'upcoming';

/** Where a season falls relative to `today` (an ISO date, YYYY-MM-DD). */
export function seasonStatus(season: RiftSeason, today: string): SeasonStatus {
  if (today < season.start_date) return 'upcoming';
  if (today >= season.end_date) return 'past';
  return 'current';
}
