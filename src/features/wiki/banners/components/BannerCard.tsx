import { getBannerPoster } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import StatusBadge from '@/components/ui/StatusBadge';
import { StaticSurface } from '@/components/ui/Surface';
import WyrmspellBadge from '@/components/ui/WyrmspellBadge';
import CharacterTag from '@/features/characters/components/CharacterTag';
import { useGradientAccent } from '@/hooks';
import { formatDateRange } from '@/utils/timestamps';
import { Badge, Group, Stack, Text } from '@mantine/core';
import type { ScheduleStatus } from '@/utils/schedule-status';
import type { Banner } from '../types';
import { BANNER_KIND_LABEL } from '../utils';

// Phones get a smaller poster so the date range fits on one line beside it.
const POSTER_WIDTH = { base: 112, sm: 176 };
const POSTER_HEIGHT = { base: 70, sm: 110 };

interface BannerCardProps {
  banner: Banner;
  status: ScheduleStatus;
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
            {status !== 'ended' && <StatusBadge status={status} />}
          </Group>
          <Text fw={700} lineClamp={2}>
            {banner.name}
          </Text>
          <Text size="sm" c="dimmed">
            {formatDateRange(banner.start_date, banner.end_date)}
          </Text>
          <Group gap={6} wrap="wrap">
            {banner.character_slug && (
              <CharacterTag slug={banner.character_slug} size="md" />
            )}
            {banner.characters?.map((slug) => (
              <CharacterTag key={slug} slug={slug} size="md" />
            ))}
            {banner.wyrmspells?.map((slug) => (
              <WyrmspellBadge key={slug} slug={slug} />
            ))}
          </Group>
        </Stack>
      </Group>
    </StaticSurface>
  );
}
