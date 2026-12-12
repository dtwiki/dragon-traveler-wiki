import { useCallback, useState } from 'react';
import {
  countChipSelection,
  emptyChipSelection,
  type ChipSelection,
} from '@/utils/chip-filters';
import { useFilterPanel } from './use-filters';

/** Chip filter groups and their filter panel, for the shared list toolbar. */
export function useChipFilters<K extends string>(keys: readonly K[]) {
  const [empty] = useState<ChipSelection<K>>(() => emptyChipSelection(keys));
  const [selected, setSelected] = useState(empty);
  const { isOpen: filterOpen, toggle: toggleFilter } = useFilterPanel();
  const setGroup = useCallback(
    (key: string, values: string[]) =>
      setSelected((current) => ({ ...current, [key]: values })),
    [],
  );
  const reset = useCallback(() => setSelected(empty), [empty]);

  return {
    selected,
    setGroup,
    reset,
    filterCount: countChipSelection(selected),
    filterOpen,
    toggleFilter,
  };
}
