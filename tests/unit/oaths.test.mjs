import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStarLevel,
  formatValueRange,
  starKey,
} from '../../src/features/wiki/oaths/utils.ts';

test('formatStarLevel names star, Purple, Red, Rainbow Star and Divinity levels', () => {
  assert.equal(formatStarLevel({ stars: 5, value: 0 }), '5 Star');
  assert.equal(formatStarLevel({ stars: 7, value: 0 }), 'Purple 1');
  assert.equal(formatStarLevel({ stars: 12, value: 0 }), 'Purple 6');
  assert.equal(formatStarLevel({ stars: 13, value: 0 }), 'Red 1');
  assert.equal(formatStarLevel({ stars: 18, value: 0 }), 'Red 6');
  assert.equal(formatStarLevel({ stars: 19, value: 0 }), 'Rainbow Star');
  assert.equal(
    formatStarLevel({ stars: 19, awakening: 3, value: 0 }),
    'Divinity 3',
  );
});

test('starKey separates awakening levels of one star level', () => {
  assert.notEqual(
    starKey({ stars: 19, value: 1 }),
    starKey({ stars: 19, awakening: 1, value: 1 }),
  );
});

test('formatValueRange shows inclusive ranges and an open top', () => {
  assert.equal(formatValueRange(200, 500), '200 – 499');
  assert.equal(formatValueRange(10000), `${(10000).toLocaleString()}+`);
});
