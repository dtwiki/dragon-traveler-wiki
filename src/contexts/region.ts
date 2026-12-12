import { createContext } from 'react';
import { DEFAULT_REGION_MODE, type RegionMode } from '@/utils/region';

export interface RegionContextValue {
  regionMode: RegionMode;
  setRegionMode: (value: RegionMode) => void;
}

export const RegionContext = createContext<RegionContextValue>({
  regionMode: DEFAULT_REGION_MODE,
  setRegionMode: () => {},
});
