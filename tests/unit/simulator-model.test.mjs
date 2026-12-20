import assert from 'node:assert/strict';
import test from 'node:test';
import { PROPS } from '../../src/features/simulator/engine.ts';
import {
  maxWyrmStar,
  SKILL_TYPES,
  WYRM_SKILL_TYPE,
} from '../../src/features/simulator/loadout.ts';
import {
  averageStats,
  DEFAULT_SHARED_STATS,
  describeOutOfScope,
  describeUnsupported,
  dummyUnit,
  maxStar,
  resolveSpell,
  simulatableWyrms,
  wyrmNames,
  wyrmspellsForSlot,
  cumulativeDamage,
  relativeChange,
  wyrmspellStars,
  wyrmUnit,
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
  myths: [],
  mythSkills: [],
  wyrmspells: [],
  wyrmspellStars: [],
  wyrmspellSlots: [],
  skillStrategies: [],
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
      endedAtMs: 10000,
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
      'control state': 2,
    }),
    [
      { label: 'Passives that trigger on event 25', count: 9 },
      { label: 'Formula references to R', count: 3 },
      { label: 'Skill effects of type 16', count: 3 },
      {
        label:
          'Control effects (stun, launch, knockdown): the unit keeps acting',
        count: 2,
      },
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

const skillRow = (id, type) => ({
  id,
  Skill_Type: type,
  askill_id: [],
  pskill_id: [],
  ultraskill_id: -1,
});

const wyrmTables = indexBattleTables({
  ...empty,
  heroes: [],
  heroSkills: [],
  myths: [
    {
      id: 1,
      slug: 'jade_dragon',
      AtkSpd: 1,
      GeneralAttack: [200],
      JobDepartment: [],
      JobRangeType: 2,
      MythSkill: 7,
    },
    {
      id: 2,
      slug: null,
      AtkSpd: 1,
      GeneralAttack: [],
      JobDepartment: [],
      JobRangeType: 2,
      MythSkill: 8,
    },
  ],
  mythSkills: [
    { id: 71, BaseMyth: 7, Star: 13, Skill: [], TalentSkill: 201 },
    { id: 72, BaseMyth: 7, Star: 18, Skill: [], TalentSkill: 202 },
  ],
  wyrmspells: [
    // Skills by quality id - 1: C, N, R, SR, SSR, then UR at index 7.
    {
      id: 80101,
      slug: 'attack_aura',
      Type: 1,
      Quality: [1, 2, 3, 4, 5, 8],
      Skill: [301, 302, 303, 304, 305, 0, 0, 308],
    },
    {
      id: 80201,
      slug: 'guard_aura',
      Type: 2,
      Quality: [9],
      Skill: [0, 0, 0, 0, 0, 0, 0, 0, 309],
    },
  ],
  wyrmspellStars: Array.from({ length: 36 }, (_, i) => ({
    id: i + 1,
    Quality: [1, 2, 3, 4, 5, 9][Math.floor(i / 6)],
    SkillLevel: Math.ceil((i + 1) / 6),
  })),
  wyrmspellSlots: [
    { id: 1, MagicType: 1, SlotUnlockLevel: 1 },
    { id: 2, MagicType: 2, SlotUnlockLevel: 120 },
  ],
  battleSkills: [
    skillRow(200, SKILL_TYPES.generalAttack),
    skillRow(201, WYRM_SKILL_TYPE),
    skillRow(202, WYRM_SKILL_TYPE),
    ...[301, 302, 303, 304, 305, 308, 309].map((id) => skillRow(id, 0)),
  ],
});

test("a wyrm's skills come from its last star row, at the level of its star", () => {
  assert.deepEqual([...simulatableWyrms(wyrmTables)], ['jade_dragon']);
  assert.equal(maxWyrmStar(wyrmTables, 'jade_dragon'), 18);
  const unit = wyrmUnit(wyrmTables, {
    slug: 'jade_dragon',
    star: 15,
    stats: DEFAULT_SHARED_STATS,
    spells: [{ slug: 'attack_aura', quality: 8, star: 26 }],
  });
  assert.deepEqual(
    unit.loadout.skills.map((skill) => [skill.battleSkillId, skill.level]),
    [
      [200, 15],
      [201, 15],
      // A UR spell's 26th star gives skill level 5.
      [308, 5],
    ],
  );
  assert.equal(unit.stats[PROPS.mainAttack], DEFAULT_SHARED_STATS.attack);
});

test('wyrmspells fit the slot of their type and reach the stars of their quality', () => {
  assert.deepEqual(
    wyrmspellsForSlot(wyrmTables, 1).map((spell) => spell.slug),
    ['attack_aura'],
  );
  assert.equal(wyrmspellStars(wyrmTables, 1).length, 6);
  assert.equal(wyrmspellStars(wyrmTables, 8).length, 30);
  assert.equal(wyrmspellStars(wyrmTables, 9).length, 36);
  // Unpicked quality and star run at the highest; a star past the quality's
  // reach falls back to it too.
  assert.deepEqual(
    resolveSpell(wyrmTables, {
      slug: 'attack_aura',
      quality: null,
      star: null,
    }),
    { quality: 8, star: 30 },
  );
  assert.deepEqual(
    resolveSpell(wyrmTables, { slug: 'attack_aura', quality: 1, star: 20 }),
    { quality: 1, star: 6 },
  );
  assert.equal(
    resolveSpell(wyrmTables, { slug: null, quality: null, star: null }),
    null,
  );
});

test("the wyrm's results name its skill and its wyrmspells", () => {
  const names = wyrmNames(
    wyrmTables,
    {
      slug: 'jade_dragon',
      star: 18,
      stats: DEFAULT_SHARED_STATS,
      spells: [{ slug: 'guard_aura', quality: 9, star: 36 }],
    },
    'Jade Dragon',
    'Wrath Domain',
    new Map([['guard_aura', 'Guard Aura']]),
  );
  assert.equal(names.name, 'Jade Dragon');
  assert.deepEqual(Object.fromEntries(names.skills), {
    200: 'Basic Attack',
    202: 'Wrath Domain (Wyrm skill)',
    309: 'Guard Aura (Wyrmspell)',
  });
  const result = {
    durationMs: 1000,
    endedAtMs: 1000,
    totalDamage: 10,
    units: [
      {
        id: 'jade_dragon',
        damage: 10,
        damageBySkill: { 202: 10 },
        castsBySkill: { 202: 1 },
      },
    ],
  };
  const [row] = summarize(
    result,
    wyrmTables,
    new Map(),
    new Map([['jade_dragon', names]]),
  );
  assert.equal(row.name, 'Jade Dragon');
  assert.equal(row.skills[0].label, 'Wrath Domain (Wyrm skill)');
});

test("the wyrm's stand-in stats are the team's average", () => {
  const stats = (attack, hp) => ({ ...DEFAULT_SHARED_STATS, attack, hp });
  assert.deepEqual(
    averageStats([stats(100, 1000), stats(300, 3000)]),
    stats(200, 2000),
  );
  assert.equal(averageStats([]), null);
});

test('damage so far adds up each second, ending at the total', () => {
  const result = {
    durationMs: 2500,
    endedAtMs: 2500,
    totalDamage: 60,
    hits: [
      { time: 0, unitId: 'a', battleSkillId: 1, damage: 5 },
      { time: 1000, unitId: 'a', battleSkillId: 1, damage: 10 },
      { time: 1001, unitId: 'b', battleSkillId: 2, damage: 20 },
      { time: 2500, unitId: 'a', battleSkillId: 1, damage: 25 },
    ],
  };
  assert.deepEqual(cumulativeDamage(result, 1000), [5, 15, 35, 60]);
});

test('a battle won early counts its damage over the time it lasted', () => {
  const result = {
    durationMs: 60000,
    endedAtMs: 2000,
    totalDamage: 30,
    units: [{ id: 'a', damage: 30, damageBySkill: {}, castsBySkill: {} }],
    hits: [
      { time: 500, unitId: 'a', battleSkillId: 1, damage: 10 },
      { time: 2000, unitId: 'a', battleSkillId: 1, damage: 20 },
    ],
  };
  assert.deepEqual(cumulativeDamage(result, 1000), [0, 10, 30]);
  assert.equal(summarize(result, tables, new Map())[0].dps, 15);
});

test('a run compares with the pinned one as a fraction, or not at all', () => {
  assert.equal(relativeChange(110, 100).toFixed(2), '0.10');
  assert.equal(relativeChange(90, 100).toFixed(2), '-0.10');
  assert.equal(relativeChange(90, undefined), null);
  assert.equal(relativeChange(90, 0), null);
});
