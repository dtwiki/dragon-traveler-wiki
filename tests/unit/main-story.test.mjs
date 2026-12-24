import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStoryStageMap,
  formatRange,
  gearDropLabel,
  hasLineups,
  mainStoryPath,
  matchesChapterSearch,
  peakPower,
  stageLabel,
  stageRewardLink,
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

test('stageRewardLink names the resource, wyrmspell or treasure a reward grants', () => {
  assert.deepEqual(stageRewardLink({ resource_slug: 'gold', quantity: 600 }), {
    kind: 'resource',
    slug: 'gold',
  });
  assert.deepEqual(
    stageRewardLink({ wyrmspell_slug: 'attack_aura', quantity: 1 }),
    { kind: 'wyrmspell', slug: 'attack_aura' },
  );
  assert.deepEqual(
    stageRewardLink({
      artifact_slug: 'sisyphus_monolith',
      treasure_slug: 'shackles_of_death',
      quantity: 1,
    }),
    {
      kind: 'treasure',
      artifactSlug: 'sisyphus_monolith',
      treasureSlug: 'shackles_of_death',
    },
  );
  assert.equal(
    stageRewardLink({ treasure_slug: 'shackles_of_death', quantity: 1 }),
    null,
  );
});
