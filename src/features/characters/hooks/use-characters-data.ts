import { useContext, useMemo } from 'react';
import type { Character } from '@/features/characters/types';
import type { ChangeIndexEntry, EntityChangeHistory } from '@/types/changes';
import { LocaleContext } from '@/contexts/locale';
import { useLocalePath, useLocaleChangesPath } from '@/hooks/use-locale-path';
import { useDataFetch } from '@/hooks/use-data-fetch';
import { changesPath, dataPath, DEFAULT_LOCALE } from '@/utils/data-paths';
import { parseObjectArray, parseObjectRecord } from '@/utils/data-validation';
import { withArrivedGlobalReleases } from '@/utils/region';

export function useCharacters() {
  const { locale } = useContext(LocaleContext);
  const localePath = useLocalePath('characters.json');
  const enUSPath = dataPath('characters.json', DEFAULT_LOCALE);

  const localeResult = useDataFetch<Character[]>(
    localePath,
    [],
    parseObjectArray<Character>,
  );
  // Always fetch enUS so missing locale characters can fall back to it.
  // When locale is already enUS, both paths are identical and the cache deduplicates the request.
  const enUSResult = useDataFetch<Character[]>(
    enUSPath,
    [],
    parseObjectArray<Character>,
  );

  const data = useMemo(() => {
    if (locale === DEFAULT_LOCALE) {
      return withArrivedGlobalReleases(localeResult.data);
    }

    const localeBySlug = new Map(localeResult.data.map((c) => [c.slug, c]));
    const merged = [...localeResult.data];
    for (const enChar of enUSResult.data) {
      if (!localeBySlug.has(enChar.slug)) {
        merged.push(enChar);
      }
    }
    return withArrivedGlobalReleases(merged);
  }, [locale, localeResult.data, enUSResult.data]);

  return {
    data,
    // For non-enUS locales, wait for both fetches before reporting done.
    loading:
      localeResult.loading || (locale !== DEFAULT_LOCALE && enUSResult.loading),
    // Only surface the enUS error — a locale fetch failure just means graceful fallback.
    error: locale === DEFAULT_LOCALE ? localeResult.error : enUSResult.error,
    retry: () => {
      localeResult.retry();
      if (locale !== DEFAULT_LOCALE) enUSResult.retry();
    },
  };
}

/**
 * Fetches a character change-history file for the current locale, falling
 * back to enUS for slugs the locale file lacks.
 */
function useLocalizedCharacterChanges<Entry extends EntityChangeHistory>(
  filename: string,
) {
  const { locale } = useContext(LocaleContext);
  const localePath = useLocaleChangesPath(filename);
  const enUSPath = changesPath(filename, DEFAULT_LOCALE);

  const localeResult = useDataFetch<Record<string, Entry>>(
    localePath,
    {},
    parseObjectRecord<Entry>,
  );
  const enUSResult = useDataFetch<Record<string, Entry>>(
    enUSPath,
    {},
    parseObjectRecord<Entry>,
  );

  const data = useMemo(() => {
    if (locale === DEFAULT_LOCALE) return localeResult.data;
    // Merge: locale entries win; enUS fills in slugs absent from the locale changes file.
    return { ...enUSResult.data, ...localeResult.data };
  }, [locale, localeResult.data, enUSResult.data]);

  return {
    data,
    loading:
      localeResult.loading || (locale !== DEFAULT_LOCALE && enUSResult.loading),
    error: locale === DEFAULT_LOCALE ? localeResult.error : enUSResult.error,
    retry: () => {
      localeResult.retry();
      if (locale !== DEFAULT_LOCALE) enUSResult.retry();
    },
  };
}

/**
 * Full character change history, field diffs included. Several megabytes, so
 * only load it where the history itself is shown.
 */
export function useCharacterChanges() {
  return useLocalizedCharacterChanges<EntityChangeHistory>('characters.json');
}

/**
 * Small index derived from the character change history by the data pipeline:
 * the same keys, each with `added`, its removed/readded records, only its
 * newest field-change record (without the diff) and `update_count`. Enough for
 * lifecycle dates, "new"/"updated" badges and the History section header.
 */
export function useCharacterChangeIndex() {
  return useLocalizedCharacterChanges<ChangeIndexEntry>(
    'index/characters.json',
  );
}
