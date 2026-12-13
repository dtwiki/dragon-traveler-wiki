/**
 * From the game's player head prefab, in its units: the frame layers span 218
 * units and the avatar is a 128-unit circle centred between them.
 */
export const AVATAR_LAYOUT = {
  frameUnits: 218,
  avatarUnits: 128,
} as const;

/** Card size that gives the avatar circle inside a frame the given size. */
export function framedAvatarSize(avatarSize: number): number {
  return Math.round(
    (avatarSize * AVATAR_LAYOUT.frameUnits) / AVATAR_LAYOUT.avatarUnits,
  );
}

/**
 * From the game's title prefab, in its units: a 311×99 plate, a 128-unit icon
 * centred 110 units left of the plate's centre, and the label in a 210×50 box
 * 32 units right of and 5 units below the centre. The plate's centre sits at
 * (174, 64) so the icon's left edge is at 0.
 */
export const TITLE_LAYOUT = {
  width: 330,
  height: 128,
  centerX: 174,
  centerY: 64,
  plate: { width: 311, height: 99 },
  icon: { size: 128, offsetX: -110 },
  label: { width: 210, height: 50, offsetX: 32, offsetY: 5 },
  maxFontUnits: 24,
  /**
   * Average glyph width relative to font size, used to shrink long labels to
   * fit the label box the way the game's auto-sizing text does.
   */
  glyphWidthRatio: 0.55,
} as const;

export function cosmeticTitleHeight(width: number): number {
  return Math.round((width * TITLE_LAYOUT.height) / TITLE_LAYOUT.width);
}
