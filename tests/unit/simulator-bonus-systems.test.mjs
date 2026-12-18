import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BONUS_SYSTEM_FILES,
  DEFAULT_SYSTEM_SETTINGS,
  loadBonusSystems,
  systemBonuses,
} from '../../src/features/simulator/bonus-systems.ts';

const attrs = (pairs) => pairs.map(([attr, value]) => ({ attr, value }));

// Shaped like the published files; levelled files hold one entry.
const FILES = {
  codex: [
    {
      slug: 'luminary_codex',
      levels: [
        {
          step: 1,
          stars: 1,
          divinity: 0,
          stats: [
            { faction: 'elemental_echo', attrs: attrs([[111, 2]]) },
            {
              faction: 'wild_spirit',
              attrs: attrs([
                [111, 3],
                [311, 10],
              ]),
            },
          ],
        },
      ],
    },
  ],
  skins: [
    { character_slug: 'lorilin_ssr', attrs: attrs([[302, 2]]) },
    { character_slug: 'lorilin_ssr', attrs: attrs([[102, 1]]) },
    { character_slug: 'someone_else', attrs: attrs([[102, 50]]) },
  ],
  wyrmStarPower: [
    {
      slug: 'wyrm_star_power',
      levels: [
        { total_stars: 6, attrs: attrs([[110, 2]]) },
        {
          total_stars: 12,
          attrs: attrs([
            [110, 2],
            [410, 4],
          ]),
        },
      ],
    },
  ],
  wyrmspells: [
    {
      quality: 'UR+',
      stars: [
        {
          stars: 2,
          character_attrs: attrs([
            [112, 25],
            [312, 250],
          ]),
        },
      ],
    },
  ],
  noblePhantasmStars: [
    {
      slug: 'noble_phantasm',
      levels: [{ stars: 1, max_level: 30, stat_multiplier: 1.05 }],
    },
  ],
  noblePhantasms: [
    {
      slug: 'bow',
      character_slug: 'lorilin_ssr',
      stats: [{ attr: 103, base: 100, growth: 10 }],
    },
    {
      slug: 'axe',
      character_slug: null,
      stats: [{ attr: 103, base: 999, growth: 0 }],
    },
  ],
  goldenAlliances: [
    {
      slug: 'one',
      effects: [
        { level: 0, attrs: attrs([[112, 320]]) },
        { level: 3, attrs: attrs([[110, 3]]) },
        { level: 6, attrs: attrs([[112, 320]]) },
      ],
    },
    {
      slug: 'tw',
      is_global: false,
      effects: [{ level: 0, attrs: attrs([[112, 1000]]) }],
    },
  ],
  subclasses: [
    {
      slug: 'ranger',
      class: 'archer',
      max_level: 5,
      class_bonus: [{ attr: 105, value: 1.2, per_level: 0.2 }],
    },
    {
      slug: 'guard',
      class: 'guardian',
      max_level: 5,
      class_bonus: [{ attr: 405, value: 50, per_level: 0 }],
    },
  ],
  howlkins: [
    {
      slug: 'cat',
      quality: 'SSR',
      passives: [
        { attr: 111, value: 100, mode: 'all' },
        { attr: 311, value: 500, mode: 'pvp' },
        {
          attr: 310,
          value: 2,
          mode: 'all',
          per_progress: { type: 1, every: 8 },
        },
        { attr: 602, value: 100, mode: 'all', classes: ['guardian'] },
        { attr: 511, value: 10, mode: 'non_pvp', classes: ['archer'] },
      ],
    },
    {
      slug: 'tw_dog',
      quality: 'SSR',
      is_global: false,
      passives: [{ attr: 111, value: 7, mode: 'all' }],
    },
  ],
  howlkinStars: [
    {
      quality: 'SSR',
      stars: [
        { star: 1, passive_bonus: 0 },
        { star: 2, passive_bonus: 0.1 },
      ],
    },
  ],
  talentTrees: [
    {
      slug: 'archer',
      nodes: [
        {
          kind: 'stat',
          max_level: 5,
          stats: [{ attr: 311, values: [1, 2, 3, 4, 5] }],
        },
        {
          kind: 'stat',
          max_level: 10,
          stats: [{ attr: 102, values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }],
        },
        { kind: 'skill', max_level: 3 },
      ],
    },
  ],
  dragonCrown: [
    {
      slug: 'dragon_crown',
      levels: [{ level: 2, stats: attrs([[110, 0.5]]) }],
    },
    {
      slug: 'elemental_echo',
      faction_slug: 'elemental_echo',
      levels: [{ level: 1, stats: attrs([[410, 1]]) }],
    },
    {
      slug: 'wild_spirit',
      faction_slug: 'wild_spirit',
      levels: [{ level: 1, stats: attrs([[510, 1]]) }],
    },
  ],
  stellarPower: [
    {
      slug: 'stellar_tier_i',
      name: 'Stellar Tier I',
      tier: 1,
      ranks: [
        {
          rank: 1,
          stats: attrs([[111, 75]]),
          upgrades: [{ levels: 10, stats: attrs([[111, 15]]) }],
        },
      ],
    },
  ],
  affection: [
    {
      level: 3,
      stats: attrs([
        [311, 500],
        [111, 50],
      ]),
    },
  ],
};

const load = () =>
  loadBonusSystems(async (path) => {
    const key = Object.keys(BONUS_SYSTEM_FILES).find(
      (name) => BONUS_SYSTEM_FILES[name] === path,
    );
    if (!key) throw new Error(`unexpected ${path}`);
    return FILES[key];
  });

const lorilin = {
  slug: 'lorilin_ssr',
  class: 'archer',
  factions: ['elemental_echo'],
};

test('every system starts off', async () => {
  const systems = await load();
  assert.deepEqual(
    systemBonuses(systems, DEFAULT_SYSTEM_SETTINGS, lorilin, {
      excludeTwOnly: false,
    }),
    new Map(),
  );
});

test('each system adds its rule', async () => {
  const systems = await load();
  const only = (change) =>
    systemBonuses(systems, { ...DEFAULT_SYSTEM_SETTINGS, ...change }, lorilin, {
      excludeTwOnly: true,
    });
  assert.deepEqual(
    only({ codexPerFaction: 4, codexStep: 1 }),
    new Map([
      [111, 4 * 2 + 4 * 3],
      [311, 40],
    ]),
    'every faction in the codex counts for everyone',
  );
  assert.deepEqual(
    only({ skins: true }),
    new Map([
      [302, 2],
      [102, 1],
    ]),
  );
  assert.deepEqual(
    only({ noblePhantasmStar: 1, noblePhantasmLevel: 40 }),
    new Map([[103, (100 + 10 * 29) * 1.05]]),
    'the level is capped by the star, and only the own phantasm counts',
  );
  assert.equal(only({ subclassLevel: 9 }).get(105), 1.2 + 0.2 * 4);
  assert.equal(only({ subclassLevel: 9 }).has(405), false);
  assert.deepEqual(
    only({ talentLevel: 7 }),
    new Map([
      [311, 5],
      [102, 7],
    ]),
  );
  assert.deepEqual(
    only({ crownCoreLevel: 2, crownFactionLevel: 1 }),
    new Map([
      [110, 0.5],
      [410, 1],
    ]),
    "only the character's factions' crowns count",
  );
  assert.deepEqual(only({ wyrmStars: 11 }), new Map([[110, 2]]));
  assert.deepEqual(
    only({ wyrmStars: 200 }),
    new Map([
      [110, 2],
      [410, 4],
    ]),
  );
  assert.deepEqual(
    only({ stellarRank: 'stellar_tier_i:1' }),
    new Map([[111, 75 + 150]]),
  );
  assert.deepEqual(
    only({ allianceLevel: 6 }),
    new Map([
      [112, 640],
      [110, 3],
    ]),
    'every threshold reached adds up; TW-only alliances are left out',
  );
  assert.deepEqual(
    only({ howlkinStar: 5 }),
    new Map([
      [111, 100 * (1 + 0.1)],
      [511, 10 * (1 + 0.1)],
    ]),
    'PvP, per-progress and other classes are left out; stars cap at the top',
  );
  assert.deepEqual(
    only({ wyrmspellCount: 3, wyrmspellQuality: 'UR+', wyrmspellStar: 2 }),
    new Map([
      [112, 75],
      [312, 750],
    ]),
  );
  assert.deepEqual(
    only({ affectionLevel: 3 }),
    new Map([
      [311, 500],
      [111, 50],
    ]),
  );
});

test('TW-only collections count when the region includes them', async () => {
  const systems = await load();
  const totals = systemBonuses(
    systems,
    { ...DEFAULT_SYSTEM_SETTINGS, howlkinStar: 1, allianceLevel: 0 },
    lorilin,
    { excludeTwOnly: false },
  );
  assert.equal(totals.get(111), 107);
  assert.equal(totals.get(112), 1320);
});

test('levelled files must hold levels', async () => {
  await assert.rejects(
    loadBonusSystems(async (path) =>
      path === BONUS_SYSTEM_FILES.codex ? [{ slug: 'x' }] : [],
    ),
    /codex-stars\.json has an entry without levels/,
  );
});
