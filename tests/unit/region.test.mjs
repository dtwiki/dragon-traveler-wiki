import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countTwOnly,
  DEFAULT_REGION_MODE,
  filterByRegion,
  filterRelatedByRegion,
  isTwOnly,
  parseRegionMode,
} from '../../src/utils/region.ts';

const globalEntry = { slug: 'shield', is_global: true };
const unflagged = { slug: 'sword' };
const twEntry = { slug: 'scepter', is_global: false };
const entries = [globalEntry, unflagged, twEntry];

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
