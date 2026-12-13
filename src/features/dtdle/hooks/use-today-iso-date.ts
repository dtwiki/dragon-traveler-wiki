import { useEffect, useState } from 'react';
import { todayIsoDate } from '@/utils/timestamps';

const CHECK_INTERVAL_MS = 60_000;

/**
 * Tracks today's ISO date, refreshing on an interval and whenever the tab
 * regains focus/visibility. A plain one-time computation would freeze the
 * date at mount, so a tab left open across midnight would keep serving
 * yesterday's puzzle until a hard reload.
 *
 * Uses the UTC calendar day, not the player's local day, so every player
 * worldwide gets the same puzzle at the same moment. The reset boundary a
 * player experiences is UTC midnight, not their local midnight.
 */
export function useTodayIsoDate(): string {
  const [todayStr, setTodayStr] = useState(() => todayIsoDate());

  useEffect(() => {
    const refresh = () => setTodayStr(todayIsoDate());
    const interval = setInterval(refresh, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return todayStr;
}
