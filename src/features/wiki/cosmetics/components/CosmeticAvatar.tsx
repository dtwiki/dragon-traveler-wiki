import { getAvatarFrameLayers, getAvatarIcon } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { Box } from '@mantine/core';
import type { CSSProperties } from 'react';

// From the game's player head prefab: the frame layers span 218 units and the
// avatar is a 128-unit circle centred between them.
const FRAME_UNITS = 218;
const AVATAR_UNITS = 128;

const LAYER_STYLE: CSSProperties = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  pointerEvents: 'none',
};

interface CosmeticAvatarProps {
  avatarSlug?: string | null;
  frameSlug?: string | null;
  /** Width and height in pixels of the whole card. */
  size: number;
  alt: string;
}

/**
 * A profile picture as the game draws it: frame back, circular avatar, frame
 * front. Without a frame the avatar fills the whole size.
 */
export default function CosmeticAvatar({
  avatarSlug,
  frameSlug,
  size,
  alt,
}: CosmeticAvatarProps) {
  const frame = frameSlug ? getAvatarFrameLayers(frameSlug) : null;
  const avatarSize = frame
    ? Math.round((size * AVATAR_UNITS) / FRAME_UNITS)
    : size;

  return (
    <Box
      role="img"
      aria-label={alt}
      pos="relative"
      w={size}
      h={size}
      style={{ flexShrink: 0 }}
    >
      {frame && (
        <SafeImage
          src={frame.back}
          alt=""
          w={size}
          h={size}
          fit="contain"
          loading="lazy"
          style={LAYER_STYLE}
        />
      )}
      {avatarSlug && (
        <SafeImage
          src={getAvatarIcon(avatarSlug)}
          alt=""
          w={avatarSize}
          h={avatarSize}
          fit="cover"
          radius={avatarSize}
          loading="lazy"
          style={LAYER_STYLE}
        />
      )}
      {frame && (
        <SafeImage
          src={frame.front}
          alt=""
          w={size}
          h={size}
          fit="contain"
          loading="lazy"
          style={LAYER_STYLE}
        />
      )}
    </Box>
  );
}
