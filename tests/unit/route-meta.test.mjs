import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  ROUTE_CATALOG,
  ROUTE_META,
  ROUTE_PATH,
  RETIRED_ROUTE_REDIRECTS,
  getNavigationPatterns,
  getRouteSummary,
} from '../../src/constants/route-meta.ts';
import { LEGACY_ROUTE_ALIASES } from '../../scripts/generate-route-pages.mjs';

const normalizePattern = (pattern) => pattern.replace(/:[^/]+/g, ':param');

test('route metadata patterns are unique and complete', () => {
  const ids = ROUTE_CATALOG.map(({ id }) => id);
  const patterns = ROUTE_META.map(({ pattern }) => pattern);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(patterns).size, patterns.length);
  for (const { pattern, meta } of ROUTE_META) {
    assert.ok(pattern.length > 0);
    assert.ok(meta.title.length > 0);
    assert.ok(meta.description.length > 0);
  }
});

test('every metadata route has a matching application route', async () => {
  const source = await readFile('src/routes/AppRoutes.tsx', 'utf8');
  const applicationRouteIds = new Set(
    [...source.matchAll(/<Route\s+path=\{ROUTE_PATH\.([A-Za-z]+)\}/g)].map(
      (match) => match[1],
    ),
  );

  for (const { id } of ROUTE_CATALOG) {
    assert.ok(applicationRouteIds.has(id), `Missing route id: ${id}`);
  }
});

test('every application content route has metadata or a documented fallback', async () => {
  const source = await readFile('src/routes/AppRoutes.tsx', 'utf8');
  const applicationPatterns = [
    ...source.matchAll(/<Route\s+path="([^"]+)"/g),
  ].map((match) => normalizePattern(match[1]));
  const metadataPatterns = new Set(
    ROUTE_META.map(({ pattern }) => normalizePattern(pattern)),
  );
  const supportedLegacyPatterns = new Set(['/useful-links', '/guides/*']);

  for (const pattern of applicationPatterns) {
    assert.ok(
      metadataPatterns.has(pattern) || supportedLegacyPatterns.has(pattern),
      `Application route has no embed policy: ${pattern}`,
    );
  }

  for (const [aliasPath, targetPath] of LEGACY_ROUTE_ALIASES) {
    assert.ok(
      metadataPatterns.has(targetPath),
      `Invalid alias target: ${targetPath}`,
    );
    assert.ok(aliasPath.startsWith('/'), `Invalid alias path: ${aliasPath}`);
  }
});

test('retired guide pages redirect to the FAQ, with static pages for crawlers', () => {
  for (const retiredPath of ['/toolbox/beginner-qa', '/toolbox/shovel-event']) {
    assert.equal(RETIRED_ROUTE_REDIRECTS.get(retiredPath), ROUTE_PATH.faq);
    assert.equal(LEGACY_ROUTE_ALIASES.get(retiredPath), ROUTE_PATH.faq);
    assert.equal(
      LEGACY_ROUTE_ALIASES.get(retiredPath.replace('/toolbox/', '/guides/')),
      ROUTE_PATH.faq,
    );
  }
  for (const retiredPath of RETIRED_ROUTE_REDIRECTS.keys()) {
    assert.ok(
      !ROUTE_META.some(({ pattern }) => pattern === retiredPath),
      `Retired path still has a page: ${retiredPath}`,
    );
  }
});

test('catalog navigation relationships and search entries are valid', () => {
  const routeIds = new Set(ROUTE_CATALOG.map(({ id }) => id));

  for (const route of ROUTE_CATALOG) {
    if ('navigationParent' in route) {
      assert.ok(routeIds.has(route.navigationParent));
      assert.ok(
        getNavigationPatterns(route.navigationParent).includes(route.pattern),
      );
    }
    if ('searchKeywords' in route) {
      assert.ok(!route.pattern.includes(':'));
      assert.ok(route.searchKeywords.length > 0);
    }
  }
});

test('route summaries are single plain sentences', () => {
  for (const route of ROUTE_CATALOG) {
    if (!('summary' in route)) continue;
    assert.match(route.summary, /^[A-Z].*\.$/, route.id);
    assert.doesNotMatch(route.summary.slice(0, -1), /[.!?]\s/, route.id);
    assert.notEqual(route.summary, route.meta.description, route.id);
  }
});

test('getRouteSummary resolves the summary of the matching route only', () => {
  assert.match(getRouteSummary('/characters'), /^Every character/);
  assert.equal(getRouteSummary('/characters/athena'), undefined);
  assert.equal(getRouteSummary('/no-such-page'), undefined);
});
