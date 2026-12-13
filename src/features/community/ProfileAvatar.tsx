import { Avatar } from '@mantine/core';
import { IoPersonOutline } from 'react-icons/io5';
import { useGradientAccent } from '@/hooks';
import CosmeticAvatar from '@/features/wiki/cosmetics/components/CosmeticAvatar';
import { framedAvatarSize } from '@/features/wiki/cosmetics/layout';
import type { ProfileCosmetics } from './types';

interface ProfileAvatarProps {
  avatarUrl: string | null;
  cosmetics?: ProfileCosmetics;
  /** Size in pixels of the circle itself; a frame is drawn around it. */
  size: number;
  /** Small placements leave the frame out, since it would dwarf the picture. */
  withFrame?: boolean;
  alt: string;
}

/**
 * A community member's picture: their picked game avatar and frame, or their
 * sign-in avatar when they haven't picked one.
 */
export default function ProfileAvatar({
  avatarUrl,
  cosmetics,
  size,
  withFrame = false,
  alt,
}: ProfileAvatarProps) {
  const { accent } = useGradientAccent();
  const frame = withFrame ? cosmetics?.frame : null;
  if (!cosmetics?.avatar && !frame) {
    return (
      <Avatar
        src={avatarUrl}
        size={size}
        radius="xl"
        color={accent.primary}
        alt={alt}
      >
        <IoPersonOutline />
      </Avatar>
    );
  }
  return (
    <CosmeticAvatar
      avatarSlug={cosmetics?.avatar}
      frameSlug={frame}
      fallbackSrc={avatarUrl}
      size={frame ? framedAvatarSize(size) : size}
      alt={alt}
    />
  );
}
