import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDateRange,
  formatRelativeTime,
  formatShortDate,
} from '../../src/utils/timestamps.ts';

function withTimeZones(run) {
  const original = process.env.TZ;
  try {
    for (const timeZone of ['America/Los_Angeles', 'UTC', 'Asia/Tokyo']) {
      process.env.TZ = timeZone;
      run();
    }
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
}

test('formatDateRange collapses a shared year', () => {
  withTimeZones(() => {
    assert.equal(
      formatDateRange('2026-12-24', '2026-12-31'),
      'Dec 24 – Dec 31, 2026',
    );
  });
});

test('formatDateRange keeps both years across a year boundary', () => {
  assert.equal(
    formatDateRange('2026-12-24', '2027-01-07'),
    'Dec 24, 2026 – Jan 7, 2027',
  );
});

test('formatDateRange prints a single-day range once', () => {
  assert.equal(formatDateRange('2026-08-02', '2026-08-02'), 'Aug 2, 2026');
});

test('formatDateRange returns unparseable input as given', () => {
  assert.equal(formatDateRange('soon', '2026-08-02'), 'soon – 2026-08-02');
});

test('formatRelativeTime uses relative units within 30 days', () => {
  const now = Math.floor(Date.now() / 1000);
  assert.equal(formatRelativeTime(now), 'just now');
  assert.equal(formatRelativeTime(now - 5 * 60), '5m ago');
  assert.equal(formatRelativeTime(now - 3 * 3600), '3h ago');
  assert.equal(formatRelativeTime(now - 29 * 86400), '29d ago');
});

test('formatRelativeTime falls back to the short date after 30 days', () => {
  const old = Math.floor(Date.UTC(2026, 5, 23, 12) / 1000);
  assert.equal(formatRelativeTime(old), formatShortDate(old));
  assert.match(formatRelativeTime(old), /^Jun 2[234], 2026$/);
});

test('formatRelativeTime returns empty text for a missing timestamp', () => {
  assert.equal(formatRelativeTime(0), '');
});
