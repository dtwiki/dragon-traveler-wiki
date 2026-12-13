export interface FieldDiff {
  // Scalar change
  old?: unknown;
  new?: unknown;
  // Array change (entries, members, bench, etc.)
  added?: string[];
  removed?: string[];
  modified?: string[] | Record<string, unknown>; // items with same identity but changed content
  changed?: Record<string, { old: unknown; new: unknown }>;
}

export interface ChangeRecord {
  timestamp: number;
  type?: 'removed' | 'readded';
  fields?: Record<string, FieldDiff>;
}

export interface EntityChangeHistory {
  added: number;
  changes: ChangeRecord[];
}

export type ChangesFile = Record<string, EntityChangeHistory>;

/** An entry of a change index (`changes/index/*.json`) from the data pipeline. */
export interface ChangeIndexEntry extends EntityChangeHistory {
  /** Number of records in the full history; absent from older data. */
  update_count?: number;
}

export type ChangeIndexFile = Record<string, ChangeIndexEntry>;
