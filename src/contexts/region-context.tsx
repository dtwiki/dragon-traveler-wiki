import { STORAGE_KEY } from '@/constants/ui';
import { parseRegionMode, type RegionMode } from '@/utils/region';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { RegionContext } from './region';

function loadRegionMode(): RegionMode {
  if (typeof window === 'undefined') return parseRegionMode(null);
  return parseRegionMode(window.localStorage.getItem(STORAGE_KEY.REGION_MODE));
}

export function RegionProvider({ children }: { children: ReactNode }) {
  const [regionMode, setRegionModeState] = useState<RegionMode>(loadRegionMode);

  const setRegionMode = useCallback((value: RegionMode) => {
    setRegionModeState(value);
    window.localStorage.setItem(STORAGE_KEY.REGION_MODE, value);
  }, []);

  const value = useMemo(
    () => ({ regionMode, setRegionMode }),
    [regionMode, setRegionMode],
  );

  return (
    <RegionContext.Provider value={value}>{children}</RegionContext.Provider>
  );
}
