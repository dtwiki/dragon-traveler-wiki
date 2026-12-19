import assert from 'node:assert/strict';
import test from 'node:test';
import { PROPS } from '../../src/features/simulator/engine.ts';
import { SKILL_TYPES } from '../../src/features/simulator/loadout.ts';
import {
  DEFAULT_SHARED_STATS,
  describeOutOfScope,
  describeUnsupported,
  dummyUnit,
  maxStar,
  sharedStatProps,
  simulatableSlugs,
  skillLabel,
  summarize,
  teamUnits,
} from '../../src/features/simulator/simulator-model.ts';
import { indexBattleTables } from '../../src/features/simulator/tables.ts';

const empty = {
  activeSkills: [],
  activeSkillItems: [],
  activeSkillFactors: [],
  passiveSkills: [],
  passiveSkillFactors: [],
  actions: [],
  conditions: [],
  selectTargets: [],
  filters: [],
  functions: [],
  buffs: [],
  buffFactors: [],
  buffTriggers: [],
  buffHalos: [],
  buffHaloLogic: [],
  projectiles: [],
  projectileLogic: [],
  props: [],
  minions: [],
  minionAttrs: [],
  ultraSkills: [],
  moves: [],
  attackStates: [],
  transformations: [],
};

const tables = indexBattleTables({
  ...empty,
  heroes: [
    {
      id: 1,
      slug: 'lorilin_ssr',
      AtkSpd: 1,
      GeneralAttack: [100],
      HeroSkill: 1,
      attack_radius: 4.5,
    },
    {
      id: 2,
      slug: null,
      AtkSpd: 1,
      GeneralAttack: [],
      HeroSkill: 2,
      attack_radius: 1,
    },
  ],
  heroSkills: [
    {
      id: 11,
      BaseHero: 1,
      Star: 1,
      Skill: [103],
      TalentSkill: 101,
      UltraSkill: 102,
    },
    {
      id: 12,
      BaseHero: 1,
      Star: 6,
      Skill: [103],
      TalentSkill: 101,
      UltraSkill: 102,
    },
  ],
  battleSkills: [
    [100, SKILL_TYPES.generalAttack],
    [101, SKILL_TYPES.talent],
    [102, SKILL_TYPES.overdrive],
    [103, SKILL_TYPES.ultimate],
  ].map(([id, type]) => ({
    id,
    Skill_Type: type,
    askill_id: [],
    pskill_id: [],
    ultraskill_id: -1,
  })),
});

const lorilin = {
  slug: 'lorilin_ssr',
  name: 'Lorilin',
  talent: { name: 'Divine Punishment', talent_levels: [] },
  skills: [
    { name: 'Flashkick', type: 'Overdrive' },
    { name: 'Photon Bolt', type: 'Ultimate Skill' },
  ],
};

test('only characters with battle data can be picked, up to their last star row', () => {
  assert.deepEqual([...simulatableSlugs(tables)], ['lorilin_ssr']);
  assert.equal(maxStar(tables, 'lorilin_ssr'), 6);
  assert.equal(maxStar(tables, 'nobody'), 1);
});

test('each slot brings its stats, the team shares a skill level and the dummy has its own', () => {
  const [unit] = teamUnits(
    tables,
    [{ slug: 'lorilin_ssr', star: 6, stats: DEFAULT_SHARED_STATS }],
    7,
  );
  assert.equal(unit.id, 'lorilin_ssr');
  assert.equal(unit.stats[PROPS.mainAttack], DEFAULT_SHARED_STATS.attack);
  assert.ok(unit.loadout.skills.every((skill) => skill.level === 7));
  assert.deepEqual(
    sharedStatProps({ ...DEFAULT_SHARED_STATS, armor: 300 })[PROPS.mainArmor],
    300,
  );
  assert.equal(
    sharedStatProps({ ...DEFAULT_SHARED_STATS, attackSpeed: 13 })[
      PROPS.attackSpeedPercent
    ],
    13,
  );
  const dummy = dummyUnit({ hp: 5000, armor: 100, magicResist: 50 });
  assert.equal(dummy.stats[PROPS.mainHp], 5000);
  assert.equal(dummy.stats[PROPS.mainMagicResist], 50);
  assert.equal(dummy.loadout, undefined);
});

test("skills are named after the character's skill of that type", () => {
  assert.equal(
    skillLabel(lorilin, SKILL_TYPES.overdrive),
    'Flashkick (Overdrive)',
  );
  assert.equal(
    skillLabel(lorilin, SKILL_TYPES.talent),
    'Divine Punishment (Talent)',
  );
  assert.equal(skillLabel(lorilin, SKILL_TYPES.generalAttack), 'Basic Attack');
  assert.equal(skillLabel(lorilin, SKILL_TYPES.secret), 'Secret Skill');
  assert.equal(skillLabel(undefined, 6), 'Skill type 6');
});

test('results sum per character with DPS, share and skills by damage', () => {
  const rows = summarize(
    {
      durationMs: 10000,
      totalDamage: 4000,
      units: [
        {
          id: 'lorilin_ssr',
          damage: 3000,
          damageBySkill: { 100: 1000, 102: 2000 },
          castsBySkill: { 100: 5, 102: 1, 101: 2 },
        },
        {
          id: 'mystery_r',
          damage: 1000,
          damageBySkill: { 999: 1000 },
          castsBySkill: {},
        },
      ],
      hits: [],
      unsupported: {},
      errors: [],
    },
    tables,
    new Map([['lorilin_ssr', lorilin]]),
  );
  assert.deepEqual(rows[0], {
    slug: 'lorilin_ssr',
    name: 'Lorilin',
    damage: 3000,
    dps: 300,
    share: 0.75,
    skills: [
      {
        battleSkillId: 102,
        label: 'Flashkick (Overdrive)',
        damage: 2000,
        casts: 1,
      },
      { battleSkillId: 100, label: 'Basic Attack', damage: 1000, casts: 5 },
      {
        battleSkillId: 101,
        label: 'Divine Punishment (Talent)',
        damage: 0,
        casts: 2,
      },
    ],
  });
  assert.equal(rows[1].name, 'mystery_r');
  assert.equal(rows[1].skills[0].label, 'Skill type -1');
});

test('skipped mechanics read as words, most frequent first', () => {
  assert.deepEqual(
    describeUnsupported({
      'action type 16': 3,
      'passive trigger 25': 9,
      'formula scope R': 3,
      'buff fact Buff_P': 1,
      'buff removal mode 1': 1,
    }),
    [
      { label: 'Passives that trigger on event 25', count: 9 },
      { label: 'Formula references to R', count: 3 },
      { label: 'Skill effects of type 16', count: 3 },
      { label: 'Buff checks of kind P', count: 1 },
      { label: 'Buff removals of mode 1', count: 1 },
    ],
  );
});

test('what never happens by design reads as words with its reason', () => {
  assert.deepEqual(
    describeOutOfScope({
      'defeating a Luminary': 2,
      'fatal damage': 5,
      'switching targets': 1,
    }),
    [
      {
        label:
          'Effects for taking fatal damage: the dummy never fights back and the team never falls',
        count: 5,
      },
      {
        label:
          'Defeating a Luminary or the dummy outright: both stay in the fight',
        count: 2,
      },
      {
        label:
          'Effects for switching targets: the team only ever has the one dummy to attack',
        count: 1,
      },
    ],
  );
});
