/** Which horizontal edges of a scrolled table hide content. */
export interface ScrollEdges {
  hiddenStart: boolean;
  hiddenEnd: boolean;
}

export const NO_HIDDEN_EDGES: ScrollEdges = {
  hiddenStart: false,
  hiddenEnd: false,
};

/**
 * Subpixel widths can leave a fraction of a pixel to scroll even at either
 * end, which would keep a shadow showing on a fully visible edge.
 */
const EDGE_TOLERANCE_PX = 1;

export function getScrollEdges(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number,
): ScrollEdges {
  // Right-to-left layouts report scrollLeft as zero or negative.
  const scrolled = Math.abs(scrollLeft);
  const remaining = scrollWidth - clientWidth - scrolled;
  return {
    hiddenStart: scrolled > EDGE_TOLERANCE_PX,
    hiddenEnd: remaining > EDGE_TOLERANCE_PX,
  };
}

export function sameScrollEdges(a: ScrollEdges, b: ScrollEdges): boolean {
  return a.hiddenStart === b.hiddenStart && a.hiddenEnd === b.hiddenEnd;
}

/**
 * How far to shift a table's header down so it stays just below `stickyTop`
 * (viewport px) while the table is on screen, without leaving the table.
 */
export function getStickyHeaderShift({
  tableTop,
  tableHeight,
  headerHeight,
  stickyTop,
}: {
  tableTop: number;
  tableHeight: number;
  headerHeight: number;
  stickyTop: number;
}): number {
  const maxShift = Math.max(0, tableHeight - headerHeight);
  return Math.min(Math.max(0, stickyTop - tableTop), maxShift);
}
