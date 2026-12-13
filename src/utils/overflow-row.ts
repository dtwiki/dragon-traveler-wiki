/**
 * How many of `itemCount` equally sized items an OverflowRow of `width` px
 * shows, keeping the last slot for the "+N" chip when some don't fit.
 */
export function getOverflowRowLimit(
  width: number,
  itemCount: number,
  size: number,
  gap: number,
  maxVisible = itemCount,
): number {
  const fits = Math.max(1, Math.floor((width + gap) / (size + gap)));
  const limit = Math.min(maxVisible, itemCount > fits ? fits - 1 : fits);
  return Math.max(0, limit);
}
