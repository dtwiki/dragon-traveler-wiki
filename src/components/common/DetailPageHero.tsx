import Breadcrumbs from '@/components/layout/Breadcrumbs';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import {
  DETAIL_HERO_WRAPPER_STYLES,
  getDetailHeroGradient,
} from '@/constants/detail-styles';
import { Box, Container, Group, Stack } from '@mantine/core';
import type { ReactNode } from 'react';
import { PAGE_WIDTH } from '@/constants/ui';

interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface DetailPageHeroProps {
  isDark: boolean;
  /** Mantine color name for the primary gradient color */
  qualityColor: string;
  /** Mantine color name for the secondary gradient color (default: 'violet') */
  secondaryColor?: string;
  /** Opacity overrides for gradient in dark/light mode */
  gradientOpacity?: { dark: number; light: number };
  breadcrumbItems: BreadcrumbItem[];
  /** Entity noun for the Report issue button, e.g. "boss"; the last breadcrumb names the entry. */
  reportEntityType: string;
  children: ReactNode;
}

export default function DetailPageHero({
  isDark,
  qualityColor,
  secondaryColor,
  gradientOpacity,
  breadcrumbItems,
  reportEntityType,
  children,
}: DetailPageHeroProps) {
  return (
    <Box style={DETAIL_HERO_WRAPPER_STYLES}>
      <Box
        style={getDetailHeroGradient(
          isDark,
          qualityColor,
          secondaryColor,
          gradientOpacity,
        )}
      />
      <Container
        size={PAGE_WIDTH.WIDE}
        style={{ position: 'relative', zIndex: 1 }}
        py={{ base: 'lg', sm: 'xl' }}
      >
        <Stack gap="lg">
          <Group
            justify="space-between"
            align="flex-start"
            wrap="nowrap"
            gap="sm"
          >
            <Breadcrumbs items={breadcrumbItems} />
            <DataCorrectionButton
              entityType={reportEntityType}
              entityName={breadcrumbItems.at(-1)?.label}
            />
          </Group>
          {children}
        </Stack>
      </Container>
    </Box>
  );
}
