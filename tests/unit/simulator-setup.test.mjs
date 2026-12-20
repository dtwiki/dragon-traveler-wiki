import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeSetup,
  encodeSetup,
  simulatorPath,
  teamSetup,
} from '../../src/features/simulator/setup-url.ts';
import { placeMembers } from '../../src/features/simulator/simulator-model.ts';

test('a setup survives the link, names, settings and all', () => {
  const setup = {
    members: [
      { slug: 'zeus_ssr_ex', cell: 3, star: 12, sets: ['dawn_set'] },
      { slug: 'Athena', quality: 'SSR EX' },
    ],
    wyrm: 'blazing_dragon',
    wyrmStar: 10,
    wyrmStats: {
      attack: 1000,
      hp: 20000,
      armor: 300,
      magicResist: 300,
      penetration: 0,
      attackSpeed: 0,
    },
    spells: [
      { slug: 'attack_aura' },
      null,
      null,
      { slug: 'dragons_will', quality: 5, star: 20 },
    ],
    settings: {
      statsMode: 'preset',
      level: { grade: 4, level: 100, peakLevel: 0 },
      gear: {
        quality: null,
        resonanceLevel: 3,
        extraAttackPercent: 10,
        extraHpPercent: 0,
      },
      relic: { scrolls: ['a', 'b'], categoryLevel: 2, star: 1 },
      systems: { skins: true, stellarRank: null, codexPerFaction: 4 },
      dummy: { hp: 1e12, armor: 0, magicResist: 0 },
      opponent: { kind: 'bosses', group: 'titanborn', battle: 3101002 },
      skillLevel: 5,
      durationSeconds: 120,
      critChance: 50,
      critDamage: 200,
    },
  };
  const text = encodeSetup(setup);
  assert.match(text, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeSetup(text), setup);
  assert.ok(simulatorPath(setup).startsWith('/toolbox/battle-simulator?s='));
});

test('a wyrmspell at its highest is written as its slug, as older links have it', () => {
  const text = encodeSetup({
    members: [],
    spells: [{ slug: 'attack_aura' }, null],
  });
  assert.match(
    Buffer.from(text, 'base64url').toString(),
    /"spells":\["attack_aura",null\]/,
  );
  assert.deepEqual(decodeSetup(text).spells, [{ slug: 'attack_aura' }, null]);
});

test("settings that don't fit are left out, and the rest of the link still opens", () => {
  const decoded = decodeSetup(
    encodeSetup({
      members: [{ slug: 'zeus_ssr_ex', star: -1, sets: [1] }],
      wyrmStar: 'ten',
      wyrmStats: { attack: 1000 },
      spells: [{ slug: 'attack_aura', quality: Infinity }, 7],
      settings: {
        statsMode: 'other',
        level: { grade: 4, level: '100', peakLevel: 0 },
        systems: { skins: 'yes', codexPerFaction: 2, retired: 1 },
        dummy: { hp: -5, armor: 0, magicResist: 0 },
        opponent: { kind: 'arena', group: 'x', battle: 1 },
        critChance: 'lots',
        durationSeconds: 30,
      },
    }),
  );
  assert.deepEqual(decoded, {
    members: [{ slug: 'zeus_ssr_ex' }],
    spells: [{ slug: 'attack_aura' }, null],
    settings: { systems: { codexPerFaction: 2 }, durationSeconds: 30 },
  });
});

test('a link that is not a setup is refused', () => {
  assert.throws(() => decodeSetup('not base64 json'));
  assert.throws(() => decodeSetup(encodeSetup({})));
  assert.throws(() => decodeSetup(encodeSetup({ members: [{ cell: 1 }] })));
});

test('a team becomes a setup with its cells, wyrm and wyrmspells in slot order', () => {
  const setup = teamSetup({
    name: 'Test',
    content_type: 'All',
    faction: 'wild_spirit',
    last_updated: 0,
    members: [
      {
        character_slug: 'anubis_ssr_plus',
        overdrive_order: null,
        position: { row: 0, col: 1 },
      },
      { character_slug: 'zeus_ssr_ex', overdrive_order: 1 },
    ],
    wyrm: 'jade_dragon',
    wyrmspells: { wildcry: 'arcane_roar' },
  });
  assert.deepEqual(setup, {
    members: [{ slug: 'anubis_ssr_plus', cell: 1 }, { slug: 'zeus_ssr_ex' }],
    wyrm: 'jade_dragon',
    spells: [null, null, { slug: 'arcane_roar' }, null],
  });
});

test('members keep cells that suit their class and the rest take free ones', () => {
  const front = [0];
  const back = [1, 2];
  const { cells, dropped } = placeMembers(
    [
      { key: 'guard', cell: 4, validRows: front },
      { key: 'mage', cell: 4, validRows: back },
      { key: 'archer', validRows: back },
      { key: 'other_mage', cell: 4, validRows: back },
    ],
    9,
    3,
  );
  // The guard can't stand in the middle row, so it takes the first front cell;
  // the second mage asking for cell 4 takes the next free back-row cell.
  assert.deepEqual(cells, [
    'guard',
    null,
    null,
    'archer',
    'mage',
    'other_mage',
    null,
    null,
    null,
  ]);
  assert.deepEqual(dropped, []);
});

test('past six members, or with no cell to stand in, a member is dropped', () => {
  const any = [0, 1, 2];
  const members = Array.from({ length: 7 }, (_, i) => ({
    key: `m${i}`,
    validRows: any,
  }));
  assert.deepEqual(placeMembers(members, 9, 3).dropped, ['m6']);
  const guards = Array.from({ length: 4 }, (_, i) => ({
    key: `g${i}`,
    validRows: [0],
  }));
  assert.deepEqual(placeMembers(guards, 9, 3).dropped, ['g3']);
});
