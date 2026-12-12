import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fetchCommunityItems,
  getCommunityPages,
} from '../../scripts/generate-route-pages.mjs';

const FALLBACK_META = {
  title: 'Team Details',
  description: 'Fallback description.',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

test('community items are read across every page of the list', async () => {
  const requested = [];
  const fetchImpl = async (url) => {
    requested.push(new URL(url));
    return requested.length === 1
      ? jsonResponse({ items: [{ id: 'a' }], nextCursor: 'next', total: 2 })
      : jsonResponse({ items: [{ id: 'b' }], nextCursor: null, total: null });
  };

  const items = await fetchCommunityItems('https://api.example/', 'teams', {
    fetchImpl,
    warn: () => assert.fail('no warning expected'),
  });

  assert.deepEqual(
    items.map(({ id }) => id),
    ['a', 'b'],
  );
  assert.equal(requested[0].pathname, '/v1/teams');
  assert.equal(requested[0].searchParams.get('cursor'), null);
  assert.equal(requested[1].searchParams.get('cursor'), 'next');
});

test('an unreachable community API warns instead of failing the build', async () => {
  const warnings = [];
  const warn = (message) => warnings.push(message);

  const offline = await fetchCommunityItems('https://api.example', 'teams', {
    fetchImpl: async () => {
      throw new TypeError('fetch failed');
    },
    warn,
  });
  const erroring = await fetchCommunityItems(
    'https://api.example',
    'tier-lists',
    { fetchImpl: async () => jsonResponse({ error: 'down' }, 503), warn },
  );

  assert.equal(offline, null);
  assert.equal(erroring, null);
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /teams.*fetch failed/);
  assert.match(warnings[1], /tier-lists.*HTTP 503/);
});

test('published teams become pages at their canonical paths', () => {
  const pages = getCommunityPages(
    'team',
    '/teams',
    [
      {
        id: '83f51ff9-9397-4546-9c9b-9e952087f464',
        slug: 'arcane_wisdom_core',
        author: { displayName: 'g' },
        payload: {
          name: 'Arcane Wisdom Core',
          content_type: 'Arena',
          description: 'Main roster.',
          members: [{ character_slug: 'athena_ssr_ex' }],
        },
      },
    ],
    FALLBACK_META,
  );

  assert.deepEqual(pages, [
    {
      routePath:
        '/teams/83f51ff9-9397-4546-9c9b-9e952087f464/arcane_wisdom_core',
      meta: {
        title: 'Arcane Wisdom Core',
        description: 'Team for Arena by g. Main roster.',
      },
      characterSlug: 'athena_ssr_ex',
    },
  ]);
});

test('tier list pages lead with a character from the highest filled tier', () => {
  const [page] = getCommunityPages(
    'tier_list',
    '/tier-list',
    [
      {
        id: 'list-1',
        slug: 'global',
        payload: {
          name: 'Global',
          content_type: 'All',
          entity_type: 'character',
          tiers: [{ name: 'SS' }, { name: 'S' }],
          entries: [
            { character_slug: 'thor_ssr_ex', tier: 'S' },
            { character_slug: 'loki_ssr_ex', tier: 'SS' },
          ],
        },
      },
    ],
    FALLBACK_META,
  );

  assert.equal(page.characterSlug, 'loki_ssr_ex');
  assert.equal(page.meta.description, 'Tier list. Fallback description.');
});

test('community items whose id or slug is not a safe path segment are skipped', () => {
  const pages = getCommunityPages(
    'team',
    '/teams',
    [
      { id: '../escape', slug: 'team', payload: {} },
      { id: 'abc', slug: 'a/b', payload: {} },
      { id: 'abc', payload: {} },
    ],
    FALLBACK_META,
  );

  assert.deepEqual(pages, []);
});
