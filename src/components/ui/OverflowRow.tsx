import { Badge, Box, Group } from '@mantine/core';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { getOverflowRowLimit } from '@/utils/overflow-row';

interface OverflowChipProps {
  count: number;
  size: number;
}

/** Circular "+N" chip standing in for items that don't fit. */
export function OverflowChip({ count, size }: OverflowChipProps) {
  return (
    <Badge
      size="sm"
      variant="light"
      color="gray"
      // "+3" alone reads as "plus three"; say what the number counts.
      role="img"
      aria-label={`${count} more`}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
        fontSize: 11,
        fontWeight: 600,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      +{count}
    </Badge>
  );
}

interface OverflowRowProps {
  /** Pre-keyed, equally sized items. */
  items: ReactNode[];
  /** Item width/height in px, used to work out how many fit. */
  size: number;
  gap?: number;
  /** Upper bound on visible items, even when more would fit. */
  maxVisible?: number;
}

/**
 * A single non-wrapping row that never spills out of its container: it shows
 * as many items as fit (up to `maxVisible`) and reserves the last slot for a
 * "+N" chip when some are cut off.
 */
export default function OverflowRow({
  items,
  size,
  gap = 4,
  maxVisible,
}: OverflowRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Measured before paint and on every resize, without waiting for an
  // animation frame: until the width is known the row is hidden, so a
  // deferred measurement shows empty rows while frames are delayed (a busy
  // main thread during fast scrolling, a background tab, a page capture).
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.offsetWidth);
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const limit =
    width > 0
      ? getOverflowRowLimit(width, items.length, size, gap, maxVisible)
      : (maxVisible ?? items.length);
  const visible = items.slice(0, limit);
  const hidden = items.length - visible.length;

  return (
    <Box
      ref={ref}
      // Hidden until measured so the unmeasured first render can't spill out.
      style={{
        flex: 1,
        minWidth: 0,
        visibility: width > 0 ? 'visible' : 'hidden',
      }}
    >
      <Group gap={gap} wrap="nowrap">
        {visible}
        {hidden > 0 && <OverflowChip count={hidden} size={size} />}
      </Group>
    </Box>
  );
}
