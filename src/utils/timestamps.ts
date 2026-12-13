/**
 * The site's UI copy is English, so dates use en-US formatting regardless of
 * the game-data locale the reader picked.
 */
const DATE_LOCALE = 'en-US';

const SHORT_DATE: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
};
const MONTH_DAY: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
};

/**
 * Today's date as YYYY-MM-DD in UTC. The data files' calendar dates (release,
 * banner, event and season days) are compared as strings against this, so
 * every reader sees the same day flip at the same moment.
 */
export function todayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getLatestTimestamp(
  items: { last_updated?: number | null }[],
): number {
  return items.reduce((max, item) => Math.max(max, item.last_updated ?? 0), 0);
}

/**
 * Formats a unix timestamp (seconds) as a relative string: "2d ago", "3h ago",
 * etc. Older than 30 days falls back to the short date.
 */
export function formatRelativeTime(unixSeconds: number): string {
  if (!unixSeconds) return '';

  const diffMs = Date.now() - unixSeconds * 1000;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatShortDate(unixSeconds);
}

/** Formats a Date in the viewer's timezone as a short date: "Jan 1, 2024". */
export function formatDate(date: Date): string {
  return date.toLocaleDateString(DATE_LOCALE, SHORT_DATE);
}

/** Formats a unix timestamp (seconds) as a short date: "Jan 1, 2024". */
export function formatShortDate(unixSeconds: number): string {
  if (!unixSeconds) return '';
  return formatDate(new Date(unixSeconds * 1000));
}

function parseIsoDate(isoDate: string): Date | null {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a calendar date string like "2026-08-02" as "Aug 2, 2026". Date-only
 * strings parse as UTC midnight, so formatting in the viewer's timezone would
 * show the previous day west of UTC; format in UTC to keep the printed day.
 */
export function formatIsoDate(isoDate: string): string {
  const date = parseIsoDate(isoDate);
  if (!date) return isoDate;
  return date.toLocaleDateString(DATE_LOCALE, {
    ...SHORT_DATE,
    timeZone: 'UTC',
  });
}

/**
 * Formats two calendar date strings as a range, dropping the first year when
 * both share it: "Dec 24 – Dec 31, 2026", "Dec 24, 2026 – Jan 7, 2027".
 * Unparseable input is printed as given.
 */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return `${startIso} – ${endIso}`;
  if (start.getTime() === end.getTime()) return formatIsoDate(startIso);
  const startLabel =
    start.getUTCFullYear() === end.getUTCFullYear()
      ? start.toLocaleDateString(DATE_LOCALE, { ...MONTH_DAY, timeZone: 'UTC' })
      : formatIsoDate(startIso);
  return `${startLabel} – ${formatIsoDate(endIso)}`;
}

/** Formats a YYYY-MM month as "June 2026"; formatted in UTC so the month never shifts. */
export function formatIsoMonth(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString(DATE_LOCALE, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Formats a unix timestamp (seconds) as a full date and time in the viewer's timezone. */
export function formatExactDate(unixSeconds: number): string {
  if (!unixSeconds) return '';
  return new Date(unixSeconds * 1000).toLocaleString(DATE_LOCALE);
}
