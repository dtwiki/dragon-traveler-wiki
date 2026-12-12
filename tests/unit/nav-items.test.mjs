import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getActiveGroupKeys,
  isNavGroup,
  NAV_ITEMS,
} from '../../src/constants/nav-items.ts';
import { ROUTE_PATH } from '../../src/constants/route-meta.ts';

const database = NAV_ITEMS.find((item) => item.label === 'Database');

function leafPaths(items) {
  return items.flatMap((item) => [
    ...(item.path ? [item.path] : []),
    ...(item.children ?? []).flatMap((child) =>
      isNavGroup(child) ? child.children.map(({ path }) => path) : [child.path],
    ),
  ]);
}

test('every nav destination appears once', () => {
  const paths = leafPaths(NAV_ITEMS);
  assert.equal(new Set(paths).size, paths.length);
});

test('database pages are all grouped into non-empty topic groups', () => {
  assert.ok(database?.children?.length);
  for (const child of database.children) {
    assert.ok(isNavGroup(child), `${child.label} should be a topic group`);
    assert.ok(child.children.length > 0, `${child.label} is empty`);
  }
  const labels = database.children.map(({ label }) => label);
  assert.equal(new Set(labels).size, labels.length);
});

test('the active page opens its database group and topic group', () => {
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.wyrmspells), [
    'Database',
    'Database>Wyrms',
  ]);
  assert.deepEqual(getActiveGroupKeys(`${ROUTE_PATH.characters}/some-hero`), [
    'Database',
    'Database>Characters',
  ]);
  assert.deepEqual(getActiveGroupKeys('/gear-sets/some-set'), [
    'Database',
    'Database>Gear & Items',
  ]);
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.codes), []);
});
