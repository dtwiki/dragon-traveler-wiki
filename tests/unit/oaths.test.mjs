import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatOathStat,
  formatStarLevel,
  formatValueRange,
  starKey,
} from '../../src/features/wiki/oaths/utils.ts';

test('formatStarLevel names star, Purple, Red, Legendary and Divine levels', () => {
  assert.equal(formatStarLevel({ stars: 5, value: 0 }), '5 Star');
  assert.equal(formatStarLevel({ stars: 7, value: 0 }), 'Purple 1');
  assert.equal(formatStarLevel({ stars: 12, value: 0 }), 'Purple 6');
  assert.equal(formatStarLevel({ stars: 13, value: 0 }), 'Red 1');
  assert.equal(formatStarLevel({ stars: 18, value: 0 }), 'Red 6');
  assert.equal(formatStarLevel({ stars: 19, value: 0 }), 'Legendary');
  assert.equal(
    formatStarLevel({ stars: 19, awakening: 3, value: 0 }),
    'Divine 3',
  );
});

test('starKey separates awakening levels of one star level', () => {
  assert.notEqual(
    starKey({ stars: 19, value: 1 }),
    starKey({ stars: 19, awakening: 1, value: 1 }),
  );
});

test('formatOathStat scales flat stats and marks percentages', () => {
  assert.equal(
    formatOathStat({ stat: 'HP', value: 5.78, percent: false }, 1000),
    `HP +${(5780).toLocaleString()}`,
  );
  assert.equal(
    formatOathStat({ stat: 'ATK', value: 7.25, percent: true }),
    `ATK +${(7.25).toLocaleString()}%`,
  );
});

test('formatValueRange shows inclusive ranges and an open top', () => {
  assert.equal(formatValueRange(200, 500), '200 – 499');
  assert.equal(formatValueRange(10000), `${(10000).toLocaleString()}+`);
});
