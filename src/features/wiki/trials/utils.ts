import type { ScheduleStatus } from '../../../utils/schedule-status.ts';
import type {
  RiftSeason,
  TrialBattleArea,
  TrialBattleSet,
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

function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th'}`;
}

/**
 * Which floors are boss floors: "Every 5th floor is a boss floor" when they
 * fall at a fixed interval up to the last floor, otherwise how many there are.
 */
export function describeBossFloors(battles: TrialBattleSet): string {
  const floors = battles.areas
    .flatMap((area) => area.floors.map((floor) => floor.floor))
    .sort((a, b) => a - b);
  const interval = floors[0];
  const isRegular =
    interval > 0 &&
    floors.length * interval === battles.floor_count &&
    floors.every((floor, index) => floor === interval * (index + 1));
  if (isRegular) return `Every ${ordinal(interval)} floor is a boss floor`;
  const count = floors.length;
  return `${count.toLocaleString()} of its floors ${count === 1 ? 'is a boss floor' : 'are boss floors'}`;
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

/** Where a season falls relative to `today` (an ISO date, YYYY-MM-DD). */
export function seasonStatus(
  season: RiftSeason,
  today: string,
): ScheduleStatus {
  if (today < season.start_date) return 'upcoming';
  if (today >= season.end_date) return 'ended';
  return 'live';
}
