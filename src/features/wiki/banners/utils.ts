import type { Banner, BannerKind, BannerStatus } from './types.ts';

export const BANNER_KIND_ORDER: readonly BannerKind[] = [
  'limited',
  'featured_return',
  'wyrmspell',
];

export const BANNER_KIND_LABEL: Record<BannerKind, string> = {
  limited: 'Limited Summon',
  featured_return: 'Featured Return',
  wyrmspell: 'Wyrmspell',
};

export const BANNER_STATUS_ORDER: readonly BannerStatus[] = [
  'upcoming',
  'live',
  'ended',
];

export const BANNER_STATUS_LABEL: Record<BannerStatus, string> = {
  upcoming: 'Upcoming',
  live: 'Live',
  ended: 'Ended',
};

/** Today's date as YYYY-MM-DD in UTC, the form banner dates compare against. */
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** A banner is live from its start day until the morning of its end day. */
export function bannerStatus(banner: Banner, today: string): BannerStatus {
  if (today < banner.start_date) return 'upcoming';
  return today < banner.end_date ? 'live' : 'ended';
}

export interface BannerMonth {
  /** YYYY-MM of the banners' start dates. */
  month: string;
  banners: Banner[];
}

/** Banners grouped by start month, newest month and banner first. */
export function groupBannersByMonth(banners: Banner[]): BannerMonth[] {
  const sorted = [...banners].sort(
    (a, b) =>
      b.start_date.localeCompare(a.start_date) ||
      BANNER_KIND_ORDER.indexOf(a.kind) - BANNER_KIND_ORDER.indexOf(b.kind) ||
      a.slug.localeCompare(b.slug),
  );
  const months: BannerMonth[] = [];
  for (const banner of sorted) {
    const month = banner.start_date.slice(0, 7);
    const last = months.at(-1);
    if (last?.month === month) last.banners.push(banner);
    else months.push({ month, banners: [banner] });
  }
  return months;
}

/** "June 2026" for a YYYY-MM month; formatted in UTC so the month never shifts. */
export function formatBannerMonth(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
