import assert from 'node:assert/strict';
import test from 'node:test';
import {
  giftPoints,
  giftsToClose,
  isFavouriteGift,
  levelAtPoints,
  maxPointsIntoLevel,
  planAffection,
  totalPoints,
} from '../../src/features/calculators/affection/affection-model.ts';

const level = (number, points) => ({
  name: `Lv. ${number}`,
  slug: `level_${number}`,
  level: number,
  points,
  last_updated: 0,
});
const gift = (slug, points, faction_slug) => ({
  name: slug,
  slug,
  resource_slug: slug,
  points,
  ...(faction_slug && { faction_slug }),
  last_updated: 0,
});

// Shuffled so the model has to order levels itself.
const LEVELS = [level(3, 70), level(1, 0), level(4, 170), level(2, 20)];
const GIFTS = [
  gift('dandelion', 10, 'elemental_echo'),
  gift('manna', 10, 'arcane_wisdom'),
  gift('fresh_apple', 15),
  gift('amber_necklace', 100, 'elemental_echo'),
];

test('totalPoints adds the points earned inside a level to its cumulative cost', () => {
  assert.equal(totalPoints(LEVELS, 1), 0);
  assert.equal(totalPoints(LEVELS, 3), 70);
  assert.equal(totalPoints(LEVELS, 2, 30), 50);
});

test('partial points are clamped to just below the next level', () => {
  assert.equal(maxPointsIntoLevel(LEVELS, 2), 49);
  assert.equal(totalPoints(LEVELS, 2, 500), 69);
  assert.equal(totalPoints(LEVELS, 2, -5), 20);
  assert.equal(maxPointsIntoLevel(LEVELS, 4), 0);
  assert.equal(totalPoints(LEVELS, 4, 40), 170);
  assert.equal(totalPoints(LEVELS, 99), 0);
});

test('levelAtPoints finds the level and progress for a running total', () => {
  assert.deepEqual(levelAtPoints(LEVELS, 0), {
    level: 1,
    pointsIntoLevel: 0,
    pointsToNext: 20,
    overflow: 0,
  });
  assert.deepEqual(levelAtPoints(LEVELS, 95), {
    level: 3,
    pointsIntoLevel: 25,
    pointsToNext: 75,
    overflow: 0,
  });
  assert.deepEqual(levelAtPoints(LEVELS, 70), {
    level: 3,
    pointsIntoLevel: 0,
    pointsToNext: 100,
    overflow: 0,
  });
});

test('points past the max level are reported as overflow', () => {
  assert.deepEqual(levelAtPoints(LEVELS, 200), {
    level: 4,
    pointsIntoLevel: 0,
    pointsToNext: null,
    overflow: 30,
  });
  assert.equal(levelAtPoints([], 50).level, 0);
});

test('giftPoints sums base points and ignores bad counts', () => {
  assert.equal(
    giftPoints(GIFTS, { dandelion: 3, amber_necklace: 2, fresh_apple: 1 }),
    245,
  );
  assert.equal(giftPoints(GIFTS, { manna: -4, fresh_apple: 1.7 }), 15);
  assert.equal(giftPoints(GIFTS, { unknown_gift: 10 }), 0);
  assert.equal(giftPoints(GIFTS, {}), 0);
});

test('planAffection works out the gap and where owned gifts reach', () => {
  const plan = planAffection(LEVELS, {
    currentLevel: 2,
    pointsIntoLevel: 10,
    targetLevel: 4,
    ownedPoints: 100,
  });
  assert.deepEqual(plan, {
    currentTotal: 30,
    targetTotal: 170,
    needed: 140,
    ownedPoints: 100,
    reached: { level: 3, pointsIntoLevel: 60, pointsToNext: 40, overflow: 0 },
    remaining: 40,
    surplus: 0,
  });
});

test('planAffection reports surplus once gifts pass the target', () => {
  const plan = planAffection(LEVELS, {
    currentLevel: 1,
    pointsIntoLevel: 0,
    targetLevel: 3,
    ownedPoints: 250,
  });
  assert.equal(plan.needed, 70);
  assert.equal(plan.remaining, 0);
  assert.equal(plan.surplus, 180);
  assert.equal(plan.reached.level, 4);
  assert.equal(plan.reached.overflow, 80);
});

test('planAffection rejects a target at or below the current level', () => {
  const base = { pointsIntoLevel: 0, ownedPoints: 0 };
  assert.equal(
    planAffection(LEVELS, { ...base, currentLevel: 3, targetLevel: 3 }),
    null,
  );
  assert.equal(
    planAffection(LEVELS, { ...base, currentLevel: 4, targetLevel: 2 }),
    null,
  );
  assert.equal(
    planAffection(LEVELS, { ...base, currentLevel: 1, targetLevel: 9 }),
    null,
  );
  assert.equal(
    planAffection([], { ...base, currentLevel: 1, targetLevel: 2 }),
    null,
  );
});

test('giftsToClose groups gifts by points, highest first, with counts rounded up', () => {
  const tiers = giftsToClose(GIFTS, 105);
  assert.deepEqual(
    tiers.map(({ points, needed, gifts }) => [
      points,
      needed,
      gifts.map(({ slug }) => slug),
    ]),
    [
      [100, 2, ['amber_necklace']],
      [15, 7, ['fresh_apple']],
      [10, 11, ['dandelion', 'manna']],
    ],
  );
  assert.ok(giftsToClose(GIFTS, 0).every(({ needed }) => needed === 0));
  assert.deepEqual(giftsToClose([gift('broken', 0)], 50), []);
});

test('favourite gifts are those of one of the character factions', () => {
  const [dandelion, , apple, amber] = GIFTS;
  assert.ok(isFavouriteGift(dandelion, ['elemental_echo', 'wild_spirit']));
  assert.ok(isFavouriteGift(amber, ['elemental_echo']));
  assert.ok(!isFavouriteGift(dandelion, ['arcane_wisdom']));
  assert.ok(!isFavouriteGift(apple, ['elemental_echo']));
  assert.ok(!isFavouriteGift(dandelion, []));
});
