import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatStatValue,
  gridSize,
  groupNodesByLayer,
  totalCost,
} from '../../src/features/wiki/talent-trees/utils.ts';

function node(slug, layer, row, column, costs = []) {
  return {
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

test('gridSize spans the furthest row and column', () => {
  assert.deepEqual(gridSize([node('a', 1, 1, 3), node('b', 1, 4, 2)]), {
    rows: 4,
    columns: 3,
  });
  assert.deepEqual(gridSize([]), { rows: 1, columns: 1 });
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
