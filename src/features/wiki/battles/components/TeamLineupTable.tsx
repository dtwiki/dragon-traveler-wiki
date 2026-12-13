import type { MonsterIconFolder } from '@/assets';
import BattleLineupTable from '@/features/wiki/battles/components/BattleLineupTable';
import type { BattleEnemy, BattleWyrm } from '@/features/wiki/battles/types';
import { Text } from '@mantine/core';

const TEAM_LABEL_WIDTH = 120;

/** The battles a stage or floor's player teams fight, labelled "Team 1", "Team 2", … */
export default function TeamLineupTable({
  teams,
  labelHeader,
  withWyrm,
  monsterIconFolder,
}: {
  teams: { power: number; enemies?: BattleEnemy[]; wyrm?: BattleWyrm }[];
  labelHeader?: string;
  withWyrm?: boolean;
  monsterIconFolder: MonsterIconFolder;
}) {
  return (
    <BattleLineupTable
      labelHeader={labelHeader}
      labelWidth={TEAM_LABEL_WIDTH}
      withWyrm={withWyrm}
      monsterIconFolder={monsterIconFolder}
      rows={teams.map((team, index) => ({
        key: String(index),
        label: (
          <Text size="sm" fw={600}>
            Team {index + 1}
          </Text>
        ),
        power: team.power,
        enemies: team.enemies ?? [],
        wyrm: team.wyrm,
      }))}
    />
  );
}
