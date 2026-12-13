import assert from 'node:assert/strict';
import test from 'node:test';
import { formatWait } from '../../src/features/wiki/awakening/utils.ts';

test('formatWait shows whole days', () => {
  assert.equal(formatWait(7200), '5 days');
  assert.equal(formatWait(10080), '7 days');
  assert.equal(formatWait(1440), '1 day');
});

test('formatWait adds leftover hours and minutes', () => {
  assert.equal(formatWait(1440 + 120 + 1), '1 day 2 hours 1 minute');
  assert.equal(formatWait(90), '1 hour 30 minutes');
  assert.equal(formatWait(0), '0 minutes');
});
