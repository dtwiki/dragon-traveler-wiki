import type { CrownSkill, ProgressionStat } from './types.ts';

export function formatStat(stat: ProgressionStat): string {
  return `${stat.stat} +${stat.value.toLocaleString()}${stat.percent ? '%' : ''}`;
}

export function formatStats(stats: ProgressionStat[]): string {
  return stats.map(formatStat).join(', ') || '—';
}

/** Faction level → the skills that unlock (level 1) or level up there. */
export function skillStepsByLevel(
  skills: CrownSkill[],
): Map<number, { name: string; skillLevel: number }[]> {
  const steps = new Map<number, { name: string; skillLevel: number }[]>();
  for (const skill of skills) {
    skill.levels.forEach((level, index) => {
      const step = { name: skill.name, skillLevel: index + 1 };
      steps.set(level, [...(steps.get(level) ?? []), step]);
    });
  }
  return steps;
}
