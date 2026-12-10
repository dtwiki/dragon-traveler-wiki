import assert from 'node:assert/strict';
import test from 'node:test';
import {
  battlePower,
  formatBonusStat,
  formatEnemyLevel,
  formatRepeatShards,
  groupRewardsByLevel,
  heartTrialsForCharacter,
} from '../../src/features/wiki/affection/utils.ts';

test('formatBonusStat shows flat and percent stats', () => {
  assert.equal(
    formatBonusStat({ stat: 'HP', value: 57750, percent: false }),
    `HP +${(57750).toLocaleString()}`,
  );
  assert.equal(
    formatBonusStat({ stat: 'Crit', value: 2.5, percent: true }),
    `Crit +${(2.5).toLocaleString()}%`,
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

test('formatRepeatShards hides certain drops and shows boosted chances', () => {
  assert.equal(
    formatRepeatShards({ quantity: 10, chance: 100, boosted_chance: 100 }),
    '10 shards',
  );
  assert.equal(
    formatRepeatShards({ quantity: 1, chance: 45, boosted_chance: 55 }),
    '1 shard (45%, 55% at high affection)',
  );
  assert.equal(
    formatRepeatShards({ quantity: 2, chance: 50, boosted_chance: 50 }),
    '2 shards (50%)',
  );
});

test('heartTrialsForCharacter keeps difficulties the character fights at its quality', () => {
  const r = { quality: 'R', sweepable: true, first_clear_shards: 20 };
  const ex = { quality: 'SSR EX', sweepable: false };
  const trials = [
    {
      slug: 'heart_trial_1',
      qualities: [r, ex],
      characters: ['dwarf_warrior_r'],
    },
    { slug: 'heart_trial_2', qualities: [ex], characters: ['dwarf_warrior_r'] },
    { slug: 'heart_trial_3', qualities: [r], characters: ['athena_ssr_ex'] },
  ];
  assert.deepEqual(heartTrialsForCharacter(trials, 'dwarf_warrior_r', 'R'), [
    { trial: trials[0], tier: r },
  ]);
  assert.deepEqual(
    heartTrialsForCharacter(trials, 'kotori_itsuka_ssr_plus', 'SSR+'),
    [],
  );
});

test('formatEnemyLevel adds the post level past level 100', () => {
  assert.equal(
    formatEnemyLevel({ position: 1, character_slug: 'a', level: 53, power: 1 }),
    '53',
  );
  assert.equal(
    formatEnemyLevel({
      position: 1,
      character_slug: 'a',
      level: 100,
      post_level: 30,
      power: 1,
    }),
    '100+30',
  );
  assert.equal(
    formatEnemyLevel({ position: 1, character_slug: 'a', power: 1 }),
    '—',
  );
});

test('battlePower sums enemies and the wyrm', () => {
  const enemies = [
    { position: 2, character_slug: 'a', level: 60, power: 10276 },
    { position: 7, character_slug: 'b', level: 53, power: 6899 },
  ];
  assert.equal(battlePower({ difficulty: 1, enemies }), 17175);
  assert.equal(
    battlePower({
      difficulty: 1,
      enemies,
      wyrm: { name: 'Ringsworn', level: 55, power: 5708 },
    }),
    22883,
  );
});
