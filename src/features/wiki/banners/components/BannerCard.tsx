import { getBannerPoster } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import WyrmspellBadge from '@/components/ui/WyrmspellBadge';
import CharacterTag from '@/features/characters/components/CharacterTag';
import { useGradientAccent } from '@/hooks';
import { formatIsoDate } from '@/utils/timestamps';
import { Badge, Group, Stack, Text } from '@mantine/core';
import type { Banner, BannerStatus } from '../types';
import { BANNER_KIND_LABEL, BANNER_STATUS_LABEL } from '../utils';

const POSTER_WIDTH = 176;
const POSTER_HEIGHT = 110;

const STATUS_COLOR: Record<BannerStatus, string> = {
  upcoming: 'blue',
  live: 'green',
  ended: 'gray',
};

interface BannerCardProps {
  banner: Banner;
  status: BannerStatus;
}

export default function BannerCard({ banner, status }: BannerCardProps) {
  const { accent } = useGradientAccent();

  return (
    <StaticSurface p="sm">
      <Group align="flex-start" wrap="nowrap" gap="sm">
        {banner.poster && (
          <SafeImage
            src={getBannerPoster(banner.poster)}
            alt=""
            w={POSTER_WIDTH}
            h={POSTER_HEIGHT}
            radius="sm"
            fit="cover"
            loading="lazy"
            style={{ flexShrink: 0, objectPosition: 'center top' }}
          />
        )}
        <Stack gap={6} style={{ minWidth: 0, flex: 1 }}>
          <Group gap={6} wrap="wrap">
            <Badge variant="light" color={accent.primary} size="sm">
              {BANNER_KIND_LABEL[banner.kind]}
            </Badge>
            {status !== 'ended' && (
              <Badge variant="filled" color={STATUS_COLOR[status]} size="sm">
                {BANNER_STATUS_LABEL[status]}
              </Badge>
            )}
          </Group>
          <Text fw={700} lineClamp={2}>
            {banner.name}
          </Text>
          <Text size="sm" c="dimmed">
            {formatIsoDate(banner.start_date)} –{' '}
            {formatIsoDate(banner.end_date)}
          </Text>
          <Group gap={6} wrap="wrap">
            {banner.character_slug && (
              <CharacterTag slug={banner.character_slug} size="md" />
            )}
            {banner.wyrmspells?.map((slug) => (
              <WyrmspellBadge key={slug} slug={slug} />
            ))}
          </Group>
        </Stack>
      </Group>
    </StaticSurface>
  );
}
