import assert from 'node:assert/strict';
import test from 'node:test';
import {
  comingToGlobalExplanation,
  countComingToGlobal,
  countTwOnly,
  DEFAULT_REGION_MODE,
  filterByRegion,
  filterRelatedByRegion,
  getRegionStatus,
  hasGlobalReleaseArrived,
  isTwOnly,
  parseRegionMode,
  withArrivedGlobalReleases,
} from '../../src/utils/region.ts';

const globalEntry = { slug: 'shield', is_global: true };
const unflagged = { slug: 'sword' };
const twEntry = { slug: 'scepter', is_global: false };
const entries = [globalEntry, unflagged, twEntry];
const TODAY = '2026-12-12';

test('only an explicit is_global: false marks TW/CN-only content', () => {
  assert.equal(isTwOnly(twEntry), true);
  assert.equal(isTwOnly(globalEntry), false);
  assert.equal(isTwOnly(unflagged), false);
  assert.equal(isTwOnly({ is_global: null }), false);
  assert.equal(isTwOnly(undefined), false);
});

test('Global + TW/CN lists everything, as the same array', () => {
  assert.equal(filterByRegion(entries, 'all'), entries);
});

test('Global only hides TW/CN-only entries', () => {
  assert.deepEqual(filterByRegion(entries, 'global'), [globalEntry, unflagged]);
});

test('Global only keeps the same array when nothing is hidden', () => {
  const globalEntries = [globalEntry, unflagged];
  assert.equal(filterByRegion(globalEntries, 'global'), globalEntries);
});

test('a TW/CN-only page keeps its related entries in Global only', () => {
  assert.equal(filterRelatedByRegion(entries, 'global', twEntry), entries);
  assert.deepEqual(filterRelatedByRegion(entries, 'global', globalEntry), [
    globalEntry,
    unflagged,
  ]);
  assert.equal(filterRelatedByRegion(entries, 'all', globalEntry), entries);
});

test('TW/CN-only entries are counted', () => {
  assert.equal(countTwOnly(entries), 1);
  assert.equal(countTwOnly([]), 0);
});

test('stored region modes fall back to the default', () => {
  assert.equal(DEFAULT_REGION_MODE, 'all');
  assert.equal(parseRegionMode('global'), 'global');
  assert.equal(parseRegionMode('all'), 'all');
  assert.equal(parseRegionMode(null), 'all');
  assert.equal(parseRegionMode('tw'), 'all');
});

test('a TW/CN-only entry with an announced global date is coming to global', () => {
  assert.equal(getRegionStatus(false, '2027-01-07', TODAY), 'coming-to-global');
  assert.equal(getRegionStatus(false, '2026-12-13', TODAY), 'coming-to-global');
  assert.equal(getRegionStatus(false, null, TODAY), 'tw-only');
  assert.equal(getRegionStatus(false, undefined, TODAY), 'tw-only');
  assert.equal(getRegionStatus(false, '', TODAY), 'tw-only');
  assert.equal(getRegionStatus(false, 'soon', TODAY), 'tw-only');
});

test('global entries stay global whatever their release date', () => {
  assert.equal(getRegionStatus(true, '2027-01-07', TODAY), 'global');
  assert.equal(getRegionStatus(undefined, '2027-01-07', TODAY), 'global');
  assert.equal(getRegionStatus(null, null, TODAY), 'global');
});

test('a TW/CN-only entry is global once its release date arrives (UTC)', () => {
  assert.equal(getRegionStatus(false, '2026-12-12', TODAY), 'global');
  assert.equal(getRegionStatus(false, '2026-11-01', TODAY), 'global');
  assert.equal(hasGlobalReleaseArrived('2026-12-12', TODAY), true);
  assert.equal(hasGlobalReleaseArrived('2026-12-13', TODAY), false);
  assert.equal(hasGlobalReleaseArrived(null, TODAY), false);
  assert.equal(hasGlobalReleaseArrived('soon', TODAY), false);
});

test('arrived releases are promoted to global for every consumer', () => {
  const arrived = {
    slug: 'tohka',
    is_global: false,
    release_date: '2026-12-12',
  };
  const upcoming = {
    slug: 'zeus',
    is_global: false,
    release_date: '2027-01-07',
  };
  const undated = { slug: 'hera', is_global: false, release_date: null };
  const characters = [globalEntry, arrived, upcoming, undated];

  const promoted = withArrivedGlobalReleases(characters, TODAY);
  assert.deepEqual(promoted, [
    globalEntry,
    { ...arrived, is_global: true },
    upcoming,
    undated,
  ]);
  assert.equal(arrived.is_global, false);
  assert.deepEqual(filterByRegion(promoted, 'global'), [
    globalEntry,
    { ...arrived, is_global: true },
  ]);
  assert.equal(countTwOnly(promoted), 2);
});

test('promotion keeps the same array when no release has arrived', () => {
  const characters = [
    globalEntry,
    { is_global: false, release_date: '2027-01-07' },
  ];
  assert.equal(withArrivedGlobalReleases(characters, TODAY), characters);
});

test('the coming-to-global explanation prints the calendar day', () => {
  assert.equal(
    comingToGlobalExplanation('2027-01-07'),
    'Coming to the global server on Jan 7, 2027.',
  );
});

test('counts only TW/CN-only entries with an announced global date', () => {
  const characters = [
    { is_global: true, release_date: '2026-01-01' },
    { is_global: false, release_date: '2027-01-07' },
    { is_global: false, release_date: '2026-12-01' },
    { is_global: false, release_date: null },
    { is_global: false },
  ];
  assert.equal(
    countComingToGlobal(
      characters,
      (character) => character.release_date,
      TODAY,
    ),
    1,
  );
});
