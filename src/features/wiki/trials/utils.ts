import type {
  RiftSeason,
  TrialBattleArea,
  TrialFloor,
  Weekday,
} from './types.ts';

/** The floor of an area whose enemy lineups are published (its last). */
export function lineupFloor(area: TrialBattleArea): TrialFloor | undefined {
  return area.floors.find((floor) =>
    floor.teams.some((team) => team.enemies?.length),
  );
}

/** Each team's enemy power, e.g. "1,234 / 5,678". */
export function formatTeamPowers(floor: TrialFloor): string {
  return floor.teams.map((team) => team.power.toLocaleString()).join(' / ');
}

/**
 * The floors each area spans. Floors are numbered across the whole trial and
 * every area ends on a boss floor, so an area starts after the previous one's
 * last boss floor.
 */
export function areaFloorRanges(
  areas: TrialBattleArea[],
): { first: number; last: number }[] {
  let previous = 0;
  return areas.map((area) => {
    const last = Math.max(previous, ...area.floors.map((floor) => floor.floor));
    const range = { first: previous + 1, last };
    previous = last;
    return range;
  });
}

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
