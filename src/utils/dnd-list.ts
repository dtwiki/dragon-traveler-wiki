export function removeItem<T>(items: T[], item: T): T[] {
  return items.filter((entry) => entry !== item);
}

export function insertUniqueBefore<T>(items: T[], item: T, beforeItem: T): T[] {
  if (items.includes(item)) return items;
  const targetIndex = items.indexOf(beforeItem);
  if (targetIndex === -1) return [...items, item];

  const next = [...items];
  next.splice(targetIndex, 0, item);
  return next;
}

export function removeItemFromRecordArrays<T>(
  target: Record<string, T[]>,
  item: T,
): void {
  for (const key of Object.keys(target)) {
    target[key] = removeItem(target[key], item);
  }
}
