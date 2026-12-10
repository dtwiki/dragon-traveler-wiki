import BattleLineupTable from '@/features/wiki/battles/components/BattleLineupTable';
import type { HeartTrialBattle } from '@/features/wiki/affection/types';
import { battlePower } from '@/features/wiki/affection/utils';
import type { ReactNode } from 'react';

/** Enemy lineups; `label` renders the first column of each battle's row. */
export default function HeartTrialBattleTable({
  rows,
}: {
  rows: { key: string; label: ReactNode; battle: HeartTrialBattle }[];
}) {
  return (
    <BattleLineupTable
      labelHeader="Difficulty"
      withWyrm
      rows={rows.map(({ key, label, battle }) => ({
        key,
        label,
        power: battlePower(battle),
        enemies: battle.enemies,
        wyrm: battle.wyrm,
      }))}
    />
  );
}
