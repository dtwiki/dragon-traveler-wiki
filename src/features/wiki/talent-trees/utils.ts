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

/** Pixel sizes of a node on the tree canvas. */
export const TALENT_NODE_SIZE = {
  WIDTH: 96,
  HEIGHT: 100,
  ICON: 56,
  COLUMN_GAP: 32,
  ROW_GAP: 12,
} as const;

export interface NodeBox {
  /** Top-left corner of the node. */
  x: number;
  y: number;
  /** Centre of the node's icon, where connectors attach. */
  cx: number;
  cy: number;
}

export interface LayerLayout {
  width: number;
  height: number;
  boxes: Map<string, NodeBox>;
}

/**
 * Places a layer's nodes on a canvas from their grid positions. The game
 * spaces nodes on every other column and staggers rows, so one grid step is
 * half a node's pitch unless two nodes would then overlap.
 */
export function layoutLayer(
  nodes: TalentNode[],
  size: typeof TALENT_NODE_SIZE = TALENT_NODE_SIZE,
): LayerLayout {
  const columnPitch = size.WIDTH + size.COLUMN_GAP;
  const rowPitch = size.HEIGHT + size.ROW_GAP;
  let fullRows = false;
  for (const a of nodes) {
    for (const b of nodes) {
      if (a.column === b.column && Math.abs(a.row - b.row) === 1) {
        fullRows = true;
      }
    }
  }
  let fullColumns = false;
  for (const a of nodes) {
    for (const b of nodes) {
      const rowDistance = Math.abs(a.row - b.row);
      if (
        Math.abs(a.column - b.column) === 1 &&
        (rowDistance === 0 || (rowDistance === 1 && !fullRows))
      ) {
        fullColumns = true;
      }
    }
  }
  const columnUnit = fullColumns ? columnPitch : columnPitch / 2;
  const rowUnit = fullRows ? rowPitch : rowPitch / 2;
  const firstColumn = Math.min(...nodes.map((node) => node.column));
  const firstRow = Math.min(...nodes.map((node) => node.row));

  const boxes = new Map<string, NodeBox>();
  let width = 0;
  let height = 0;
  for (const node of nodes) {
    const x = (node.column - firstColumn) * columnUnit;
    const y = (node.row - firstRow) * rowUnit;
    boxes.set(node.slug, {
      x,
      y,
      cx: x + size.WIDTH / 2,
      cy: y + size.ICON / 2,
    });
    width = Math.max(width, x + size.WIDTH);
    height = Math.max(height, y + size.HEIGHT);
  }
  return { width, height, boxes };
}

/**
 * An SVG path from one icon centre to another: straight when they share a
 * row or column, otherwise an elbow that turns in the gap just before the
 * target so it doesn't run through nodes in the target's column.
 */
export function connectorPath(
  from: { cx: number; cy: number },
  to: { cx: number; cy: number },
  size: typeof TALENT_NODE_SIZE = TALENT_NODE_SIZE,
  cornerRadius = 8,
): string {
  const { cx: ax, cy: ay } = from;
  const { cx: bx, cy: by } = to;
  if (ay === by) return `M ${ax} ${ay} H ${bx}`;
  if (ax === bx) return `M ${ax} ${ay} V ${by}`;
  const sx = Math.sign(bx - ax);
  const sy = Math.sign(by - ay);
  const halfPitch = (size.WIDTH + size.COLUMN_GAP) / 2;
  const turnX =
    Math.abs(bx - ax) > halfPitch ? bx - sx * halfPitch : (ax + bx) / 2;
  const r = Math.min(
    cornerRadius,
    Math.abs(by - ay) / 2,
    Math.abs(turnX - ax),
    Math.abs(bx - turnX),
  );
  return [
    `M ${ax} ${ay}`,
    `H ${turnX - sx * r}`,
    `Q ${turnX} ${ay} ${turnX} ${ay + sy * r}`,
    `V ${by - sy * r}`,
    `Q ${turnX} ${by} ${turnX + sx * r} ${by}`,
    `H ${bx}`,
  ].join(' ');
}

export interface TalentEdge {
  /** The prerequisite node. */
  from: string;
  /** The node that requires it. */
  to: string;
  path: string;
}

/**
 * Connectors between the laid-out nodes; prerequisites outside the layout
 * (another layer, or a node missing from the data) get none.
 */
export function layerEdges(
  nodes: TalentNode[],
  layout: LayerLayout,
): TalentEdge[] {
  const edges: TalentEdge[] = [];
  for (const node of nodes) {
    const to = layout.boxes.get(node.slug);
    for (const requirement of node.requires ?? []) {
      const from = layout.boxes.get(requirement.node);
      if (!from || !to) continue;
      edges.push({
        from: requirement.node,
        to: node.slug,
        path: connectorPath(from, to),
      });
    }
  }
  return edges;
}

/** Every node the given node needs first, directly or through others. */
export function prerequisiteSlugs(
  nodes: TalentNode[],
  slug: string,
): Set<string> {
  const bySlug = new Map(nodes.map((node) => [node.slug, node]));
  const found = new Set<string>();
  const pending = [slug];
  while (pending.length > 0) {
    const current = bySlug.get(pending.pop() as string);
    for (const requirement of current?.requires ?? []) {
      if (requirement.node === slug || found.has(requirement.node)) continue;
      found.add(requirement.node);
      pending.push(requirement.node);
    }
  }
  return found;
}

/** Whether a connector lies on the selected node's prerequisite path. */
export function isPathEdge(
  edge: TalentEdge,
  selected: string,
  prerequisites: Set<string>,
): boolean {
  return (
    prerequisites.has(edge.from) &&
    (edge.to === selected || prerequisites.has(edge.to))
  );
}

/** Nodes that list the given node as a prerequisite. */
export function dependentNodes(
  nodes: TalentNode[],
  slug: string,
): TalentNode[] {
  return nodes.filter((node) =>
    node.requires?.some((requirement) => requirement.node === slug),
  );
}

/**
 * Joins a short last word (a tier numeral such as "II") to the word before it
 * with a no-break space, so a wrapped node name doesn't end on a lone "I".
 */
export function keepShortLastWord(name: string, maxLength = 3): string {
  return name.replace(new RegExp(` (\\S{1,${maxLength}})$`, 'u'), '\u00a0$1');
}
