import assert from 'node:assert/strict';
import test from 'node:test';
import { buildStarLevels } from '../../src/features/wiki/star-levels/star-levels.ts';

// Shaped like data/global/star-levels.json.
const level = (stars, copies, fodder = 0, divine_crystals = 0) => ({
  stars,
  copies,
  fodder,
  divine_crystals,
});
const TIERS = [
  { name: 'Base', levels: [level(5, 1), level(6, 1)] },
  { name: 'Purple', levels: [level(1, 0, 1)] },
  { name: 'Red', levels: [level(1, 2, 1)] },
  { name: 'Rainbow', levels: [level(1, 4, 6)] },
  { name: 'Divinity', levels: [level(1, 0), level(2, 1, 0, 10)] },
];

test('buildStarLevels names tiers as the game does', () => {
  assert.deepEqual(
    buildStarLevels(TIERS).map(({ label, tier }) => [label, tier]),
    [
      ['5 Star', 'base'],
      ['6 Star', 'base'],
      ['Purple 1', 'purple'],
      ['Red 1', 'red'],
      ['Rainbow Star', 'rainbow'],
      ['Divinity 1', 'divinity'],
      ['Divinity 2', 'divinity'],
    ],
  );
});

test('buildStarLevels keeps the saved star level values', () => {
  assert.deepEqual(
    buildStarLevels(TIERS).map(({ value }) => value),
    ['5', '6', 'p1', 'r1', 'legendary', 'd1', 'd2'],
  );
});

test('buildStarLevels accumulates costs', () => {
  const last = buildStarLevels(TIERS).at(-1);
  assert.equal(last.copies, 9);
  assert.equal(last.fodder, 8);
  assert.equal(last.divineCrystals, 10);
});
