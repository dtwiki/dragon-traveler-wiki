/** Mirrors data/<lang>/banners.json from dragon-traveler-data. */

export type BannerKind = 'limited' | 'featured_return' | 'wyrmspell';

export interface Banner {
  name: string;
  slug: string;
  is_global?: boolean;
  machine_translated?: boolean;
  kind: BannerKind;
  /** Server days, YYYY-MM-DD; a banner ends on the morning of `end_date`. */
  start_date: string;
  end_date: string;
  /** Featured character of a limited or featured return banner. */
  character_slug?: string;
  /** Featured wyrmspells of a wyrmspell banner, one per type. */
  wyrmspells?: string[];
  /** Poster image name; reruns share a poster. */
  poster?: string;
  last_updated: number;
}

export type BannerStatus = 'upcoming' | 'live' | 'ended';
