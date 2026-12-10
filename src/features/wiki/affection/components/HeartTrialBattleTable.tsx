import { getWyrmIcon } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { IMAGE_SIZE } from '@/constants/ui';
import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import {
  buildCharacterByIdentityMap,
  getCharacterRoutePath,
} from '@/features/characters/utils/character-route';
import type {
  HeartTrialBattle,
  BattleWyrm,
} from '@/features/wiki/affection/types';
import { battlePower, formatEnemyLevel } from '@/features/wiki/affection/utils';
import { Anchor, Group, Stack, Table, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { Link } from 'react-router';

export function WyrmCell({ wyrm }: { wyrm?: BattleWyrm }) {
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
      <Stack gap={0} style={{ whiteSpace: 'nowrap' }}>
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

/** Enemy lineups; `label` renders the first column of each battle's row. */
export default function HeartTrialBattleTable({
  rows,
}: {
  rows: { key: string; label: ReactNode; battle: HeartTrialBattle }[];
}) {
  const { data: characters } = useCharacters();
  const characterByIdentity = useMemo(
    () => buildCharacterByIdentityMap(characters),
    [characters],
  );

  return (
    <Table.ScrollContainer minWidth={560}>
      <Table striped verticalSpacing="xs">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Difficulty</Table.Th>
            <Table.Th>Enemies</Table.Th>
            <Table.Th>Wyrm</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {rows.map(({ key, label, battle }) => (
            <Table.Tr key={key}>
              <Table.Td>
                <Stack gap={0} style={{ whiteSpace: 'nowrap' }}>
                  {label}
                  <Text size="xs" c="dimmed">
                    Power {battlePower(battle).toLocaleString()}
                  </Text>
                </Stack>
              </Table.Td>
              <Table.Td>
                <Group gap="xs" wrap="wrap">
                  {battle.enemies.map((enemy) => {
                    const character = characterByIdentity.get(
                      enemy.character_slug,
                    );
                    const name = character?.name ?? enemy.character_slug;
                    return (
                      <Stack key={enemy.position} gap={0} align="center">
                        <CharacterPortrait
                          name={name}
                          size={IMAGE_SIZE.PORTRAIT_SM}
                          quality={character?.quality}
                          assetKey={enemy.character_slug}
                          routePath={
                            character
                              ? getCharacterRoutePath(character)
                              : `/characters/${enemy.character_slug}`
                          }
                          link
                          tooltip={`${name} · Power ${enemy.power.toLocaleString()}`}
                          loading="lazy"
                        />
                        <Text size="xs" c="dimmed">
                          Lv. {formatEnemyLevel(enemy)}
                        </Text>
                      </Stack>
                    );
                  })}
                </Group>
              </Table.Td>
              <Table.Td>
                <WyrmCell wyrm={battle.wyrm} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
