import { StaticSurface } from '@/components/ui/Surface';
import { Stack } from '@mantine/core';
import type { CSSProperties, ReactNode } from 'react';

/** The panel every list page's toolbar and results sit in. */
export default function ListPanel({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <StaticSurface p={{ base: 'xs', sm: 'md' }} data-no-hover>
      <Stack gap="md" style={style}>
        {children}
      </Stack>
    </StaticSurface>
  );
}
