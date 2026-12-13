import assert from 'node:assert/strict';
import test from 'node:test';
import {
  datedRuns,
  isFactionSlug,
  matchesBossSearch,
} from '../../src/features/wiki/bosses/utils.ts';

const boss = {
  name: 'Tennis Club Captain',
  slug: 'tennis_club_captain',
  mode: 'boss_challenge',
  skills: [{ name: 'Ace Serve', description: 'd', cooldown: 0 }],
  events: [
    {
      name: 'Trial of Legends',
      start_date: '2026-04-09',
      end_date: '2026-04-23',
    },
    { name: 'Trial of Legends Rerun' },
  ],
  last_updated: 0,
};

test('matchesBossSearch matches the boss, its skills and its events', () => {
  assert.equal(matchesBossSearch(boss, ''), true);
  assert.equal(matchesBossSearch(boss, ' tennis '), true);
  assert.equal(matchesBossSearch(boss, 'ace serve'), true);
  assert.equal(matchesBossSearch(boss, 'legends'), true);
  assert.equal(matchesBossSearch(boss, 'titanborn'), false);
});

test('matchesBossSearch handles a boss without events', () => {
  const { events: _events, ...weekly } = boss;
  assert.equal(matchesBossSearch(weekly, 'legends'), false);
});

test('datedRuns skips recurring runs', () => {
  assert.deepEqual(datedRuns(boss), [
    { start: '2026-04-09', end: '2026-04-23' },
  ]);
  assert.deepEqual(datedRuns({ ...boss, events: undefined }), []);
});

test('isFactionSlug accepts only known factions', () => {
  assert.equal(isFactionSlug('elemental_echo'), true);
  assert.equal(isFactionSlug('coming_soon'), false);
  assert.equal(isFactionSlug(undefined), false);
});
