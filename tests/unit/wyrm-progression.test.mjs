import assert from 'node:assert/strict';
import test from 'node:test';
import { skillStepsByLevel } from '../../src/features/wiki/wyrm-progression/utils.ts';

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
