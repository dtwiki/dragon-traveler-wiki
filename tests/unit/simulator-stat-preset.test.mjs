import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classGrades,
  isClassLevelMaxed,
  loadStatTables,
  maxLevelSettings,
  presetStats,
  starChoices,
  statFilePath,
  STAT_FILES,
} from '../../src/features/simulator/stat-preset.ts';

const level = (stars, stat_multiplier) => ({
  stars,
  copies: 1,
  fodder: 0,
  divine_crystals: 0,
  ...(stat_multiplier === undefined ? {} : { stat_multiplier }),
});

// Shaped like the files in data/global/.
const FILES = {
  [STAT_FILES.classes]: [
    {
      name: 'Archer',
      slug: 'archer',
      levels: [
        {
          step: 1,
          grade: 1,
          level: 1,
          attack: 100,
          hp: 1000,
          pdef: 50,
          mdef: 40,
          penetration: 0,
        },
        {
          step: 2,
          grade: 1,
          level: 2,
          attack: 110,
          hp: 1100,
          pdef: 55,
          mdef: 44,
          penetration: 0,
        },
        {
          step: 3,
          grade: 2,
          level: 1,
          attack: 200,
          hp: 2000,
          pdef: 100,
          mdef: 80,
          penetration: 10,
        },
      ],
    },
  ],
  [STAT_FILES.peakLevels]: [
    {
      name: 'Peak',
      slug: 'peak',
      levels: [
        { level: 1, step: 1, attack: 0, hp: 0, pdef: 0, mdef: 0 },
        { level: 1, step: 2, attack: 5, hp: 50, pdef: 0, mdef: 0 },
        { level: 2, step: 1, attack: 20, hp: 200, pdef: 10, mdef: 10 },
      ],
    },
  ],
  [STAT_FILES.characters]: [
    {
      name: 'Lorilin',
      slug: 'lorilin_ssr',
      class: 'archer',
      aptitude: { attack: 1.5, hp: 1, pdef: 0.5, mdef: 1, penetration: 2 },
    },
  ],
  [STAT_FILES.stars]: [
    { name: 'Base', slug: 'base', levels: [level(5, 1), level(6, 1.08)] },
    { name: 'Rainbow', slug: 'rainbow', levels: [level(1, 2.12)] },
    {
      name: 'Divinity',
      slug: 'divinity',
      levels: [level(1, null), level(2, null)],
    },
  ],
};

const load = () =>
  loadStatTables(async (path) => {
    const file = Object.values(STAT_FILES).find(
      (name) => statFilePath(name) === path,
    );
    if (!file) throw new Error(`unexpected ${path}`);
    return FILES[file];
  });

test('stars are numbered from the first star and named like the wiki', async () => {
  const { stars } = await load();
  assert.deepEqual(
    stars.map(({ star, label, multiplier, ownMultiplier }) => [
      star,
      label,
      multiplier,
      ownMultiplier,
    ]),
    [
      [5, '5 Star', 1, true],
      [6, '6 Star', 1.08, true],
      [7, 'Rainbow Star', 2.12, true],
      [8, 'Divinity 1', 2.12, false],
      [9, 'Divinity 2', 2.12, false],
    ],
  );
  assert.deepEqual(
    starChoices(stars, 2).map((s) => s.star),
    [5, 6, 7],
  );
  assert.deepEqual(
    starChoices(stars, 8).map((s) => s.star),
    [5, 6, 7, 8],
  );
});

test('class grades, max settings and the first step of each Peak level', async () => {
  const tables = await load();
  assert.deepEqual(classGrades(tables), [
    { grade: 1, maxLevel: 2 },
    { grade: 2, maxLevel: 1 },
  ]);
  assert.deepEqual(maxLevelSettings(tables), {
    grade: 2,
    level: 1,
    peakLevel: 1,
  });
  assert.deepEqual(
    tables.peakLevels.map((row) => [row.level, row.attack]),
    [
      [1, 0],
      [2, 20],
    ],
  );
  assert.equal(
    isClassLevelMaxed(tables, { grade: 1, level: 2, peakLevel: 2 }),
    false,
  );
});

test('preset stats scale class and Peak stats by aptitude and star', async () => {
  const tables = await load();
  assert.deepEqual(
    presetStats(tables, 'lorilin_ssr', 6, {
      grade: 1,
      level: 2,
      peakLevel: 2,
    }),
    {
      attack: 110 * 1.5 * 1.08,
      hp: 1100 * 1 * 1.08,
      armor: 55 * 0.5 * 1.08,
      magicResist: 44 * 1 * 1.08,
      penetration: 0,
      attackSpeed: 0,
    },
    'Peak levels are ignored below the last Class Level',
  );
  assert.deepEqual(
    presetStats(tables, 'lorilin_ssr', 8, {
      grade: 2,
      level: 1,
      peakLevel: 2,
    }),
    {
      attack: (200 + 20) * 1.5 * 2.12,
      hp: (2000 + 200) * 2.12,
      armor: (100 + 10) * 0.5 * 2.12,
      magicResist: (80 + 10) * 2.12,
      penetration: 10 * 2 * 2.12,
      attackSpeed: 0,
    },
  );
  assert.throws(
    () => presetStats(tables, 'nobody', 5, maxLevelSettings(tables)),
    /No stat data for nobody/,
  );
  assert.throws(
    () => presetStats(tables, 'lorilin_ssr', 4, maxLevelSettings(tables)),
    /No star multiplier for star 4/,
  );
});

test('stat files that are not lists of entries fail to load', async () => {
  await assert.rejects(
    loadStatTables(async (path) =>
      path === statFilePath(STAT_FILES.classes) ? { archer: [] } : [],
    ),
    /class-stats\.json is not a list of objects/,
  );
});
