import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRouteHtml,
  fetchCommunityItems,
  fetchCommunityUsers,
  getCommunityPages,
  getProfilePages,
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
  assert.equal(requested[0].searchParams.get('sort'), 'new');
  assert.equal(requested[1].searchParams.get('cursor'), 'next');
});

test('public profiles are read without a sort and named in warnings', async () => {
  const requested = [];
  const users = await fetchCommunityUsers('https://api.example', {
    fetchImpl: async (url) => {
      requested.push(new URL(url));
      return jsonResponse({ items: [{ id: 'u1' }], nextCursor: null });
    },
    warn: () => assert.fail('no warning expected'),
  });
  assert.deepEqual(users, [{ id: 'u1' }]);
  assert.equal(requested[0].pathname, '/v1/users');
  assert.equal(requested[0].searchParams.get('sort'), null);

  const warnings = [];
  const offline = await fetchCommunityUsers('https://api.example', {
    fetchImpl: async () => jsonResponse({ error: 'down' }, 503),
    warn: (message) => warnings.push(message),
  });
  assert.equal(offline, null);
  assert.match(warnings[0], /users: could not fetch public profiles.*HTTP 503/);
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

const PROFILE_FALLBACK_META = {
  title: 'Community Profile',
  description: "A community member's published teams and tier lists.",
};

test('public profiles become pages with their name, counts and picked avatar', () => {
  const pages = getProfilePages(
    '/profile',
    [
      {
        id: '5f0c1a2e-8d3b-4c1e-9a7f-2b6d4e8f0a1c',
        displayName: '  Dragon\n Rider ',
        cosmetics: { avatar: 'athena', frame: 'gold_frame', title: null },
        stats: { teams: 1, tierLists: 2, upvotes: 7 },
      },
      {
        id: 'nameless',
        displayName: '',
        cosmetics: { avatar: '../../secret', frame: null, title: null },
        stats: { teams: 0, tierLists: 1, upvotes: 0 },
      },
    ],
    PROFILE_FALLBACK_META,
  );

  assert.deepEqual(pages, [
    {
      routePath: '/profile/5f0c1a2e-8d3b-4c1e-9a7f-2b6d4e8f0a1c',
      meta: {
        title: 'Dragon Rider',
        description:
          "Dragon Rider's teams and tier lists on the Dragon Traveler Wiki: 1 team and 2 tier lists.",
      },
      avatarSlug: 'athena',
    },
    {
      routePath: '/profile/nameless',
      meta: PROFILE_FALLBACK_META,
      avatarSlug: null,
    },
  ]);
});

test('profiles whose id is not a safe path segment are skipped', () => {
  const pages = getProfilePages(
    '/profile',
    [{ id: '../escape' }, { id: 'a/b' }, { id: 42 }, null],
    PROFILE_FALLBACK_META,
  );

  assert.deepEqual(pages, []);
});

test('display names are escaped in the prerendered profile page', () => {
  const [page] = getProfilePages(
    '/profile',
    [
      {
        id: 'user-1',
        displayName: '<script>alert("x")</script> & \'co\'',
        stats: { teams: 1, tierLists: 0 },
      },
    ],
    PROFILE_FALLBACK_META,
  );
  const html = buildRouteHtml(
    '<html><head><title>Site</title></head><body><div id="root"></div></body></html>',
    page.routePath,
    page.meta,
    'Dragon Traveler Wiki',
    'https://example.test',
  );

  assert.doesNotMatch(html, /<script>alert/);
  assert.match(
    html,
    /<title>&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; &#39;co&#39; \| Dragon Traveler Wiki<\/title>/,
  );
  assert.match(
    html,
    /<meta property="og:description" content="&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; &amp; &#39;co&#39;&#39;s teams and tier lists on the Dragon Traveler Wiki: 1 team and 0 tier lists\." \/>/,
  );
  assert.match(
    html,
    /<link rel="canonical" href="https:\/\/example\.test\/profile\/user-1" \/>/,
  );
});
