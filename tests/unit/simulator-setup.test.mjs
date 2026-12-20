import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeSetup,
  encodeSetup,
  simulatorPath,
  teamSetup,
} from '../../src/features/simulator/setup-url.ts';
import { placeMembers } from '../../src/features/simulator/simulator-model.ts';

test('a setup survives the link, names and all', () => {
  const setup = {
    members: [
      { slug: 'zeus_ssr_ex', cell: 3 },
      { slug: 'Athena', quality: 'SSR EX' },
    ],
    wyrm: 'blazing_dragon',
    spells: ['attack_aura', null, null, 'dragons_will'],
  };
  const text = encodeSetup(setup);
  assert.match(text, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(decodeSetup(text), setup);
  assert.ok(simulatorPath(setup).startsWith('/toolbox/battle-simulator?s='));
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
    spells: [null, null, 'arcane_roar', null],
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
