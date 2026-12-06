import { useSearchParams } from 'react-router';
import {
  resolveTabParam,
  setDefaultOmittingSearchParam,
} from '@/utils/search-param-tabs';

/**
 * Syncs a tab selection with a URL search parameter.
 * The default tab value is omitted from the URL for a clean URL.
 *
 * @param paramName  The search param key (e.g. 'tab')
 * @param defaultTab The default tab value (omitted from URL when active)
 * @param validTabs  List of valid tab values; invalid URL values fall back to default
 */
export function useTabParam(
  paramName: string,
  defaultTab: string,
  validTabs: string[],
): [string, (tab: string | null) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get(paramName);
  const tab = resolveTabParam(raw, defaultTab, validTabs);

  function setTab(value: string | null) {
    setSearchParams((previous) =>
      setDefaultOmittingSearchParam(previous, paramName, value, defaultTab),
    );
  }

  return [tab, setTab];
}
