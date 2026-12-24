import type { Quality } from '@/types/quality';

export type AvatarKind = 'character' | 'wyrm' | 'chibi' | 'event' | 'special';

/** Fields any item of a Cosmetics page tab may have. */
export interface CollectibleBase {
  slug: string;
  name: string;
  description?: string;
  /**
   * Hidden from the game's collection list. Many hidden items are past event
   * rewards that players still own, so this does not mean unreleased.
   */
  hidden?: boolean;
  /** ISO date, set only for items the game schedules for a specific day. */
  release_date?: string | null;
  /** ISO date a TW-only item is scheduled for in the TW client. */
  tw_release_date?: string | null;
  /** Animated in game; the wiki shows the static art. */
  animated?: boolean;
  quality?: Quality;
  unlock?: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}

/** Fields shared by every profile cosmetic data file. */
export interface CosmeticBase extends CollectibleBase {
  description: string;
  hidden: boolean;
  animated: boolean;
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

/** A home-screen wallpaper; character ones are affection CGs. */
export interface Wallpaper extends CollectibleBase {
  character_slug?: string;
  animated: boolean;
}

export type LobbyTheme = CollectibleBase;

/** A skin of the daily assistant steward. */
export interface StewardSkin extends CollectibleBase {
  animated: boolean;
}

export interface GuildEmblem extends CollectibleBase {
  /** One of the starter emblems every guild can pick. */
  default: boolean;
  animated: boolean;
  /** Set for emblems a guild keeps only for a limited time. */
  valid_days?: number;
}

export type ChatStickerKind = 'sticker' | 'event' | 'emoji';

/**
 * A chat sticker or emoji. Event stickers are unlocked by a limited-time event
 * item. Emoji have no game text and are named by number.
 */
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
  | 'stickers'
  | 'wallpapers'
  | 'lobby-themes'
  | 'steward-skins'
  | 'guild-emblems';

/** One cosmetic of any type, flattened for global search. */
export interface CosmeticSearchItem {
  tab: CosmeticTabId;
  slug: string;
  name: string;
  description: string;
  is_global?: boolean;
}
