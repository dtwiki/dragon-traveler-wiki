import { getAvatarFrameLayers, getAvatarIcon } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { Box } from '@mantine/core';
import type { CSSProperties } from 'react';
import { AVATAR_LAYOUT } from '../layout';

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
  /** Picture to show in the circle when there is no avatar, such as a sign-in avatar. */
  fallbackSrc?: string | null;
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
  fallbackSrc,
  size,
  alt,
}: CosmeticAvatarProps) {
  const avatarSrc = avatarSlug ? getAvatarIcon(avatarSlug) : fallbackSrc;
  const frame = frameSlug ? getAvatarFrameLayers(frameSlug) : null;
  const avatarSize = frame
    ? Math.round((size * AVATAR_LAYOUT.avatarUnits) / AVATAR_LAYOUT.frameUnits)
    : size;

  return (
    // A span so it can sit inside a line of text, such as a byline.
    <Box
      component="span"
      role="img"
      aria-label={alt}
      pos="relative"
      w={size}
      h={size}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
      }}
    >
      {frame && (
        <SafeImage
          src={frame.back}
          alt=""
          placeholder={false}
          w={size}
          h={size}
          fit="contain"
          loading="lazy"
          style={LAYER_STYLE}
        />
      )}
      {avatarSrc && (
        <SafeImage
          src={avatarSrc}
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
          placeholder={false}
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
