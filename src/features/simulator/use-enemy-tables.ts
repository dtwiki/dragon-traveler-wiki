import { clearCachedJson, fetchJsonCached } from '@/utils/cached-json-fetch';
import { useCallback, useEffect, useState } from 'react';
import {
  ENEMY_TABLE_FILES,
  loadEnemyTables,
  type EnemyTables,
} from './enemies.ts';

export interface EnemyTablesResult {
  tables: EnemyTables | null;
  loading: boolean;
  error: Error | null;
  retry: () => void;
}

/**
 * Load the enemy tables once `enabled`: the monsters alone are about 15 MB, so
 * only when an enemy team is picked.
 */
export function useEnemyTables(enabled: boolean): EnemyTablesResult {
  const [tables, setTables] = useState<EnemyTables | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const wanted = enabled && !tables;

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    loadEnemyTables((path) =>
      fetchJsonCached(path, import.meta.env.BASE_URL + path),
    )
      .then((loaded) => {
        if (!cancelled) setTables(loaded);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Failed to load the enemy data:', err);
        setError(err instanceof Error ? err : new Error(String(err)));
      });
    return () => {
      cancelled = true;
    };
  }, [wanted, attempt]);

  const retry = useCallback(() => {
    for (const file of Object.values(ENEMY_TABLE_FILES)) {
      clearCachedJson(`data/global/battle/${file}`);
    }
    setError(null);
    setAttempt((value) => value + 1);
  }, []);

  return { tables, loading: wanted && !error, error, retry };
}
