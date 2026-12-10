import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStarChartStat,
  ringSlotPosition,
} from '../../src/features/wiki/wyrmspells/utils.ts';

test('formatStarChartStat marks percentage stats', () => {
  assert.equal(
    formatStarChartStat({ stat: 'ATK', value: 4.5, percent: true }),
    'ATK +4.5%',
  );
  assert.equal(
    formatStarChartStat({ stat: 'HP', value: 120, percent: false }),
    'HP +120',
  );
});

test('ringSlotPosition starts at the top and runs clockwise', () => {
  assert.deepEqual(ringSlotPosition(1, 12), { left: 50, top: 10 });
  assert.deepEqual(ringSlotPosition(4, 12), { left: 90, top: 50 });
  assert.deepEqual(ringSlotPosition(7, 12), { left: 50, top: 90 });
  assert.deepEqual(ringSlotPosition(10, 12), { left: 10, top: 50 });
});
