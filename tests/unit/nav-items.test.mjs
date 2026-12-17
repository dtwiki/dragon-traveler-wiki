import assert from 'node:assert/strict';
import test from 'node:test';
import {
  balanceNavColumns,
  getActiveGroupKeys,
  groupNavLeafRuns,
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
    assert.ok(
      child.children.length >= 2,
      `${child.label} should hold more than one page`,
    );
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

test('pages sit in the group players expect', () => {
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.oaths), [
    'Database',
    'Database>Characters',
  ]);
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.banners), [
    'Database',
    'Database>Reference',
  ]);
});

test('toolbox holds calculators, the FAQ and DTdle; site pages live in the footer', () => {
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.faq), ['Toolbox']);
  for (const calculator of [
    ROUTE_PATH.starUpgradeCalculator,
    ROUTE_PATH.affectionCalculator,
  ]) {
    assert.deepEqual(getActiveGroupKeys(calculator), [
      'Toolbox',
      'Toolbox>Calculators',
    ]);
  }
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.dtdle), ['Toolbox']);
  assert.deepEqual(getActiveGroupKeys(ROUTE_PATH.battleSimulator), ['Toolbox']);
  const paths = leafPaths(NAV_ITEMS);
  assert.ok(!paths.includes(ROUTE_PATH.changelog));
  assert.ok(!paths.includes(ROUTE_PATH.usefulLinks));
});

const leaf = (label) => ({ label, path: `/${label}` });
const group = (label, size) => ({
  label,
  children: Array.from({ length: size }, (_, i) => leaf(`${label}${i}`)),
});
const columnLabels = (columns) =>
  columns.map((column) => column.map(({ label }) => label));

test('dropdown columns keep order and balance their heights', () => {
  const groups = [
    group('a', 6),
    group('b', 3),
    group('c', 6),
    group('d', 4),
    group('e', 2),
    group('f', 3),
  ];
  assert.deepEqual(columnLabels(balanceNavColumns(groups, 3, 10)), [
    ['a', 'b'],
    ['c', 'd'],
    ['e', 'f'],
  ]);
});

test('dropdown columns are only added when the rows need them', () => {
  const groups = [group('a', 3), group('b', 2), group('c', 4)];
  assert.deepEqual(columnLabels(balanceNavColumns(groups, 3, 10)), [
    ['a', 'b'],
    ['c'],
  ]);
  assert.deepEqual(columnLabels(balanceNavColumns(groups, 3, 20)), [
    ['a', 'b', 'c'],
  ]);
  assert.deepEqual(columnLabels(balanceNavColumns([], 3, 10)), []);
});

test('every database and toolbox page appears in exactly one column', () => {
  for (const item of NAV_ITEMS.filter(({ children }) => children)) {
    const columns = balanceNavColumns(item.children, 3, 10);
    assert.ok(columns.length <= 3);
    assert.deepEqual(columns.flat(), item.children);
  }
});

test('loose leaves in a dropdown column form one block after their group', () => {
  const toolbox = NAV_ITEMS.find((item) => item.label === 'Toolbox');
  const blocks = groupNavLeafRuns(toolbox.children);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].label, 'Calculators');
  assert.deepEqual(
    blocks[1].map(({ path }) => path),
    [ROUTE_PATH.battleSimulator, ROUTE_PATH.faq, ROUTE_PATH.dtdle],
  );
});

test('groupNavLeafRuns keeps order and splits leaf runs at groups', () => {
  const leaf = (path) => ({ label: path, path });
  const group = (label) => ({ label, children: [leaf(`/${label}`)] });
  const blocks = groupNavLeafRuns([
    leaf('/a'),
    group('g1'),
    leaf('/b'),
    leaf('/c'),
    group('g2'),
  ]);
  assert.deepEqual(blocks, [
    [leaf('/a')],
    group('g1'),
    [leaf('/b'), leaf('/c')],
    group('g2'),
  ]);
  assert.deepEqual(groupNavLeafRuns([]), []);
});
