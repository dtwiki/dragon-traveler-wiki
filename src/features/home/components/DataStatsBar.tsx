import {
  Box,
  Group,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import {
  IoArchive,
  IoBook,
  IoCube,
  IoDiamond,
  IoEgg,
  IoFlag,
  IoFlame,
  IoFlash,
  IoGrid,
  IoMusicalNotes,
  IoPaw,
  IoPeople,
  IoPrism,
  IoRibbon,
  IoShield,
  IoShirt,
  IoSkull,
  IoSparkles,
} from 'react-icons/io5';
import { Link } from 'react-router';
import LastUpdated from '@/components/common/LastUpdated';
import { LoadingRegion } from '@/components/layout/PageLoadingSkeleton';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import {
  useArtifacts,
  useBanners,
  useBosses,
  useCosmeticSearchItems,
  useGear,
  useHowlkins,
  useLoreChapters,
  useMusicTracks,
  useNoblePhantasms,
  useRelics,
  useResources,
  useRunestones,
  useStatusEffects,
  useSubclasses,
  useTrials,
  useWyrms,
  useWyrmspells,
} from '@/features/wiki/hooks/use-wiki-data';
import { useGradientAccent, useRegionFilter } from '@/hooks';
import type { RegionScoped } from '@/utils/region';

type StatSource = {
  label: string;
  to: string;
  icon: React.ComponentType<{ size?: number }>;
  data: (RegionScoped & { last_updated?: number | null })[];
  loading: boolean;
};

// 18 entries fill whole rows at 3, 6 and 9 columns. Main Story and Talent
// Trees are left out: their files are over 0.7 MB each, too heavy to fetch on
// the home page for one number.
const GRID_COLS = { base: 3, xs: 6, lg: 9 } as const;

export default function DataStatsBar() {
  const { accent } = useGradientAccent();
  const { filterRegion } = useRegionFilter();
  const accentCycle = [accent.primary, accent.secondary, accent.tertiary];

  const sources: StatSource[] = [
    {
      label: 'Artifacts',
      to: '/artifacts',
      icon: IoDiamond,
      ...useArtifacts(),
    },
    { label: 'Banners', to: '/banners', icon: IoFlag, ...useBanners() },
    { label: 'Bosses', to: '/bosses', icon: IoSkull, ...useBosses() },
    {
      label: 'Characters',
      to: '/characters',
      icon: IoPeople,
      ...useCharacters(),
    },
    {
      label: 'Cosmetics',
      to: '/cosmetics',
      icon: IoShirt,
      ...useCosmeticSearchItems(),
    },
    { label: 'Gear', to: '/gear', icon: IoShield, ...useGear() },
    { label: 'Howlkins', to: '/howlkins', icon: IoPaw, ...useHowlkins() },
    { label: 'Lore Chapters', to: '/lore', icon: IoBook, ...useLoreChapters() },
    {
      label: 'Music',
      to: '/music',
      icon: IoMusicalNotes,
      ...useMusicTracks(),
    },
    {
      label: 'Noble Phantasms',
      to: '/noble-phantasms',
      icon: IoFlash,
      ...useNoblePhantasms(),
    },
    { label: 'Relics', to: '/relics', icon: IoArchive, ...useRelics() },
    { label: 'Resources', to: '/resources', icon: IoCube, ...useResources() },
    {
      label: 'Runestones',
      to: '/runestones',
      icon: IoPrism,
      ...useRunestones(),
    },
    {
      label: 'Status Effects',
      to: '/status-effects',
      icon: IoSparkles,
      ...useStatusEffects(),
    },
    {
      label: 'Subclasses',
      to: '/subclasses',
      icon: IoGrid,
      ...useSubclasses(),
    },
    { label: 'Trials', to: '/trials', icon: IoRibbon, ...useTrials() },
    { label: 'Wyrms', to: '/wyrms', icon: IoEgg, ...useWyrms() },
    {
      label: 'Wyrmspells',
      to: '/wyrmspells',
      icon: IoFlame,
      ...useWyrmspells(),
    },
  ];

  const loading = sources.some((source) => source.loading);
  const mostRecentUpdate = Math.max(
    0,
    ...sources.flatMap((source) =>
      source.data.map((item) => item.last_updated ?? 0),
    ),
  );

  if (loading) {
    return (
      <LoadingRegion label="Loading data statistics">
        <SimpleGrid cols={GRID_COLS} spacing={0}>
          {sources.map((source) => (
            <Stack key={source.to} gap={4} align="center" py="sm">
              <Skeleton height={28} width={28} radius="md" />
              <Skeleton height={12} width={30} radius="xs" />
              <Skeleton height={10} width={50} radius="xs" />
            </Stack>
          ))}
        </SimpleGrid>
      </LoadingRegion>
    );
  }

  return (
    <Stack gap="md">
      <SimpleGrid cols={GRID_COLS} spacing={0}>
        {sources.map((source, index) => {
          const color = accentCycle[index % accentCycle.length];
          return (
            <Box
              key={source.to}
              component={Link}
              to={source.to}
              py="sm"
              px="xs"
              className="dt-stat-link"
              style={{ textDecoration: 'none' }}
            >
              <Stack gap={4} align="center">
                <ThemeIcon variant="light" color={color} size="lg" radius="md">
                  <source.icon size={16} />
                </ThemeIcon>
                <Text fw={800} size="lg" ta="center" lh={1} c={`${color}.7`}>
                  {filterRegion(source.data).length}
                </Text>
                <Text size="xs" c="dimmed" ta="center" lh={1.3}>
                  {source.label}
                </Text>
              </Stack>
            </Box>
          );
        })}
      </SimpleGrid>
      <Group justify="center">
        <LastUpdated timestamp={mostRecentUpdate} />
      </Group>
    </Stack>
  );
}
