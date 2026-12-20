/**
 * A simulator setup as a link: `?s=` holds it as base64url JSON, so a team page
 * can open the simulator with its team and a run can be shared.
 */

import type { Team, TeamWyrmspells } from '../teams/types.ts';
import type { SystemSettings } from './bonus-systems.ts';
import type { RelicChoice } from './components/SimulatorBonusSettings.tsx';
import type { GearSettings } from './gear-relic-bonuses.ts';
import { OPPONENT_KINDS, type OpponentChoice } from './opponents.ts';
import type { DummyStats, SharedStats } from './simulator-model.ts';
import type { LevelSettings } from './stat-preset.ts';

export const SETUP_PARAM = 's';
export const SIMULATOR_PATH = '/toolbox/battle-simulator';

/** A character to place: by slug (or a team's legacy name and quality). */
export interface SetupMember {
  slug: string;
  quality?: string;
  /** Its cell, 0-8 from the front row's left; unplaced members take a free one. */
  cell?: number;
  /** Its star; absent for its highest. */
  star?: number;
  /** Gear set slugs it wears. */
  sets?: string[];
}

/** A wyrmspell; absent quality and star mean its highest. */
export interface SetupSpell {
  slug: string;
  quality?: number;
  star?: number;
}

/** The run's settings that differ from the page's defaults. */
export interface SetupSettings {
  statsMode?: 'preset' | 'shared';
  /** Everyone's stats when `statsMode` is shared. */
  stats?: SharedStats;
  level?: LevelSettings;
  gear?: GearSettings;
  relic?: RelicChoice;
  systems?: Partial<SystemSettings>;
  dummy?: DummyStats;
  /** A game battle to fight instead of the dummy. */
  opponent?: OpponentChoice;
  skillLevel?: number;
  durationSeconds?: number;
  critChance?: number;
  critDamage?: number;
}

export interface SimulatorSetup {
  members: SetupMember[];
  wyrm?: string;
  /** Absent for the wyrm's highest star. */
  wyrmStar?: number;
  /** The wyrm's own stats; absent to base them on the team. */
  wyrmStats?: SharedStats;
  /** Wyrmspells for slots 1-4 (Breach, Refuge, Wildcry, Dragon's Call). */
  spells?: (SetupSpell | null)[];
  settings?: SetupSettings;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(
    Uint8Array.from(binary, (char) => char.charCodeAt(0)),
  );
}

export function encodeSetup(setup: SimulatorSetup): string {
  // A wyrmspell at its highest quality and star is written as its slug alone.
  const spells = setup.spells?.map((spell) =>
    spell && spell.quality == null && spell.star == null ? spell.slug : spell,
  );
  return toBase64Url(JSON.stringify(spells ? { ...setup, spells } : setup));
}

type Field = 'number' | 'number?' | 'string?' | 'boolean' | 'strings';

const isString = (value: unknown): value is string => typeof value === 'string';
/** Every number the simulator takes is finite and never below zero. */
const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function fits(value: unknown, field: Field): boolean {
  switch (field) {
    case 'number':
      return isAmount(value);
    case 'number?':
      return value === null || isAmount(value);
    case 'string?':
      return value === null || isString(value);
    case 'boolean':
      return typeof value === 'boolean';
    case 'strings':
      return Array.isArray(value) && value.every(isString);
  }
}

/**
 * The fields of `raw` that fit `spec`. A group read whole is dropped when any
 * field is missing or wrong; a partial one keeps the fields that fit, so a link
 * made before a setting existed still opens.
 */
function readGroup<T>(
  raw: unknown,
  spec: Record<keyof T & string, Field>,
  whole: true,
): T | undefined;
function readGroup<T>(
  raw: unknown,
  spec: Record<keyof T & string, Field>,
  whole: false,
): Partial<T> | undefined;
function readGroup<T>(
  raw: unknown,
  spec: Record<keyof T & string, Field>,
  whole: boolean,
): Partial<T> | undefined {
  if (!isRecord(raw)) return undefined;
  const group: Record<string, unknown> = {};
  for (const [key, field] of Object.entries<Field>(spec)) {
    if (fits(raw[key], field)) group[key] = raw[key];
    else if (whole) return undefined;
  }
  return Object.keys(group).length > 0 ? (group as Partial<T>) : undefined;
}

const STATS: Record<keyof SharedStats, Field> = {
  attack: 'number',
  hp: 'number',
  armor: 'number',
  magicResist: 'number',
  penetration: 'number',
  attackSpeed: 'number',
};
const LEVEL: Record<keyof LevelSettings, Field> = {
  grade: 'number',
  level: 'number',
  peakLevel: 'number',
};
const GEAR: Record<keyof GearSettings, Field> = {
  quality: 'string?',
  resonanceLevel: 'number',
  extraAttackPercent: 'number',
  extraHpPercent: 'number',
};
const RELIC: Record<keyof RelicChoice, Field> = {
  scrolls: 'strings',
  categoryLevel: 'number',
  star: 'number',
};
const DUMMY: Record<keyof DummyStats, Field> = {
  hp: 'number',
  armor: 'number',
  magicResist: 'number',
};
const SYSTEMS: Record<keyof SystemSettings, Field> = {
  codexPerFaction: 'number',
  codexStep: 'number',
  skins: 'boolean',
  noblePhantasmStar: 'number?',
  noblePhantasmLevel: 'number',
  subclassLevel: 'number',
  talentLevel: 'number',
  crownCoreLevel: 'number',
  crownFactionLevel: 'number',
  wyrmStars: 'number',
  stellarRank: 'string?',
  allianceLevel: 'number?',
  howlkinStar: 'number?',
  wyrmspellCount: 'number',
  wyrmspellQuality: 'string?',
  wyrmspellStar: 'number',
  affectionLevel: 'number',
};

function readOpponent(raw: unknown): OpponentChoice | undefined {
  if (!isRecord(raw)) return undefined;
  const kind = OPPONENT_KINDS.find((entry) => entry.value === raw.kind)?.value;
  return kind && isString(raw.group) && Number.isInteger(raw.battle)
    ? { kind, group: raw.group, battle: raw.battle as number }
    : undefined;
}

function readSettings(raw: unknown): SetupSettings | undefined {
  if (!isRecord(raw)) return undefined;
  const settings: SetupSettings = {
    ...(raw.statsMode === 'preset' || raw.statsMode === 'shared'
      ? { statsMode: raw.statsMode }
      : {}),
    stats: readGroup<SharedStats>(raw.stats, STATS, true),
    level: readGroup<LevelSettings>(raw.level, LEVEL, true),
    gear: readGroup<GearSettings>(raw.gear, GEAR, true),
    relic: readGroup<RelicChoice>(raw.relic, RELIC, true),
    systems: readGroup<SystemSettings>(raw.systems, SYSTEMS, false),
    dummy: readGroup<DummyStats>(raw.dummy, DUMMY, true),
    opponent: readOpponent(raw.opponent),
    ...(isAmount(raw.skillLevel) ? { skillLevel: raw.skillLevel } : {}),
    ...(isAmount(raw.durationSeconds)
      ? { durationSeconds: raw.durationSeconds }
      : {}),
    ...(isAmount(raw.critChance) ? { critChance: raw.critChance } : {}),
    ...(isAmount(raw.critDamage) ? { critDamage: raw.critDamage } : {}),
  };
  for (const key of Object.keys(settings) as (keyof SetupSettings)[]) {
    if (settings[key] === undefined) delete settings[key];
  }
  return Object.keys(settings).length > 0 ? settings : undefined;
}

function readSpell(raw: unknown): SetupSpell | null {
  if (isString(raw)) return { slug: raw };
  if (!isRecord(raw) || !isString(raw.slug)) return null;
  return {
    slug: raw.slug,
    ...(isAmount(raw.quality) ? { quality: raw.quality } : {}),
    ...(isAmount(raw.star) ? { star: raw.star } : {}),
  };
}

/**
 * The setup in `text`; throws if it isn't one, as a hand-edited link may not
 * be. Settings that don't fit are left out, and the page keeps its own.
 */
export function decodeSetup(text: string): SimulatorSetup {
  const raw: unknown = JSON.parse(fromBase64Url(text));
  if (!isRecord(raw)) throw new Error('The setup is not an object');
  const { members, wyrm, wyrmStar, wyrmStats, spells, settings } = raw;
  if (!Array.isArray(members)) throw new Error('The setup has no members');
  const readStats = readGroup<SharedStats>(wyrmStats, STATS, true);
  const readSettingsValue = readSettings(settings);
  return {
    members: members.map((member) => {
      const { slug, quality, cell, star, sets } = isRecord(member)
        ? member
        : {};
      if (!isString(slug)) throw new Error('A member has no slug');
      return {
        slug,
        ...(isString(quality) ? { quality } : {}),
        ...(Number.isInteger(cell) ? { cell: cell as number } : {}),
        ...(isAmount(star) ? { star } : {}),
        ...(fits(sets, 'strings') ? { sets: sets as string[] } : {}),
      };
    }),
    ...(isString(wyrm) ? { wyrm } : {}),
    ...(isAmount(wyrmStar) ? { wyrmStar } : {}),
    ...(readStats ? { wyrmStats: readStats } : {}),
    ...(Array.isArray(spells) ? { spells: spells.map(readSpell) } : {}),
    ...(readSettingsValue ? { settings: readSettingsValue } : {}),
  };
}

export function simulatorPath(setup: SimulatorSetup): string {
  return `${SIMULATOR_PATH}?${SETUP_PARAM}=${encodeSetup(setup)}`;
}

/** Wyrmspell slot order: `MythSkillSlot` 1-4 take `MythMagic.Type` 1-4. */
const SPELL_SLOTS: (keyof TeamWyrmspells)[] = [
  'breach',
  'refuge',
  'wildcry',
  'dragons_call',
];

/** A team as a setup: its members where they stand, its wyrm and wyrmspells. */
export function teamSetup(team: Team): SimulatorSetup {
  const spells = SPELL_SLOTS.map((key) => {
    const slug = team.wyrmspells?.[key];
    return slug ? { slug } : null;
  });
  return {
    members: team.members.map((member) => ({
      slug: member.character_slug,
      ...(member.character_quality
        ? { quality: member.character_quality }
        : {}),
      ...(member.position
        ? { cell: member.position.row * 3 + member.position.col }
        : {}),
    })),
    ...(team.wyrm ? { wyrm: team.wyrm } : {}),
    ...(spells.some(Boolean) ? { spells } : {}),
  };
}
