import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStoryStageMap,
  formatRange,
  formatStoryEnemyLevel,
  gearDropLabel,
  hasLineups,
  mainStoryPath,
  matchesChapterSearch,
  monsterIcon,
  peakPower,
  stageLabel,
} from '../../src/features/wiki/main-story/utils.ts';

const chapter = {
  name: 'Barro Volcano',
  slug: 'barro_volcano',
  chapter: 10,
  stage_count: 40,
  last_updated: 0,
  stages: [
    {
      stage: 4,
      required_power: 100,
      rewards: [],
      teams: [{ power: 500 }, { power: 700 }],
    },
    {
      stage: 40,
      required_power: 200,
      story: 'wyrm_emergence',
      rewards: [],
      teams: [
        {
          power: 900,
          enemies: [{ position: 1, name: 'Goblin', level: 3, power: 900 }],
        },
      ],
    },
  ],
};

test('paths and stage labels', () => {
  assert.equal(mainStoryPath('barro_volcano'), '/main-story/barro_volcano');
  assert.equal(stageLabel(34, 40), '34-40');
});

test('formatStoryEnemyLevel shows post levels and later post grades', () => {
  assert.equal(formatStoryEnemyLevel({ position: 1, power: 1 }), '—');
  assert.equal(
    formatStoryEnemyLevel({ position: 1, power: 1, level: 45 }),
    '45',
  );
  assert.equal(
    formatStoryEnemyLevel({
      position: 1,
      power: 1,
      level: 100,
      post_grade: 2,
      post_level: 30,
    }),
    '100+30',
  );
  assert.equal(
    formatStoryEnemyLevel({
      position: 1,
      power: 1,
      level: 100,
      post_grade: 4,
      post_level: 30,
    }),
    '100+30 (G4)',
  );
});

test('monsterIcon is only for monsters with a portrait', () => {
  assert.equal(
    monsterIcon({
      position: 1,
      power: 1,
      name: 'Goblin Greatshield',
      icon: 'icon_hero_91301',
    }),
    'icon_hero_91301',
  );
  assert.equal(
    monsterIcon({ position: 1, power: 1, name: 'Titanborn' }),
    undefined,
  );
  assert.equal(
    monsterIcon({
      position: 1,
      power: 1,
      character_slug: 'athena_ssr',
      icon: 'icon_hero_1701',
    }),
    undefined,
  );
});

test('hasLineups and peakPower read the published teams', () => {
  assert.equal(hasLineups(chapter.stages[0]), false);
  assert.equal(hasLineups(chapter.stages[1]), true);
  assert.equal(peakPower(chapter), 900);
  assert.equal(peakPower({ ...chapter, stages: [] }), 0);
});

test('matchesChapterSearch matches names and chapter numbers', () => {
  assert.equal(matchesChapterSearch(chapter, ''), true);
  assert.equal(matchesChapterSearch(chapter, 'volcano'), true);
  assert.equal(matchesChapterSearch(chapter, '10'), true);
  assert.equal(matchesChapterSearch(chapter, '1'), false);
});

test('buildStoryStageMap keeps the first stage of each slug', () => {
  const stages = buildStoryStageMap([
    {
      stages: [
        { name: 'Wyrm Emergence', slug: 'wyrm_emergence', script: 'story_a' },
      ],
    },
    { stages: [{ name: 'Repeat', slug: 'wyrm_emergence' }] },
  ]);
  assert.deepEqual(stages.get('wyrm_emergence'), {
    name: 'Wyrm Emergence',
    script: 'story_a',
  });
});

test('formatRange collapses equal bounds', () => {
  assert.equal(formatRange(16666, 16666), '16,666');
  assert.equal(formatRange(25, 29), '25–29');
});

test('gearDropLabel shows quality and stars past zero', () => {
  const rates = { min_rate: 1, max_rate: 1 };
  assert.equal(
    gearDropLabel({ ...rates, gear_quality: 'C', star: 0 }),
    'C gear',
  );
  assert.equal(
    gearDropLabel({ ...rates, gear_quality: 'SR', star: 2 }),
    'SR gear ★2',
  );
});
