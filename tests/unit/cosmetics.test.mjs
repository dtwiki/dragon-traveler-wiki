import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compareCosmetics,
  EMPTY_COSMETIC_FILTERS,
  filterChatStickers,
  isUpcoming,
  matchesCosmeticFilters,
  parseTitleText,
  titlePlainText,
} from '../../src/features/wiki/cosmetics/utils.ts';

function makeCosmetic(overrides = {}) {
  return {
    slug: 'ring_bearer',
    name: 'Ring Bearer',
    description: 'Wear the ring.',
    hidden: false,
    animated: false,
    last_updated: 0,
    ...overrides,
  };
}

test('parseTitleText splits coloured runs', () => {
  assert.deepEqual(parseTitleText('<color=#3e73a9>Ring Bearer</color>'), [
    { text: 'Ring Bearer', color: '#3e73a9' },
  ]);
  assert.deepEqual(parseTitleText('The <color=#AF412D>Emperor</color>!'), [
    { text: 'The ' },
    { text: 'Emperor', color: '#AF412D' },
    { text: '!' },
  ]);
});

test('parseTitleText drops other tags and unsafe colours', () => {
  assert.deepEqual(parseTitleText('<b>Bold</b> <color=red>Red</color>'), [
    { text: 'Bold Red' },
  ]);
  assert.deepEqual(
    parseTitleText('<color=#fff><img src=x onerror=alert(1)>Hi</color>'),
    [{ text: 'Hi', color: '#fff' }],
  );
  assert.equal(titlePlainText('<color=#123456>Good Deed</color>'), 'Good Deed');
});

test('matchesCosmeticFilters searches name, description and unlock', () => {
  const item = makeCosmetic({ unlock: 'Reach Floor 600.' });
  assert.ok(matchesCosmeticFilters(item, EMPTY_COSMETIC_FILTERS));
  for (const search of ['ring', 'WEAR', 'floor 600']) {
    assert.ok(
      matchesCosmeticFilters(item, { ...EMPTY_COSMETIC_FILTERS, search }),
    );
  }
  assert.ok(
    !matchesCosmeticFilters(item, { ...EMPTY_COSMETIC_FILTERS, search: 'x' }),
  );
});

test('matchesCosmeticFilters applies quality, kind and collection filters', () => {
  const avatar = makeCosmetic({ quality: 'SSR', kind: 'wyrm', hidden: true });
  const filters = (overrides) => ({ ...EMPTY_COSMETIC_FILTERS, ...overrides });
  assert.ok(matchesCosmeticFilters(avatar, filters({ qualities: ['SSR'] })));
  assert.ok(!matchesCosmeticFilters(avatar, filters({ qualities: ['SR'] })));
  assert.ok(matchesCosmeticFilters(avatar, filters({ kinds: ['wyrm'] })));
  assert.ok(!matchesCosmeticFilters(avatar, filters({ kinds: ['chibi'] })));
  assert.ok(
    matchesCosmeticFilters(avatar, filters({ visibility: ['Hidden'] })),
  );
  assert.ok(
    !matchesCosmeticFilters(avatar, filters({ visibility: ['In collection'] })),
  );
  assert.ok(
    !matchesCosmeticFilters(makeCosmetic(), filters({ qualities: ['SSR'] })),
    'items without a quality never match a quality filter',
  );
});

test('compareCosmetics keeps data order without a sort column', () => {
  const items = [
    makeCosmetic({ name: 'Tier II', quality: 'R' }),
    makeCosmetic({ name: 'Tier I', quality: 'SSR' }),
  ];
  assert.deepEqual(
    [...items].sort((a, b) => compareCosmetics(a, b, null, 'asc')),
    items,
  );
  assert.deepEqual(
    [...items]
      .sort((a, b) => compareCosmetics(a, b, 'quality', 'asc'))
      .map((item) => item.quality),
    ['SSR', 'R'],
  );
  assert.deepEqual(
    [...items]
      .sort((a, b) => compareCosmetics(a, b, 'name', 'desc'))
      .map((item) => item.name),
    ['Tier II', 'Tier I'],
  );
});

test('isUpcoming compares the release date with today', () => {
  assert.ok(
    isUpcoming(makeCosmetic({ release_date: '2026-12-31' }), '2026-12-06'),
  );
  assert.ok(
    !isUpcoming(makeCosmetic({ release_date: '2026-12-06' }), '2026-12-06'),
  );
  assert.ok(!isUpcoming(makeCosmetic(), '2026-12-06'));
  assert.ok(
    !isUpcoming(
      makeCosmetic({ release_date: null, tw_release_date: '2026-12-31' }),
      '2026-12-06',
    ),
  );
});

test('filterChatStickers matches the name within the chosen kinds', () => {
  const stickers = [
    { slug: 'thumbs_up', name: 'Thumbs Up', kind: 'sticker', last_updated: 0 },
    { slug: 'sorrow', name: 'Sorrow', kind: 'sticker', last_updated: 0 },
    { slug: 'emoji_01', name: 'Emoji 1', kind: 'emoji', last_updated: 0 },
    {
      slug: 'zeus_cheerful',
      name: 'Zeus - Cheerful',
      kind: 'event',
      last_updated: 0,
    },
  ];
  const slugs = (items) => items.map((item) => item.slug);
  assert.deepEqual(slugs(filterChatStickers(stickers, '', [])), [
    'thumbs_up',
    'sorrow',
    'emoji_01',
    'zeus_cheerful',
  ]);
  assert.deepEqual(slugs(filterChatStickers(stickers, '', ['event'])), [
    'zeus_cheerful',
  ]);
  assert.deepEqual(slugs(filterChatStickers(stickers, ' thumbs ', [])), [
    'thumbs_up',
  ]);
  assert.deepEqual(slugs(filterChatStickers(stickers, '', ['emoji'])), [
    'emoji_01',
  ]);
  assert.deepEqual(
    slugs(filterChatStickers(stickers, 'sorrow', ['emoji'])),
    [],
  );
  assert.deepEqual(
    slugs(filterChatStickers(stickers, '', ['sticker', 'emoji'])),
    ['thumbs_up', 'sorrow', 'emoji_01'],
  );
});

test('matchesCosmeticFilters handles collectibles without description or hidden', () => {
  const wallpaper = {
    slug: 'showtime_68',
    name: 'Showtime',
    unlock: 'Event - Buff 101 Limited Unlock',
    animated: true,
    last_updated: 0,
  };
  const filters = (overrides) => ({ ...EMPTY_COSMETIC_FILTERS, ...overrides });
  assert.equal(
    matchesCosmeticFilters(wallpaper, filters({ search: 'buff' })),
    true,
  );
  assert.equal(
    matchesCosmeticFilters(wallpaper, filters({ search: 'gone' })),
    false,
  );
  assert.equal(
    matchesCosmeticFilters(
      wallpaper,
      filters({ visibility: ['In collection'] }),
    ),
    true,
  );
});
