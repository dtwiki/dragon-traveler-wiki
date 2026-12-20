import type { RefObject } from 'react';
import type { Team } from '@/features/teams/types';
import { downloadElementAsImage } from '@/utils/export-image';
import { simulatorPath, teamSetup } from '@/features/simulator/setup-url';

/** The battle simulator, opened with this team. */
export function simulatorPathForTeam(team: Team): string {
  return simulatorPath(teamSetup(team));
}

/** Whether the team names a wyrm or any wyrmspell. */
export function hasTeamWyrmSetup(team: Team): boolean {
  return Boolean(team.wyrm) || hasTeamWyrmspells(team);
}

export function hasTeamWyrmspells(team: Team): boolean {
  const spells = team.wyrmspells;
  if (!spells) return false;

  return Boolean(
    spells.breach || spells.refuge || spells.wildcry || spells.dragons_call,
  );
}

export async function exportTeamCompositionAsImage(
  exportRef: RefObject<HTMLDivElement | null>,
  teamName: string,
  isDark: boolean,
): Promise<void> {
  if (!exportRef.current) return;
  await downloadElementAsImage(exportRef.current, teamName, isDark);
}
