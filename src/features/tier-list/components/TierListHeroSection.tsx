import LastUpdated from '@/components/common/LastUpdated';
import Breadcrumbs, {
  type BreadcrumbItem,
} from '@/components/layout/Breadcrumbs';
import { StaticSurface } from '@/components/ui/Surface';
import {
  getContentTypeColor,
  normalizeContentType,
} from '@/constants/content-types';
import {
  DETAIL_HERO_WRAPPER_STYLES,
  getDetailHeroGradient,
} from '@/constants/detail-styles';
import { getLoreGlassStyles } from '@/constants/glass';
import { PAGE_WIDTH } from '@/constants/ui';
import AuthorLink from '@/features/community/AuthorLink';
import { getDisplayAuthor } from '@/features/community/display-author';
import {
  getTierListEntityType,
  type TierList,
} from '@/features/tier-list/types';
import { useGradientAccent } from '@/hooks';
import {
  Badge,
  Box,
  Container,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import type { ReactNode } from 'react';

/** Gradient header of a tier list detail page, matching the team page's. */
export default function TierListHeroSection({
  tierList,
  isDark,
  breadcrumbItems,
  actions,
  bylineActions,
}: {
  tierList: TierList;
  isDark: boolean;
  breadcrumbItems: BreadcrumbItem[];
  /** Edit, export and owner buttons beside the breadcrumbs. */
  actions: ReactNode;
  /** Upvote/report controls shown beside the byline on public detail pages. */
  bylineActions?: ReactNode;
}) {
  const { accent } = useGradientAccent();
  const displayAuthor = getDisplayAuthor(tierList);

  return (
    <Box style={DETAIL_HERO_WRAPPER_STYLES}>
      <Box
        style={getDetailHeroGradient(isDark, accent.primary, accent.secondary)}
      />
      <Container
        size={PAGE_WIDTH.WIDE}
        style={{ position: 'relative', zIndex: 1 }}
        py={{ base: 'lg', sm: 'xl' }}
      >
        <Stack gap="lg">
          <Group justify="space-between">
            <Breadcrumbs items={breadcrumbItems} />
            {actions}
          </Group>

          <Stack gap={6}>
            <Title
              order={1}
              c={isDark ? 'white' : 'dark'}
              fz={{ base: '1.5rem', sm: '2.125rem' }}
              style={{ lineHeight: 1.2, wordBreak: 'break-word' }}
            >
              {tierList.name || 'Untitled'}
            </Title>
            <Group gap="sm" align="center">
              {displayAuthor && (
                <Text size="sm" c="dimmed">
                  by{' '}
                  <AuthorLink
                    author={tierList.community?.author}
                    fallback={tierList.author}
                  />
                </Text>
              )}
              <LastUpdated timestamp={tierList.last_updated} />
              {bylineActions}
            </Group>
            <Group gap="sm" mt={4}>
              <Badge
                size="lg"
                variant="outline"
                color={getContentTypeColor(tierList.content_type, 'All')}
              >
                {normalizeContentType(tierList.content_type, 'All')}
              </Badge>
              <Badge size="lg" variant="outline" color={accent.primary}>
                {getTierListEntityType(tierList) === 'noble_phantasm'
                  ? 'Noble Phantasms'
                  : 'Characters'}
              </Badge>
            </Group>
          </Stack>

          {tierList.description && (
            <StaticSurface p="md" style={getLoreGlassStyles(isDark)}>
              <Text size="sm" lh={1.6}>
                {tierList.description}
              </Text>
            </StaticSurface>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
