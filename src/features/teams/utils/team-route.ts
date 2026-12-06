import { getSavedBuilderItemKey } from '@/features/builders/saved-builder-item';
import { getCommunityRoutePath } from '@/features/community/route';
import type { Team } from '@/features/teams/types';

export function getTeamRoutePath(
  team: Pick<Team, 'name' | 'community'>,
): string {
  return getCommunityRoutePath('/teams', team);
}

export const SAVED_TEAMS_PATH = '/teams?mode=saved';

export function getSavedTeamRoutePath(team: Pick<Team, 'name'>) {
  return `/teams/saved/${getSavedBuilderItemKey(team.name)}`;
}
