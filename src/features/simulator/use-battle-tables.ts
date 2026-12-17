import { clearCachedJson, fetchJsonCached } from '@/utils/cached-json-fetch';
import { useCallback, useEffect, useState } from 'react';
import {
  BATTLE_TABLE_FILES,
  battleTablePath,
  loadBattleTables,
  type BattleTableName,
  type BattleTables,
} from './tables.ts';

export interface BattleTablesResult {
  tables: BattleTables | null;
  loading: boolean;
  error: Error | null;
  retry: () => void;
}

/** Load the battle tables once for the page; they are large, so only here. */
export function useBattleTables(): BattleTablesResult {
  const [tables, setTables] = useState<BattleTables | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadBattleTables((path) =>
      fetchJsonCached(path, import.meta.env.BASE_URL + path),
    )
      .then((loaded) => {
        if (!cancelled) setTables(loaded);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Failed to load the battle tables:', err);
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
    setError(null);
    setTables(null);
    setAttempt((value) => value + 1);
  }, []);

  return { tables, loading: !tables && !error, error, retry };
}
