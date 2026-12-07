import type { Quality } from '@/types/quality';

export type AvatarKind = 'character' | 'wyrm' | 'chibi' | 'event' | 'special';

/** Fields shared by every profile cosmetic data file. */
export interface CosmeticBase {
  slug: string;
  name: string;
  description: string;
  /**
   * Hidden from the game's collection list. Many hidden items are past event
   * rewards that players still own, so this does not mean unreleased.
   */
  hidden: boolean;
  /** ISO date, set only for items the game schedules for a specific day. */
  release_date?: string;
  /** Animated in game; the wiki shows the static art. */
  animated: boolean;
  quality?: Quality;
  unlock?: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

interface TieredCosmetic extends CosmeticBase {
  /** Slug of the series' first tier, which is also an entry slug. */
  series?: string;
  tier?: number;
}

export interface Avatar extends CosmeticBase {
  kind: AvatarKind;
  character_slug?: string;
  wyrm_slug?: string;
}

export type AvatarFrame = TieredCosmetic;

export interface Title extends TieredCosmetic {
  /** In-game label with its Unity `<color=#hex>` tag. */
  title_text: string;
}

export type ProfileBadge = TieredCosmetic;

export interface ChatBubble extends CosmeticBase {
  text_color?: string;
  bubble_color?: string;
}

export type Halo = CosmeticBase;

export type ChatStickerKind = 'sticker' | 'emoji';

/** A chat sticker or emoji. Emoji have no game text and are named by number. */
export interface ChatSticker {
  slug: string;
  name: string;
  kind: ChatStickerKind;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

export type CosmeticTabId =
  | 'avatars'
  | 'frames'
  | 'titles'
  | 'badges'
  | 'chat-bubbles'
  | 'halos'
  | 'stickers';

/** One cosmetic of any type, flattened for global search. */
export interface CosmeticSearchItem {
  tab: CosmeticTabId;
  slug: string;
  name: string;
  description: string;
}
