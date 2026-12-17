import type { ComponentType } from 'react';
import { matchPath } from 'react-router';
import {
  getNavigationPatterns,
  getRouteById,
  ROUTE_CATALOG,
  type RouteId,
} from './route-meta.ts';
import {
  IoAlbumsOutline,
  IoCalculatorOutline,
  IoCalendar,
  IoConstructOutline,
  IoCubeOutline,
  IoExtensionPuzzleOutline,
  IoFlameOutline,
  IoFlaskOutline,
  IoGameControllerOutline,
  IoGift,
  IoHelpCircleOutline,
  IoHome,
  IoLibraryOutline,
  IoPeopleOutline,
  IoServer,
  IoShield,
  IoTrophy,
} from 'react-icons/io5';

export type NavLeaf = {
  label: string;
  path: string;
  /** Shown when the leaf sits beside groups, so it lines up with their icons. */
  icon?: ComponentType;
};
export type NavGroup = {
  label: string;
  icon?: ComponentType;
  children: NavLeaf[];
};
export type NavItem = {
  label: string;
  path?: string;
  icon?: ComponentType;
  children?: (NavLeaf | NavGroup)[];
};

export function isNavGroup(child: NavLeaf | NavGroup): child is NavGroup {
  return 'children' in child;
}

function routeLeaf(routeId: RouteId, label?: string): NavLeaf {
  const route = getRouteById(routeId);
  return { label: label ?? route.meta.title, path: route.pattern };
}

export const NAV_ITEMS: NavItem[] = [
  { ...routeLeaf('home'), icon: IoHome },
  {
    label: 'Database',
    icon: IoServer,
    // Groups and their pages are ordered by how often players look them up,
    // not alphabetically, so the most common destinations sit at the top.
    children: [
      {
        label: 'Characters',
        icon: IoPeopleOutline,
        children: [
          routeLeaf('characters'),
          routeLeaf('talentTrees'),
          routeLeaf('subclasses'),
          routeLeaf('noblePhantasms'),
          routeLeaf('affection'),
          routeLeaf('oaths'),
        ],
      },
      {
        label: 'Wyrms',
        icon: IoFlameOutline,
        children: [
          routeLeaf('wyrms'),
          routeLeaf('wyrmspells'),
          routeLeaf('wyrmProgression'),
        ],
      },
      {
        label: 'Gear & Items',
        icon: IoCubeOutline,
        children: [
          routeLeaf('gear'),
          routeLeaf('artifacts'),
          routeLeaf('resources'),
          routeLeaf('relics'),
          routeLeaf('runestones'),
          routeLeaf('howlkins'),
        ],
      },
      {
        label: 'Game Modes',
        icon: IoGameControllerOutline,
        children: [
          routeLeaf('bosses'),
          routeLeaf('trials'),
          routeLeaf('temporalRift'),
          routeLeaf('mainStory'),
        ],
      },
      {
        label: 'Reference',
        icon: IoLibraryOutline,
        children: [routeLeaf('statusEffects'), routeLeaf('banners')],
      },
      {
        label: 'Collection',
        icon: IoAlbumsOutline,
        children: [
          routeLeaf('cosmetics'),
          routeLeaf('lore'),
          routeLeaf('music'),
        ],
      },
    ],
  },
  {
    label: 'Toolbox',
    icon: IoConstructOutline,
    children: [
      {
        label: 'Calculators',
        icon: IoCalculatorOutline,
        children: [
          routeLeaf('starUpgradeCalculator'),
          routeLeaf('mythicalSummonCalculator'),
          routeLeaf('diamondCalculator'),
          routeLeaf('affectionCalculator'),
        ],
      },
      { ...routeLeaf('battleSimulator'), icon: IoFlaskOutline },
      { ...routeLeaf('faq'), icon: IoHelpCircleOutline },
      { ...routeLeaf('dtdle'), icon: IoExtensionPuzzleOutline },
    ],
  },
  { ...routeLeaf('tierList'), icon: IoTrophy },
  { ...routeLeaf('teams'), icon: IoShield },
  { ...routeLeaf('events'), icon: IoCalendar },
  { ...routeLeaf('codes'), icon: IoGift },
];

/** Rows a child takes in a dropdown: one per link, plus a heading for groups. */
function navRowCount(child: NavLeaf | NavGroup) {
  return isNavGroup(child) ? child.children.length + 1 : 1;
}

/**
 * Splits a nav item's children into at most `maxColumns` columns of
 * consecutive children, so reading order (most looked-up first) is kept while
 * the tallest column is as short as possible.
 */
export function balanceNavColumns<T extends NavLeaf | NavGroup>(
  children: T[],
  maxColumns: number,
  rowsPerColumn: number,
): T[][] {
  if (children.length === 0) return [];
  const rows = children.map(navRowCount);
  const totalRows = rows.reduce((sum, count) => sum + count, 0);
  const columnCount = Math.min(
    maxColumns,
    children.length,
    Math.ceil(totalRows / rowsPerColumn),
  );

  // best[k][i]: the shortest possible tallest column when the first i
  // children are split into k columns; cut[k][i] is where the last column starts.
  const prefix = [0];
  for (const count of rows) prefix.push(prefix[prefix.length - 1] + count);
  const best = Array.from({ length: columnCount + 1 }, () =>
    Array<number>(children.length + 1).fill(Infinity),
  );
  const cut = Array.from({ length: columnCount + 1 }, () =>
    Array<number>(children.length + 1).fill(0),
  );
  best[0][0] = 0;
  for (let k = 1; k <= columnCount; k++) {
    for (let i = k; i <= children.length; i++) {
      for (let j = k - 1; j < i; j++) {
        const height = Math.max(best[k - 1][j], prefix[i] - prefix[j]);
        // On ties, the later cut keeps the last column shortest, so columns
        // fill left to right like a newspaper.
        if (height <= best[k][i]) {
          best[k][i] = height;
          cut[k][i] = j;
        }
      }
    }
  }

  const columns: T[][] = [];
  for (let k = columnCount, end = children.length; k > 0; k--) {
    const start = cut[k][end];
    columns.unshift(children.slice(start, end));
    end = start;
  }
  return columns;
}

/**
 * Splits a dropdown column into blocks: each group on its own, and each run of
 * consecutive leaves together, so loose leaves read as one headerless list
 * instead of being spaced apart like empty groups.
 */
export function groupNavLeafRuns(
  children: (NavLeaf | NavGroup)[],
): (NavGroup | NavLeaf[])[] {
  const blocks: (NavGroup | NavLeaf[])[] = [];
  for (const child of children) {
    const last = blocks[blocks.length - 1];
    if (isNavGroup(child)) blocks.push(child);
    else if (Array.isArray(last)) last.push(child);
    else blocks.push([child]);
  }
  return blocks;
}

export function isNavPathActive(navPath: string, pathname: string) {
  const route = ROUTE_CATALOG.find(({ pattern }) => pattern === navPath);
  const patterns = route
    ? [...getNavigationPatterns(route.id), `${navPath}/*`]
    : [navPath, `${navPath}/*`];
  return patterns.some(
    (pattern) => matchPath({ path: pattern, end: true }, pathname) !== null,
  );
}

export function groupHasActiveChild(group: NavGroup, pathname: string) {
  return group.children.some((leaf) => isNavPathActive(leaf.path, pathname));
}

export function childIsActive(child: NavLeaf | NavGroup, pathname: string) {
  return isNavGroup(child)
    ? groupHasActiveChild(child, pathname)
    : isNavPathActive(child.path, pathname);
}

/** Labels (or `Parent>Child` compound keys) of nav groups/subgroups that contain the active route. */
export function getActiveGroupKeys(pathname: string) {
  const keys: string[] = [];
  for (const item of NAV_ITEMS) {
    if (!item.children) continue;
    if (item.children.some((child) => childIsActive(child, pathname))) {
      keys.push(item.label);
    }
    for (const child of item.children) {
      if (isNavGroup(child) && groupHasActiveChild(child, pathname)) {
        keys.push(`${item.label}>${child.label}`);
      }
    }
  }
  return keys;
}
