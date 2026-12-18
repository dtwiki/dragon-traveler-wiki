import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyBonuses,
  bonusTotals,
  gearQualities,
  gearStats,
  relicProgression,
  relicStats,
  resonanceStats,
  setBonuses,
  setPieces,
  setsAtQuality,
} from '../../src/features/simulator/gear-relic-bonuses.ts';

// Shaped like gear.json, gear-sets.json, gear-resonance.json and relic.json.
const piece = (type, quality, set, stats) => ({
  slug: `${set ?? 'plain'}_${type}_${quality}`,
  name: type,
  type,
  quality,
  set,
  lore: '',
  stats,
});
const GEAR = [
  piece('Weapon', 'SSR', 'attack', { ATK: 1090, PDEF: 545 }),
  piece('Weapon', 'UR', 'attack', { ATK: 1200, PDEF: 600 }),
  piece('Weapon', 'UR', 'arcane', { ATK: 1200, PDEF: 600 }),
  piece('Headgear', 'UR', 'arcane', { HP: 13000, MDEF: 400 }),
];
const set = (slug, quantity, attrs) => ({
  slug,
  name: slug,
  set_bonus: { quantity, description: '', attrs },
});
const SETS = [
  set('attack', 1, [{ attr: 102, value: 10 }]),
  set('arcane', 2, [{ attr: 302, value: 15 }]),
  set('crit', 2, [{ attr: 601, value: 200 }]),
];
const RESONANCE = [
  {
    slug: 'level_1',
    name: 'Lv. 1',
    level: 1,
    requirement: '',
    stats: { ATK: 59, HP: 600 },
  },
];
const RELICS = [
  {
    slug: 'serpent_armlet',
    name: 'Serpent Armlet',
    type: 'Sanctuary Relic',
    quality: 'SSR+',
    lore: '',
    oracle_scroll: { name: 'Cleopatra', slug: 'cleopatra' },
    stats: [
      { stat: 'HP', base: 2.4, per_level: 0.24, percent: true, attr: 302 },
    ],
    class_bonus: [
      {
        character_class: 'assassin',
        stat: 'ATK',
        base: 624,
        per_level: 62.4,
        percent: false,
        attr: 103,
      },
    ],
  },
  {
    slug: 'other_scroll_relic',
    name: 'Other',
    type: 'Fated Relic',
    quality: 'SSR+',
    lore: '',
    oracle_scroll: { name: 'Other', slug: 'other' },
    stats: [{ stat: 'ATK', base: 5, per_level: 1, percent: true, attr: 110 }],
  },
  {
    slug: 'plain_relic',
    name: 'Plain',
    type: 'Fated Relic',
    quality: 'SR',
    lore: '',
    stats: [{ stat: 'ATK', base: 99, per_level: 0, percent: true, attr: 102 }],
  },
];

test('gear qualities rank by stats; a full set sums one piece per slot', () => {
  assert.deepEqual(gearQualities(GEAR), ['UR', 'SSR']);
  assert.deepEqual(
    gearStats(GEAR, 'UR'),
    new Map([
      [103, 1200],
      [403, 600],
      [303, 13000],
      [503, 400],
    ]),
  );
  assert.throws(
    () => gearStats([piece('Boots', 'UR', null, { Crit: 5 })], 'UR'),
    /Unknown gear stat Crit/,
  );
});

test('sets: wearable at a quality, pieces needed and their bonuses', () => {
  assert.deepEqual(
    setsAtQuality(GEAR, SETS, 'UR').map((s) => s.slug),
    ['attack', 'arcane'],
  );
  assert.deepEqual(
    setsAtQuality(GEAR, SETS, 'SSR').map((s) => s.slug),
    ['attack'],
  );
  assert.equal(setPieces(SETS), 5);
  assert.deepEqual(
    setBonuses(SETS),
    new Map([
      [102, 10],
      [302, 15],
      [601, 200],
    ]),
  );
  assert.deepEqual(
    resonanceStats(RESONANCE, 1),
    new Map([
      [103, 59],
      [303, 600],
    ]),
  );
  assert.deepEqual(resonanceStats(RESONANCE, 0), new Map());
});

test('relics in the chosen rooms scale by level and star; class bonuses by class', () => {
  const settings = {
    scrolls: ['cleopatra'],
    categoryLevel: 11,
    starMultiplier: 2,
  };
  const assassin = relicStats(RELICS, settings, 'assassin');
  assert.equal(assassin.get(302), (2.4 + 0.24 * 10) * 2);
  assert.equal(assassin.get(103), (624 + 62.4 * 10) * 2);
  assert.equal(assassin.has(110), false, 'rooms not chosen do not count');
  assert.equal(
    assassin.has(102),
    false,
    'relics outside a scroll do not count',
  );
  assert.equal(relicStats(RELICS, settings, 'mage').has(103), false);
  assert.deepEqual(
    relicProgression([
      {
        slug: 'cleopatra',
        category_levels: [{ level: 1 }, { level: 21 }],
        star_levels: [{ stars: 0, red: false, stat_multiplier: 1 }],
      },
    ]),
    {
      maxCategoryLevel: 21,
      starLevels: [{ stars: 0, red: false, stat_multiplier: 1 }],
    },
  );
});

test('bonuses add flat stats, then raise them by every percent', () => {
  const base = {
    attack: 1000,
    hp: 10000,
    armor: 100,
    magicResist: 50,
    penetration: 7,
    attackSpeed: 0,
  };
  assert.deepEqual(
    applyBonuses(
      base,
      new Map([
        [103, 200],
        [102, 10],
        [110, 5],
        [303, 1000],
        [461, 3],
        [151, 13],
        [601, 200],
      ]),
    ),
    {
      attack: (1000 + 200) * 1.15,
      hp: (10000 + 1000) * 1,
      armor: 100,
      magicResist: 50,
      penetration: 10,
      attackSpeed: 13,
    },
  );
});

test('a character gets gear, sets, resonance, relics and extras together', () => {
  const totals = bonusTotals(
    { gear: GEAR, sets: SETS, resonance: RESONANCE, relics: RELICS },
    {
      quality: 'UR',
      resonanceLevel: 1,
      extraAttackPercent: 4,
      extraHpPercent: 0,
    },
    { scrolls: ['cleopatra'], categoryLevel: 1, starMultiplier: 1 },
    [SETS[0]],
    'assassin',
  );
  assert.equal(totals.get(103), 1200 + 59 + 624);
  assert.equal(totals.get(102), 10 + 4);
  assert.equal(totals.get(302), 2.4);
  const noGear = bonusTotals(
    { gear: GEAR, sets: SETS, resonance: RESONANCE, relics: [] },
    {
      quality: null,
      resonanceLevel: 0,
      extraAttackPercent: 0,
      extraHpPercent: 0,
    },
    { scrolls: [], categoryLevel: 1, starMultiplier: 1 },
    [SETS[0]],
    'assassin',
  );
  assert.equal(noGear.get(103) ?? 0, 0);
  assert.equal(noGear.get(102) ?? 0, 0, 'sets need gear to be worn');
});

test('x12 bonuses add like flat stats and x05 bonuses like percents', () => {
  const base = {
    attack: 1000,
    hp: 10000,
    armor: 100,
    magicResist: 50,
    penetration: 0,
    attackSpeed: 0,
  };
  const result = applyBonuses(
    base,
    new Map([
      [112, 320],
      [105, 20],
      [412, 10],
      [505, 50],
    ]),
  );
  assert.equal(result.attack, (1000 + 320) * 1.2);
  assert.equal(result.armor, 100 + 10);
  assert.equal(result.magicResist, 50 * 1.5);
});
