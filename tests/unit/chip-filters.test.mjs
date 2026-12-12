import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countChipSelection,
  emptyChipSelection,
  matchesChips,
} from '../../src/utils/chip-filters.ts';

test('an empty chip group matches every value', () => {
  assert.equal(matchesChips([], 'weekly'), true);
  assert.equal(matchesChips([], undefined), true);
});

test('a chip group matches only the picked values', () => {
  assert.equal(matchesChips(['weekly', 'guild'], 'guild'), true);
  assert.equal(matchesChips(['weekly'], 'guild'), false);
  assert.equal(matchesChips(['weekly'], undefined), false);
});

test('numeric values match their string chips', () => {
  assert.equal(matchesChips(['3'], 3), true);
  assert.equal(matchesChips(['1', '2'], 3), false);
});

test('the selection starts empty and counts every picked chip', () => {
  const empty = emptyChipSelection(['kinds', 'statuses']);
  assert.deepEqual(empty, { kinds: [], statuses: [] });
  assert.equal(countChipSelection(empty), 0);
  assert.equal(
    countChipSelection({ kinds: ['limited', 'wyrmspell'], statuses: ['live'] }),
    3,
  );
});
