import { readStoredString } from '@/utils/saved-storage';

export function hasBuilderDraft(draftStorageKey: string): boolean {
  return Boolean(readStoredString(draftStorageKey));
}
