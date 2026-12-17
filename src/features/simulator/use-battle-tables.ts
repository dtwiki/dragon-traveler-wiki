import { clearCachedJson, fetchJsonCached } from '@/utils/cached-json-fetch';
import { useCallback, useEffect, useState } from 'react';
import {
  BATTLE_TABLE_FILES,
  battleTablePath,
  loadBattleTables,
  type BattleTableName,
  type BattleTables,
} from './tables.ts';
import {
  loadStatTables,
  STAT_FILES,
  statFilePath,
  type StatTables,
} from './stat-preset.ts';

export interface BattleTablesResult {
  tables: BattleTables | null;
  stats: StatTables | null;
  loading: boolean;
  error: Error | null;
  retry: () => void;
}

/**
 * Load the battle tables and the stat files once for the page; the battle
 * tables are large, so only here.
 */
export function useBattleTables(): BattleTablesResult {
  const [loaded, setLoaded] = useState<{
    tables: BattleTables;
    stats: StatTables;
  } | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const fetchJson = (path: string) =>
      fetchJsonCached(path, import.meta.env.BASE_URL + path);
    Promise.all([loadBattleTables(fetchJson), loadStatTables(fetchJson)])
      .then(([tables, stats]) => {
        if (!cancelled) setLoaded({ tables, stats });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Failed to load the battle data:', err);
        setError(err instanceof Error ? err : new Error(String(err)));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    for (const name of Object.keys(BATTLE_TABLE_FILES) as BattleTableName[]) {
      clearCachedJson(battleTablePath(name));
    }
    for (const file of Object.values(STAT_FILES)) {
      clearCachedJson(statFilePath(file));
    }
    setError(null);
    setLoaded(null);
    setAttempt((value) => value + 1);
  }, []);

  return {
    tables: loaded?.tables ?? null,
    stats: loaded?.stats ?? null,
    loading: !loaded && !error,
    error,
    retry,
  };
}
