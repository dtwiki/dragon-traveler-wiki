import { getWyrmIcon } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { NO_WRAP } from '@/constants/styles';
import { IMAGE_SIZE } from '@/constants/ui';
import type { BattleWyrm } from '@/features/wiki/battles/types';
import { Anchor, Group, Stack, Text } from '@mantine/core';
import { Link } from 'react-router';

export default function WyrmCell({ wyrm }: { wyrm?: BattleWyrm }) {
  if (!wyrm) return <>—</>;
  return (
    <Group gap="xs" wrap="nowrap">
      {wyrm.wyrm_slug && (
        <SafeImage
          src={getWyrmIcon(wyrm.wyrm_slug)}
          alt=""
          w={IMAGE_SIZE.PORTRAIT_SM}
          h={IMAGE_SIZE.PORTRAIT_SM}
          fit="contain"
        />
      )}
      <Stack gap={0} style={NO_WRAP}>
        {wyrm.wyrm_slug ? (
          <Anchor component={Link} to={`/wyrms/${wyrm.wyrm_slug}`} size="sm">
            {wyrm.name}
          </Anchor>
        ) : (
          <Text size="sm">{wyrm.name}</Text>
        )}
        <Text size="xs" c="dimmed">
          Lv. {wyrm.level}
        </Text>
      </Stack>
    </Group>
  );
}
