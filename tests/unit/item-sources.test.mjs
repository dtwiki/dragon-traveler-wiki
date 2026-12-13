import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveItemSources } from '../../src/features/wiki/item-sources/utils.ts';

const patrol = { name: 'Patrol', slug: 'patrol', last_updated: 1 };
const store = {
  name: 'Mystery Store',
  slug: 'mystery_store',
  description: 'Randomly refreshed in the Store',
  last_updated: 1,
};
const catalog = new Map([
  [patrol.slug, patrol],
  [store.slug, store],
]);

test('resolveItemSources keeps the item order', () => {
  assert.deepEqual(resolveItemSources(['mystery_store', 'patrol'], catalog), [
    store,
    patrol,
  ]);
});

test('resolveItemSources skips slugs missing from the catalog', () => {
  assert.deepEqual(resolveItemSources(['patrol', 'retired'], catalog), [
    patrol,
  ]);
});

test('resolveItemSources treats missing sources as none', () => {
  assert.deepEqual(resolveItemSources(undefined, catalog), []);
});
