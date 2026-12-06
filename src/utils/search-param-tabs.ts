export function resolveTabParam(
  rawValue: string | null,
  defaultTab: string,
  validTabs: readonly string[],
): string {
  return rawValue && validTabs.includes(rawValue) ? rawValue : defaultTab;
}

export function setDefaultOmittingSearchParam(
  current: URLSearchParams,
  paramName: string,
  value: string | null,
  defaultValue: string,
): URLSearchParams {
  const next = new URLSearchParams(current);
  const resolvedValue = value ?? defaultValue;
  if (resolvedValue === defaultValue) {
    next.delete(paramName);
  } else {
    next.set(paramName, resolvedValue);
  }
  return next;
}
