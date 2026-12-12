import SafeImage from '@/components/ui/SafeImage';
import { NODE_KIND_STYLE } from '@/features/wiki/talent-trees/node-style';
import type { TalentNodeKind } from '@/features/wiki/talent-trees/types';
import { useDarkMode, useGradientAccent } from '@/hooks';
import { Box } from '@mantine/core';

/** The kind-shaped frame around a node's icon. */
export default function NodeFrame({
  kind,
  src,
  size,
  state = 'idle',
}: {
  kind: TalentNodeKind;
  src?: string;
  size: number;
  /** `path` marks a prerequisite of the selected node. */
  state?: 'idle' | 'path' | 'selected';
}) {
  const isDark = useDarkMode();
  const { accent } = useGradientAccent();
  const borderColor =
    state === 'idle'
      ? `var(--mantine-color-${NODE_KIND_STYLE[kind].color}-${isDark ? 5 : 6})`
      : `var(--mantine-color-${accent.primary}-5)`;
  const diamond = kind === 'skill';
  // A diamond's corners reach the frame's edge when its side is size / √2.
  const frameSize = diamond ? Math.round(size / Math.SQRT2) : size;
  // Keeps the upright icon inside the rotated diamond.
  const imageSize = Math.round(frameSize * (diamond ? 0.72 : 0.78));

  return (
    <Box
      w={size}
      h={size}
      style={{
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <Box
        w={frameSize}
        h={frameSize}
        style={{
          display: 'grid',
          placeItems: 'center',
          borderRadius:
            kind === 'stat' ? '50%' : diamond ? 6 : 'var(--mantine-radius-md)',
          border: `${state === 'idle' ? 2 : 3}px solid ${borderColor}`,
          // The game's node icons are white glyphs, so the tile stays dark in
          // both colour schemes.
          background: 'var(--mantine-color-dark-6)',
          boxShadow:
            state === 'selected'
              ? `0 0 0 3px var(--mantine-color-${accent.primary}-light), 0 0 14px var(--mantine-color-${accent.primary}-5)`
              : undefined,
          transform: diamond ? 'rotate(45deg)' : undefined,
          overflow: 'hidden',
        }}
      >
        <SafeImage
          src={src}
          alt=""
          w={imageSize}
          h={imageSize}
          fit="contain"
          loading="lazy"
          style={diamond ? { transform: 'rotate(-45deg)' } : undefined}
        />
      </Box>
    </Box>
  );
}
