import type {
  TalentNode,
  TalentResource,
  TalentStat,
  TalentTree,
} from './types.ts';

/** Nodes grouped by layer, layers in order. */
export function groupNodesByLayer(
  tree: TalentTree,
): { layer: number; nodes: TalentNode[] }[] {
  const layers = new Map<number, TalentNode[]>();
  for (const node of tree.nodes) {
    layers.set(node.layer, [...(layers.get(node.layer) ?? []), node]);
  }
  return [...layers.entries()]
    .sort(([a], [b]) => a - b)
    .map(([layer, nodes]) => ({ layer, nodes }));
}

/** Rows and columns a set of nodes spans on its grid. */
export function gridSize(nodes: TalentNode[]): {
  rows: number;
  columns: number;
} {
  return {
    rows: Math.max(1, ...nodes.map((node) => node.row)),
    columns: Math.max(1, ...nodes.map((node) => node.column)),
  };
}

export function formatStatValue(stat: TalentStat, value: number): string {
  return `+${value.toLocaleString('en-US')}${stat.percent ? '%' : ''}`;
}

/** Everything every level of the given nodes costs, in first-seen order. */
export function totalCost(nodes: TalentNode[]): TalentResource[] {
  const totals = new Map<string, number>();
  for (const node of nodes) {
    for (const cost of node.costs ?? []) {
      for (const resource of cost.resources) {
        totals.set(
          resource.resource_slug,
          (totals.get(resource.resource_slug) ?? 0) + resource.quantity,
        );
      }
    }
  }
  return [...totals.entries()].map(([resource_slug, quantity]) => ({
    resource_slug,
    quantity,
  }));
}
