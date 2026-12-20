/**
 * A simulator setup as a link: `?s=` holds it as base64url JSON, so a team page
 * can open the simulator with its team and a run can be shared.
 */

import type { Team, TeamWyrmspells } from '../teams/types.ts';

export const SETUP_PARAM = 's';
export const SIMULATOR_PATH = '/toolbox/battle-simulator';

/** A character to place: by slug (or a team's legacy name and quality). */
export interface SetupMember {
  slug: string;
  quality?: string;
  /** Its cell, 0-8 from the front row's left; unplaced members take a free one. */
  cell?: number;
}

export interface SimulatorSetup {
  members: SetupMember[];
  wyrm?: string;
  /** Wyrmspell slugs for slots 1-4 (Breach, Refuge, Wildcry, Dragon's Call). */
  spells?: (string | null)[];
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
  return toBase64Url(JSON.stringify(setup));
}

const isString = (value: unknown): value is string => typeof value === 'string';

/** The setup in `text`; throws if it isn't one, as a hand-edited link may not be. */
export function decodeSetup(text: string): SimulatorSetup {
  const raw: unknown = JSON.parse(fromBase64Url(text));
  if (typeof raw !== 'object' || raw === null)
    throw new Error('The setup is not an object');
  const { members, wyrm, spells } = raw as Record<string, unknown>;
  if (!Array.isArray(members)) throw new Error('The setup has no members');
  return {
    members: members.map((member) => {
      const { slug, quality, cell } = (member ?? {}) as Record<string, unknown>;
      if (!isString(slug)) throw new Error('A member has no slug');
      return {
        slug,
        ...(isString(quality) ? { quality } : {}),
        ...(Number.isInteger(cell) ? { cell: cell as number } : {}),
      };
    }),
    ...(isString(wyrm) ? { wyrm } : {}),
    ...(Array.isArray(spells)
      ? { spells: spells.map((spell) => (isString(spell) ? spell : null)) }
      : {}),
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
  const spells = SPELL_SLOTS.map((key) => team.wyrmspells?.[key] ?? null);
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
