/** Chip filter selections by group key; an empty group matches everything. */
export type ChipSelection<K extends string> = Record<K, string[]>;

export function emptyChipSelection<K extends string>(
  keys: readonly K[],
): ChipSelection<K> {
  return Object.fromEntries(
    keys.map((key) => [key, [] as string[]]),
  ) as ChipSelection<K>;
}

/** True when nothing in the group is selected or the value is one of the picks. */
export function matchesChips(
  selected: readonly string[],
  value: string | number | undefined,
): boolean {
  return (
    selected.length === 0 ||
    (value !== undefined && selected.includes(String(value)))
  );
}

export function countChipSelection<K extends string>(
  selection: ChipSelection<K>,
): number {
  return Object.values<string[]>(selection).reduce(
    (total, values) => total + values.length,
    0,
  );
}
