import assert from 'node:assert/strict';
import test from 'node:test';
import {
  battleLabel,
  bossGroups,
  enemyNames,
  heartTrialGroups,
  storyGroups,
  trialGroups,
} from '../../src/features/simulator/opponents.ts';

const brief = (groups) =>
  groups.map((group) => [
    group.slug,
    group.label,
    group.battles.map((battle) => [battle.battleId, battleLabel(battle)]),
  ]);

test('story chapters list their stages in order, with each team of a stage', () => {
  const groups = storyGroups([
    {
      name: 'Second',
      slug: 'second',
      chapter: 2,
      stages: [{ stage: 1, teams: [{ battle_id: 21, power: 2000 }] }],
    },
    {
      name: 'First',
      slug: 'first',
      chapter: 1,
      stages: [
        {
          stage: 1,
          teams: [
            { battle_id: 11, power: 100 },
            { battle_id: 12, power: 150 },
          ],
        },
        { stage: 2, teams: [{ power: 90 }] },
      ],
    },
    { name: 'Hidden', slug: 'hidden', chapter: 3, stages: [] },
  ]);
  assert.deepEqual(brief(groups), [
    [
      'first',
      'Chapter 1: First',
      [
        [11, 'Stage 1, team 1 · power 100'],
        [12, 'Stage 1, team 2 · power 150'],
      ],
    ],
    ['second', 'Chapter 2: Second', [[21, 'Stage 1 · power 2,000']]],
  ]);
});

test('Trials list their boss floors with the area, and Heart Trials their difficulties', () => {
  assert.deepEqual(
    brief(
      trialGroups([
        {
          name: 'Wild Trial',
          slug: 'wild_trial',
          areas: [
            {
              name: 'Grove',
              floors: [{ floor: 10, teams: [{ battle_id: 5, power: 7 }] }],
            },
          ],
        },
      ]),
    ),
    [['wild_trial', 'Wild Trial', [[5, 'Floor 10 (Grove) · power 7']]]],
  );
  const enemies = [
    { position: 2, power: 30 },
    { position: 5, power: 12 },
  ];
  assert.deepEqual(
    brief(
      heartTrialGroups([
        {
          name: 'Lilith',
          slug: 'lilith',
          battles: [
            { difficulty: 2, battle_id: 8, enemies },
            { difficulty: 1, battle_id: 7, enemies: [] },
          ],
        },
      ]),
    ),
    [
      [
        'lilith',
        'Lilith',
        [
          [7, 'Difficulty 1 · power 0'],
          [8, 'Difficulty 2 · power 42'],
        ],
      ],
    ],
  );
});

test("bosses list their own battle, levels and events once, but not slots that haven't opened", () => {
  const groups = bossGroups([
    {
      name: 'Sleepless Dragon',
      slug: 'sleepless_dragon',
      mode: 'guild_boss',
      battle_id: 901,
    },
    {
      name: 'Titanborn',
      slug: 'titanborn',
      mode: 'weekly_battle',
      levels: [{ level: 1, battle_id: 31, boss_power: 5000 }],
    },
    {
      name: 'Captain',
      slug: 'captain',
      mode: 'boss_challenge',
      events: [
        { name: 'Trial', start_date: '2026-01-02', battle_id: 41 },
        { name: 'Trial', battle_id: 41 },
        { name: 'Unknown' },
      ],
    },
    {
      name: 'Coming Soon',
      slug: 'coming_soon',
      mode: 'weekly_battle',
      upcoming: true,
      levels: [{ level: 1, battle_id: 51 }],
    },
  ]);
  assert.deepEqual(brief(groups), [
    [
      'sleepless_dragon',
      'Sleepless Dragon (Guild Boss)',
      [[901, 'Sleepless Dragon']],
    ],
    ['titanborn', 'Titanborn (Weekly Battle)', [[31, 'Level 1 · power 5,000']]],
    ['captain', 'Captain (Boss Challenge)', [[41, 'Trial (2026-01-02)']]],
  ]);
  assert.equal(groups[1].battles[0].leader, 'Titanborn');
});

test('enemies are named as characters, from the lineup, as a lone boss, or by position', () => {
  const unit = (id, slug) => ({ id, loadout: { slug } });
  const characterName = (slug) =>
    ({ gudong_ssr: 'Gudong', hera_ssr_ex: 'Hera' })[slug];
  const option = {
    battleId: 1,
    label: 'Stage 1',
    enemies: [
      { position: 2, power: 1 },
      { position: 8, name: 'Breeze Slime', power: 1 },
      { position: 9, character_slug: 'hera_ssr_ex', power: 1 },
    ],
  };
  assert.deepEqual(
    Object.fromEntries(
      enemyNames(
        [
          unit('enemy 2', 'gudong_ssr'),
          unit('enemy 8', 'hero 77'),
          unit('enemy 9', 'hero 78'),
          unit('enemy 4', 'hero 79'),
        ],
        option,
        characterName,
      ),
    ),
    {
      'enemy 2': 'Gudong',
      'enemy 8': 'Breeze Slime',
      'enemy 9': 'Hera',
      'enemy 4': 'Enemy at position 4',
    },
  );
  assert.deepEqual(
    Object.fromEntries(
      enemyNames(
        [unit('enemy 5', 'hero 90')],
        { battleId: 2, label: 'Level 1', leader: 'Titanborn' },
        characterName,
      ),
    ),
    { 'enemy 5': 'Titanborn' },
  );
});
