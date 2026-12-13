import { Text } from '@mantine/core';
import { Link } from 'react-router';
import CosmeticAvatar from '@/features/wiki/cosmetics/components/CosmeticAvatar';
import type { CommunityAuthor } from './types';

const BYLINE_AVATAR_SIZE = 16;

interface AuthorLinkProps {
  author?: CommunityAuthor;
  fallback?: string;
  size?: string;
  fw?: number;
}

/**
 * Renders a published item's real author as a link to their public profile,
 * with their picked game avatar when they have one.
 */
export default function AuthorLink({
  author,
  fallback,
  size,
  fw = 500,
}: AuthorLinkProps) {
  if (!author) {
    if (!fallback) return null;
    return (
      <Text span size={size} fw={fw} inherit>
        {fallback}
      </Text>
    );
  }
  return (
    <Text
      span
      component={Link}
      to={`/profile/${author.id}`}
      size={size}
      fw={fw}
      className="dt-link-text dt-link-card__above"
      inherit
      style={{ textDecoration: 'none' }}
    >
      {author.cosmetics?.avatar && (
        <span aria-hidden style={{ marginInlineEnd: 4 }}>
          <CosmeticAvatar
            avatarSlug={author.cosmetics.avatar}
            size={BYLINE_AVATAR_SIZE}
            alt=""
          />
        </span>
      )}
      {author.displayName}
    </Text>
  );
}
