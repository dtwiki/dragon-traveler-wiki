import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TALENT_NODE_SIZE,
  connectorPath,
  dependentNodes,
  formatStatValue,
  groupNodesByLayer,
  isPathEdge,
  keepShortLastWord,
  layerEdges,
  layoutLayer,
  prerequisiteSlugs,
  totalCost,
} from '../../src/features/wiki/talent-trees/utils.ts';

function node(slug, layer, row, column, costs = [], requires) {
  return {
    ...(requires && {
      requires: requires.map((required) => ({ node: required, level: 1 })),
    }),
    name: slug,
    slug,
    kind: 'stat',
    layer,
    row,
    column,
    max_level: costs.length || 1,
    stats: [{ stat: 'HP', values: [1] }],
    costs,
  };
}

const gold = (quantity) => ({ resource_slug: 'gold', quantity });
const notes = (quantity) => ({
  resource_slug: 'novice_guardian_mastery_notes',
  quantity,
});

test('groupNodesByLayer orders layers', () => {
  const tree = {
    name: 'Guardian',
    slug: 'guardian',
    nodes: [node('b', 2, 1, 1), node('a', 1, 1, 3), node('c', 1, 3, 5)],
    last_updated: 0,
  };
  assert.deepEqual(
    groupNodesByLayer(tree).map(({ layer, nodes }) => [
      layer,
      nodes.map((entry) => entry.slug),
    ]),
    [
      [1, ['a', 'c']],
      [2, ['b']],
    ],
  );
});

test('formatStatValue marks percentages', () => {
  assert.equal(formatStatValue({ stat: 'HP', values: [] }, 13090), '+13,090');
  assert.equal(
    formatStatValue({ stat: 'ATK', percent: true, values: [] }, 2),
    '+2%',
  );
});

test('totalCost sums every level of every node', () => {
  const nodes = [
    node('a', 1, 1, 1, [
      { level: 1, resources: [gold(20000), notes(1)] },
      { level: 2, resources: [gold(22000), notes(2)] },
    ]),
    node('b', 1, 1, 2, [{ level: 1, resources: [gold(24000)] }]),
    node('c', 1, 1, 3),
  ];
  assert.deepEqual(totalCost(nodes), [gold(66000), notes(3)]);
});

const { WIDTH, HEIGHT, ICON, COLUMN_GAP, ROW_GAP } = TALENT_NODE_SIZE;
const halfColumn = (WIDTH + COLUMN_GAP) / 2;
const halfRow = (HEIGHT + ROW_GAP) / 2;

test('layoutLayer uses half steps for the staggered game grid', () => {
  const layout = layoutLayer([
    node('root', 1, 3, 1),
    node('top', 1, 1, 3),
    node('low', 1, 4, 3),
    node('far', 1, 5, 9),
  ]);
  assert.deepEqual(layout.boxes.get('root'), {
    x: 0,
    y: 2 * halfRow,
    cx: WIDTH / 2,
    cy: 2 * halfRow + ICON / 2,
  });
  assert.equal(layout.boxes.get('low').x, 2 * halfColumn);
  assert.equal(layout.boxes.get('low').y, 3 * halfRow);
  assert.equal(layout.width, 8 * halfColumn + WIDTH);
  assert.equal(layout.height, 4 * halfRow + HEIGHT);
});

test('layoutLayer widens steps when neighbours would overlap', () => {
  const columns = layoutLayer([node('a', 1, 1, 1), node('b', 1, 1, 2)]);
  assert.equal(columns.boxes.get('b').x, WIDTH + COLUMN_GAP);

  const rows = layoutLayer([node('a', 1, 1, 1), node('b', 1, 2, 1)]);
  assert.equal(rows.boxes.get('b').y, HEIGHT + ROW_GAP);
  assert.equal(rows.boxes.get('b').x, 0);
});

test('layoutLayer starts at the first used row and column', () => {
  const layout = layoutLayer([node('a', 1, 2, 3), node('b', 1, 4, 5)]);
  assert.equal(layout.boxes.get('a').x, 0);
  assert.equal(layout.boxes.get('a').y, 0);
});

test('connectorPath is straight within a row or column', () => {
  assert.equal(
    connectorPath({ cx: 10, cy: 20 }, { cx: 200, cy: 20 }),
    'M 10 20 H 200',
  );
  assert.equal(
    connectorPath({ cx: 10, cy: 20 }, { cx: 10, cy: 90 }),
    'M 10 20 V 90',
  );
});

test('connectorPath turns in the gap before the target', () => {
  const from = { cx: 48, cy: 28 };
  const to = { cx: 48 + 4 * halfColumn, cy: 28 + 2 * halfRow };
  const turnX = to.cx - halfColumn;
  assert.equal(
    connectorPath(from, to),
    `M 48 28 H ${turnX - 8} Q ${turnX} 28 ${turnX} 36 V ${to.cy - 8} Q ${turnX} ${to.cy} ${turnX + 8} ${to.cy} H ${to.cx}`,
  );
  const up = connectorPath({ cx: 0, cy: 100 }, { cx: 2 * halfColumn, cy: 96 });
  assert.match(up, /Q 64 100 64 98 V 98 Q 64 96 66 96/);
});

test('layerEdges links prerequisites drawn in the layer only', () => {
  const nodes = [
    node('a', 1, 3, 1),
    node('b', 1, 1, 3, [], ['a']),
    node('c', 1, 3, 5, [], ['a', 'b', 'elsewhere']),
  ];
  const edges = layerEdges(nodes, layoutLayer(nodes));
  assert.deepEqual(
    edges.map((edge) => [edge.from, edge.to]),
    [
      ['a', 'b'],
      ['a', 'c'],
      ['b', 'c'],
    ],
  );
  assert.ok(edges.every((edge) => edge.path.startsWith('M ')));
});

test('prerequisiteSlugs follows multi-prerequisite chains', () => {
  const nodes = [
    node('root', 1, 3, 1),
    node('left', 1, 1, 3, [], ['root']),
    node('right', 1, 5, 3, [], ['root']),
    node('join', 1, 3, 5, [], ['left', 'right']),
    node('other', 1, 1, 5, [], ['left']),
    node('loop', 1, 5, 5, [], ['loop']),
  ];
  assert.deepEqual([...prerequisiteSlugs(nodes, 'join')].sort(), [
    'left',
    'right',
    'root',
  ]);
  assert.deepEqual([...prerequisiteSlugs(nodes, 'root')], []);
  assert.deepEqual([...prerequisiteSlugs(nodes, 'loop')], []);

  const path = prerequisiteSlugs(nodes, 'join');
  const edges = layerEdges(nodes, layoutLayer(nodes));
  assert.deepEqual(
    edges
      .filter((edge) => isPathEdge(edge, 'join', path))
      .map((edge) => `${edge.from}>${edge.to}`),
    ['root>left', 'root>right', 'left>join', 'right>join'],
  );
  assert.deepEqual(
    dependentNodes(nodes, 'left').map((entry) => entry.slug),
    ['join', 'other'],
  );
});

test('keepShortLastWord keeps a trailing numeral with the previous word', () => {
  assert.equal(
    keepShortLastWord('Novice Strength I'),
    'Novice Strength\u00a0I',
  );
  assert.equal(
    keepShortLastWord('Advanced Fortitude II'),
    'Advanced Fortitude\u00a0II',
  );
  assert.equal(keepShortLastWord('Shield Guard'), 'Shield Guard');
  assert.equal(keepShortLastWord('Medic'), 'Medic');
});
