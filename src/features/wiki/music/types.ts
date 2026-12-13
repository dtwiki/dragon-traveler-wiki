/** A track of the in-game music player. */
export interface MusicTrack {
  slug: string;
  name: string;
  /** How the track is unlocked, or the event it comes from. */
  description?: string;
  /** ISO date the track unlocks in the music player. */
  release_date?: string | null;
  /** ISO date a TW-only track unlocks in the TW client. */
  tw_release_date?: string | null;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}
