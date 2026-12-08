import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatOpenDays,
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
