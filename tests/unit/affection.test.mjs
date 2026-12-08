import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBonusStat,
  groupRewardsByLevel,
} from '../../src/features/wiki/affection/utils.ts';

test('formatBonusStat shows flat and percent stats', () => {
  assert.equal(
    formatBonusStat({ stat: 'HP', value: 57750, percent: false }),
    'HP +57,750',
  );
  assert.equal(
    formatBonusStat({ stat: 'Crit', value: 2.5, percent: true }),
    'Crit +2.5%',
  );
});

test('groupRewardsByLevel groups rewards in ascending level order', () => {
  const avatar = { level: 3, kind: 'avatar', avatar_slug: 'athena_chibi' };
  const item = {
    level: 8,
    kind: 'item',
    resource_slug: 'whispers',
    quantity: 5,
  };
  const date = { level: 8, kind: 'date', date_slug: 'lovers_promise' };
  assert.deepEqual(groupRewardsByLevel([item, avatar, date]), [
    [3, [avatar]],
    [8, [item, date]],
  ]);
  assert.deepEqual(groupRewardsByLevel([]), []);
});
