import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bannerStatus,
  formatBannerMonth,
  groupBannersByMonth,
  todayIso,
} from '../../src/features/wiki/banners/utils.ts';

const banner = (slug, kind, start_date, end_date = start_date) => ({
  name: slug,
  slug,
  kind,
  start_date,
  end_date,
  last_updated: 0,
});

test('bannerStatus is live from the start day until the end day', () => {
  const june = banner('a', 'limited', '2026-06-04', '2026-06-18');
  assert.equal(bannerStatus(june, '2026-06-03'), 'upcoming');
  assert.equal(bannerStatus(june, '2026-06-04'), 'live');
  assert.equal(bannerStatus(june, '2026-06-17'), 'live');
  assert.equal(bannerStatus(june, '2026-06-18'), 'ended');
});

test('todayIso gives the UTC calendar date', () => {
  assert.equal(todayIso(new Date('2026-12-06T23:30:00-05:00')), '2026-12-07');
});

test('groupBannersByMonth puts the newest month and banner first', () => {
  const months = groupBannersByMonth([
    banner('old', 'limited', '2026-05-28'),
    banner('wyrm', 'wyrmspell', '2026-06-11'),
    banner('rerun', 'featured_return', '2026-06-11'),
    banner('new', 'limited', '2026-06-25'),
  ]);
  assert.deepEqual(
    months.map(({ month, banners }) => [month, banners.map((b) => b.slug)]),
    [
      ['2026-06', ['new', 'rerun', 'wyrm']],
      ['2026-05', ['old']],
    ],
  );
});

test('formatBannerMonth names the month', () => {
  assert.equal(formatBannerMonth('2026-06'), 'June 2026');
});
