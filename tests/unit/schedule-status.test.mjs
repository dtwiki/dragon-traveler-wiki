import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SCHEDULE_STATUSES,
  SCHEDULE_STATUS_COLOR,
  SCHEDULE_STATUS_LABEL,
} from '../../src/utils/schedule-status.ts';

test('each schedule status has its own label and colour', () => {
  assert.deepEqual(SCHEDULE_STATUSES, ['upcoming', 'live', 'ended']);
  const labels = SCHEDULE_STATUSES.map((s) => SCHEDULE_STATUS_LABEL[s]);
  const colors = SCHEDULE_STATUSES.map((s) => SCHEDULE_STATUS_COLOR[s]);
  assert.deepEqual(labels, ['Upcoming', 'Live', 'Ended']);
  assert.equal(new Set(colors).size, SCHEDULE_STATUSES.length);
});
