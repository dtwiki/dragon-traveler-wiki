import { useMemo } from 'react';
import type { RegionScoped } from '@/utils/region';
import { getAnswerPool, getTodayAnswerSlug } from '../utils/daily-answer';

/**
 * Deterministically picks today's answer from the global characters in
 * `pool`, namespaced by `modeSalt`.
 */
export function useDailyAnswer<T extends RegionScoped & { slug: string }>(
  pool: T[],
  todayStr: string,
  modeSalt = '',
): T | null {
  return useMemo(() => {
    const answerPool = getAnswerPool(pool);
    if (answerPool.length === 0) return null;
    const sortedSlugs = answerPool.map((c) => c.slug).sort();
    const answerSlug = getTodayAnswerSlug(todayStr, sortedSlugs, modeSalt);
    return answerPool.find((c) => c.slug === answerSlug) ?? null;
  }, [pool, todayStr, modeSalt]);
}
