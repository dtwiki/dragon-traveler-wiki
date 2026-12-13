import type { ProfileCosmetics } from './types';

/** The users columns behind ProfileCosmetics, as selected alongside a user. */
export interface CosmeticColumns {
  avatar_slug: string | null;
  frame_slug: string | null;
  title_slug: string | null;
}

export function cosmeticsFromRow(row: CosmeticColumns): ProfileCosmetics {
  return {
    avatar: row.avatar_slug,
    frame: row.frame_slug,
    title: row.title_slug,
  };
}
