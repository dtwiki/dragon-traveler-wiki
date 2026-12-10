import type { MonsterIconFolder } from '@/assets';
import { NO_WRAP } from '@/constants/styles';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import { buildCharacterByIdentityMap } from '@/features/characters/utils/character-route';
import EnemyLineup from '@/features/wiki/battles/components/EnemyLineup';
import WyrmCell from '@/features/wiki/battles/components/WyrmCell';
import type { BattleEnemy, BattleWyrm } from '@/features/wiki/battles/types';
import { Stack, Table, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { useMemo } from 'react';

export interface BattleLineupRow {
  key: string;
  /** First-column title, shown above the row's power. */
  label: ReactNode;
  power: number;
  enemies: BattleEnemy[];
  wyrm?: BattleWyrm;
}

/** Enemy lineups, one battle per row, with an optional enemy wyrm column. */
export default function BattleLineupTable({
  rows,
  labelHeader,
  labelWidth,
  withWyrm = false,
  monsterIconFolder,
}: {
  rows: BattleLineupRow[];
  /** First column header; without it the table has no header row. */
  labelHeader?: string;
  labelWidth?: number;
  withWyrm?: boolean;
  monsterIconFolder?: MonsterIconFolder;
}) {
  const { data: characters } = useCharacters();
  const characterByIdentity = useMemo(
    () => buildCharacterByIdentityMap(characters),
    [characters],
  );

  return (
    <Table.ScrollContainer minWidth={withWyrm ? 560 : 480}>
      <Table striped verticalSpacing="xs">
        {labelHeader && (
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{labelHeader}</Table.Th>
              <Table.Th>Enemies</Table.Th>
              {withWyrm && <Table.Th>Wyrm</Table.Th>}
            </Table.Tr>
          </Table.Thead>
        )}
        <Table.Tbody>
          {rows.map((row) => (
            <Table.Tr key={row.key}>
              <Table.Td w={labelWidth}>
                <Stack gap={0} style={NO_WRAP}>
                  {row.label}
                  <Text size="xs" c="dimmed">
                    Power {row.power.toLocaleString()}
                  </Text>
                </Stack>
              </Table.Td>
              <Table.Td>
                <EnemyLineup
                  enemies={row.enemies}
                  characterByIdentity={characterByIdentity}
                  monsterIconFolder={monsterIconFolder}
                />
              </Table.Td>
              {withWyrm && (
                <Table.Td>
                  <WyrmCell wyrm={row.wyrm} />
                </Table.Td>
              )}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}
