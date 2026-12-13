import { Anchor, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { IoCalendar } from 'react-icons/io5';
import { Link } from 'react-router';
import { StaticSurface } from '@/components/ui/Surface';
import BannerCard from '@/features/wiki/banners/components/BannerCard';
import { bannerStatus } from '@/features/wiki/banners/utils';
import { useBanners } from '@/features/wiki/hooks/use-wiki-data';
import { todayIsoDate } from '@/utils/timestamps';

/** The live and next Mythical Summon banners and their SSR EX choices. */
export default function MythicSummonBanners() {
  const { data: banners } = useBanners();
  const today = todayIsoDate();
  const mythical = banners
    .filter((banner) => banner.kind === 'mythical')
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const live = mythical.find(
    (banner) => bannerStatus(banner, today) === 'live',
  );
  const next = mythical.find(
    (banner) => bannerStatus(banner, today) === 'upcoming',
  );
  const shown = [live, next].filter((banner) => banner !== undefined);
  if (shown.length === 0) return null;

  return (
    <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
      <Stack gap="sm">
        <Group justify="space-between" align="baseline" wrap="wrap">
          <Title order={2} size="h3">
            <Group gap="xs">
              <IoCalendar />
              Featured SSR EX Luminaries
            </Group>
          </Title>
          <Anchor component={Link} to="/banners" size="sm">
            All Mythical Summon banners
          </Anchor>
        </Group>
        <Text size="sm" c="dimmed">
          Each banner lets you choose one of these Luminaries; summons and
          milestones give shards of your choice.
        </Text>
        <SimpleGrid cols={{ base: 1, md: shown.length }} spacing="sm">
          {shown.map((banner) => (
            <BannerCard
              key={banner.slug}
              banner={banner}
              status={bannerStatus(banner, today)}
            />
          ))}
        </SimpleGrid>
      </Stack>
    </StaticSurface>
  );
}
