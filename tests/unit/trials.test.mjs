import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areaFloorRanges,
  describeBossFloors,
  formatOpenDays,
  formatTeamPowers,
  lineupFloor,
  seasonStatus,
} from '../../src/features/wiki/trials/utils.ts';

test('formatOpenDays abbreviates weekdays and treats none as every day', () => {
  assert.equal(
    formatOpenDays(['monday', 'thursday', 'sunday']),
    'Mon, Thu, Sun',
  );
  assert.equal(formatOpenDays([]), 'Every day');
  assert.equal(formatOpenDays(undefined), 'Every day');
});

test('seasonStatus places a season around today', () => {
  const season = {
    name: 'Nibelungen Ring',
    slug: 'season_7',
    season: 7,
    start_date: '2026-12-17',
    end_date: '2027-02-11',
  };
  assert.equal(seasonStatus(season, '2026-12-07'), 'upcoming');
  assert.equal(seasonStatus(season, '2026-12-17'), 'current');
  assert.equal(seasonStatus(season, '2027-02-11'), 'past');
});

const forest = {
  name: 'Forest',
  floors: [
    {
      floor: 5,
      effect: '[Fury] Starts with full Rage.',
      teams: [{ power: 12 }],
    },
    {
      floor: 10,
      teams: [
        {
          power: 30,
          enemies: [{ position: 1, character_slug: 'athena_ssr', power: 30 }],
        },
      ],
    },
  ],
};
const cave = {
  name: 'Cave',
  floors: [{ floor: 15, teams: [{ power: 5 }, { power: 1234 }] }],
};

test('lineupFloor finds the floor with published enemies', () => {
  assert.equal(lineupFloor(forest)?.floor, 10);
  assert.equal(lineupFloor(cave), undefined);
});

test('formatTeamPowers lists each team', () => {
  assert.equal(formatTeamPowers(forest.floors[0]), '12');
  assert.equal(
    formatTeamPowers(cave.floors[0]),
    `5 / ${(1234).toLocaleString()}`,
  );
});

test('areaFloorRanges starts each area after the previous one', () => {
  assert.deepEqual(areaFloorRanges([forest, cave]), [
    { first: 1, last: 10 },
    { first: 11, last: 15 },
  ]);
});

test('describeBossFloors names a regular interval or counts the floors', () => {
  assert.equal(
    describeBossFloors({ floor_count: 15, areas: [forest, cave] }),
    'Every 5th floor is a boss floor',
  );
  const ruins = {
    name: 'Ruins',
    floors: [2, 5, 10].map((floor) => ({ floor, teams: [] })),
  };
  assert.equal(
    describeBossFloors({ floor_count: 10, areas: [ruins] }),
    '3 of its floors are boss floors',
  );
  assert.equal(
    describeBossFloors({ floor_count: 20, areas: [forest, cave] }),
    '3 of its floors are boss floors',
  );
  assert.equal(
    describeBossFloors({
      floor_count: 2,
      areas: [{ name: 'A', floors: [{ floor: 2, teams: [] }] }],
    }),
    'Every 2nd floor is a boss floor',
  );
});
