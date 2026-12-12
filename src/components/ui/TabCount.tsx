import { Badge } from '@mantine/core';
import { useGradientAccent } from '@/hooks';

/**
 * Number of entries behind a tab, for a `Tabs.Tab` `rightSection`. Only tabs
 * that list entries carry one; usage views and reference tables don't.
 */
export default function TabCount({ count }: { count: number | undefined }) {
  const { accent } = useGradientAccent();
  if (count === undefined) return null;
  return (
    <Badge size="xs" variant="light" color={accent.primary}>
      {count.toLocaleString()}
    </Badge>
  );
}
