import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStat,
  formatStats,
  skillStepsByLevel,
} from '../../src/features/wiki/wyrm-progression/utils.ts';

test('formatStat shows flat and percent stats', () => {
  assert.equal(
    formatStat({ stat: 'HP', value: 94925, percent: false }),
    `HP +${(94925).toLocaleString()}`,
  );
  assert.equal(
    formatStat({ stat: 'ATK', value: 0.25, percent: true }),
    `ATK +${(0.25).toLocaleString()}%`,
  );
});

test('formatStats joins stats and marks an empty bonus', () => {
  assert.equal(
    formatStats([
      { stat: 'PDEF', value: 15, percent: false },
      { stat: 'MDEF', value: 15, percent: false },
    ]),
    'PDEF +15, MDEF +15',
  );
  assert.equal(formatStats([]), '—');
});

test('skillStepsByLevel maps faction levels to skill levels', () => {
  const steps = skillStepsByLevel([
    { name: 'Heart', description: '', levels: [4, 13] },
    { name: 'Edict', description: '', levels: [7, 13] },
  ]);
  assert.deepEqual(steps.get(4), [{ name: 'Heart', skillLevel: 1 }]);
  assert.deepEqual(steps.get(13), [
    { name: 'Heart', skillLevel: 2 },
    { name: 'Edict', skillLevel: 2 },
  ]);
  assert.equal(steps.get(5), undefined);
});
