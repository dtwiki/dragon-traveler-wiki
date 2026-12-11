import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getGearSetName,
  getGearSetPath,
} from '../../src/features/wiki/gear/utils.ts';

const sets = new Map([['crit', { name: 'Crit' }]]);
const setPiece = { name: 'Crit Helm', set: 'crit', type: 'Headgear' };
const plainPiece = { name: "Traveler's Hat", set: null, type: 'Headgear' };

test('gear set name and page come from the set slug', () => {
  assert.equal(getGearSetName(setPiece, sets), 'Crit');
  assert.equal(getGearSetPath(setPiece), '/gear-sets/crit');
});

test('plain gear has no set name or set page', () => {
  assert.equal(getGearSetName(plainPiece, sets), '');
  assert.equal(getGearSetPath(plainPiece), null);
});
