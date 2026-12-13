import LastUpdated from '@/components/common/LastUpdated';
import { getRouteSummary } from '@/constants/route-meta';
import { Box, Flex, Group, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';

interface ListPageHeaderProps {
  title: string;
  timestamp?: number | null;
  /** Subtitle shown under the title; defaults to the route's `summary` */
  description?: ReactNode;
  /** Page actions (export, data correction, …) kept on the title row */
  children?: ReactNode;
}

export default function ListPageHeader({
  title,
  timestamp,
  description,
  children,
}: ListPageHeaderProps) {
  const { pathname } = useLocation();
  const subtitle = description ?? getRouteSummary(pathname);

  // On phones the updated stamp sits under the title, so the actions always
  // fit on the title row instead of wrapping below long titles.
  const header = (
    <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
      <Flex
        direction={{ base: 'column', sm: 'row' }}
        align={{ base: 'flex-start', sm: 'baseline' }}
        columnGap="sm"
        style={{ flex: '1 1 auto', minWidth: 0 }}
      >
        <Title
          order={1}
          fz={{ base: '1.5rem', sm: '2.125rem' }}
          style={{ wordBreak: 'break-word' }}
        >
          {title}
        </Title>
        {timestamp != null && <LastUpdated timestamp={timestamp} />}
      </Flex>
      {children && <Box style={{ flexShrink: 0 }}>{children}</Box>}
    </Group>
  );

  if (!subtitle) return header;

  return (
    <Stack gap={4}>
      {header}
      <Text c="dimmed" size="sm">
        {subtitle}
      </Text>
    </Stack>
  );
}
