import assert from 'node:assert/strict';
import test from 'node:test';
import { simulate } from '../../src/features/simulator/engine.ts';
import {
  MAX_SKILL_LEVEL,
  maxSkillLevels,
  resolveCharacter,
  resolveWyrm,
  SKILL_TYPES,
  WYRM_SKILL_TYPE,
} from '../../src/features/simulator/loadout.ts';
import {
  indexBattleTables,
  loadBattleTables,
} from '../../src/features/simulator/tables.ts';

const GENERAL = 1;
const SKILL = 2;

const activeSkill = (id, overrides) => ({
  id,
  skill_type: GENERAL,
  attack_speed_flag: 1,
  conditions: '',
  cd_begin: [0],
  cd_duration: [0],
  cost: 0,
  cost_type: 0,
  cost_action: [],
  priority: 1,
  team_cd: 0,
  step_list: [],
  skilleffect_type: 1,
  ...overrides,
});

const action = (id, overrides) => ({
  id,
  action_type: 2,
  action_param: '',
  action_param_id: 1,
  action_param_limit: '',
  condition: '',
  other_param: 0,
  other_param2: -1,
  ...overrides,
});

/**
 * One character, "hero_ssr": a general attack (ASkill 10) of a 1000 ms swing
 * that hits at 500 ms for 50% of Attack as physical damage, through a shared
 * function standing in for the game's physical damage pipeline.
 */
function baseTables() {
  return {
    heroes: [
      {
        id: 1,
        slug: 'hero_ssr',
        AtkSpd: 1,
        GeneralAttack: [100],
        HeroSkill: 1,
        attack_radius: 1,
        JobDepartment: [104],
        JobRangeType: 1,
      },
      {
        id: 2,
        slug: null,
        AtkSpd: 1,
        GeneralAttack: [],
        HeroSkill: 2,
        attack_radius: 1,
        JobDepartment: [],
        JobRangeType: 2,
      },
    ],
    heroSkills: [
      {
        id: 11,
        BaseHero: 1,
        Star: 1,
        Skill: [],
        TalentSkill: 0,
        UltraSkill: 0,
      },
    ],
    battleSkills: [
      {
        id: 100,
        Skill_Type: SKILL_TYPES.generalAttack,
        askill_id: [10],
        pskill_id: [],
        ultraskill_id: -1,
      },
    ],
    activeSkills: [activeSkill(10, { step_list: [20] })],
    activeSkillItems: [
      { id: 20, duration: 1000, conditions: '', askill_factor_id: [30] },
    ],
    activeSkillFactors: [
      {
        id: 30,
        action: [40],
        delay_time: 500,
        exe_num_max: 1,
        loop_circle_time: 0,
        select_target: 0,
        exe_time: 1,
      },
    ],
    passiveSkills: [],
    passiveSkillFactors: [],
    actions: [action(40, { action_param: 'S.P_61*0.5', other_param: 1 })],
    conditions: [],
    selectTargets: [
      { id: 3, source: 3, select_num: 99 },
      { id: 27, source: 1, select_num: 99 },
      { id: 50, source: 50, select_num: 1 },
    ],
    filters: [],
    functions: [
      { id: 1, func: '(F_900011<=0?F_900011:0)' },
      { id: 900011, func: '($FUNC$)*(1+S.P_801/100)*(-1)' },
    ],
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
}

const passive = (id, overrides) => ({
  id,
  trigger_event: 30,
  trigger_limit_relation: [],
  trigger_limit_entity_detail_type: [],
  timer: 0,
  conditions: '',
  probability: [1],
  cd_time: [0],
  cd_time_begin: [0],
  pskill_factor: [],
  exe_num_max: -1,
  ...overrides,
});

/** A passive factor that runs `actions` on one of the event's units. */
const passiveFactor = (id, actions, point = 3) => ({
  id,
  action: actions,
  conditions: '',
  delay_time: 0,
  select_target: 27,
  select_target_point: point,
});

/** Give the general attack's battle skill passives, with their parts. */
function withPassives(raw, passives, factors, actions, conditions = []) {
  raw.battleSkills[0].pskill_id = passives.map((row) => row.id);
  raw.passiveSkills.push(...passives);
  raw.passiveSkillFactors.push(...factors);
  raw.actions.push(...actions);
  raw.conditions.push(
    ...conditions.map(([id, func]) => ({
      id,
      condition_type: 2,
      func,
      random_chance: '0',
    })),
  );
  return raw;
}

/** A physical hit of `formula`, through the stand-in damage function. */
const hitAction = (id, formula) =>
  action(id, { action_param: formula, other_param: 1 });

const projectile = (id, overrides) => ({
  id,
  logic_create: [],
  logic_trigger: [],
  logic_in: [],
  logic_out: [],
  logic_destroy: [],
  collide_target_filter: 1,
  prj_delay_duration: 0,
  prj_duration: [5000],
  prj_tags: [],
  ...overrides,
});

/** A projectile logic row that runs `actions` on the hit target once. */
const projectileLogic = (id, actions, overrides) => ({
  id,
  action: actions,
  exe_delay: 0,
  exe_loop_circle: 0,
  exe_loop_num_max: -1,
  exe_single_num_max: -1,
  select_target: 27,
  ...overrides,
});

const damages = (result) => result.hits.map((hit) => [hit.time, hit.damage]);

const HERO_STATS = { 1001: 1000, 1002: 10000, 28: 1 };
const DUMMY = { id: 'dummy', stats: { 1002: 1000000, 28: 1 } };

function run(raw, options = {}, stats = HERO_STATS) {
  const tables = indexBattleTables(raw);
  const loadout = resolveCharacter(tables, 'hero_ssr', 1, maxSkillLevels());
  return simulate(tables, [{ id: 'hero', stats, loadout }], DUMMY, {
    durationMs: 3000,
    ...options,
  });
}

test('general attacks swing on their item duration and deal damage through the shared function', () => {
  const result = run(baseTables());
  assert.deepEqual(
    result.hits.map((hit) => [hit.time, hit.damage]),
    [
      [500, 500],
      [1500, 500],
      [2500, 500],
    ],
  );
  assert.equal(result.totalDamage, 1500);
  assert.deepEqual(result.units[0].castsBySkill, { 100: 3 });
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('attack speed shortens general attacks', () => {
  const result = run(baseTables(), {}, { ...HERO_STATS, 151: 100 });
  assert.equal(result.hits.length, 6);
  assert.equal(result.hits[0].time, 250);
});

test('expected crit damage scales physical and magic hits', () => {
  const result = run(baseTables(), { critChance: 0.5, critDamage: 2 });
  assert.equal(result.hits[0].damage, 750);
});

test('skills cast by priority once off cooldown, then the general attack resumes', () => {
  const raw = baseTables();
  raw.battleSkills.push({
    id: 101,
    Skill_Type: SKILL_TYPES.ultimate,
    askill_id: [11],
    pskill_id: [],
    ultraskill_id: -1,
  });
  raw.heroSkills[0].Skill = [101];
  raw.activeSkills.push(
    activeSkill(11, {
      skill_type: SKILL,
      priority: 2,
      cd_begin: [1000],
      cd_duration: [10000],
      step_list: [21],
    }),
  );
  raw.activeSkillItems.push({
    id: 21,
    duration: 500,
    conditions: '',
    askill_factor_id: [31],
  });
  raw.activeSkillFactors.push({
    id: 31,
    action: [41],
    delay_time: 0,
    exe_num_max: 3,
    loop_circle_time: 100,
    select_target: 0,
  });
  raw.actions.push(
    action(41, {
      action_param: 'S.P_61*(1+(Lv-1)*0.5)',
      other_param: 1,
    }),
  );
  const result = run(raw);
  assert.deepEqual(result.units[0].castsBySkill, { 100: 3, 101: 1 });
  assert.deepEqual(
    result.hits
      .filter((hit) => hit.battleSkillId === 101)
      .map((hit) => [hit.time, hit.damage]),
    [
      [1000, 5000],
      [1100, 5000],
      [1200, 5000],
    ],
    'three hits of 100% Attack raised to level 9',
  );
  assert.deepEqual(
    result.hits
      .filter((hit) => hit.battleSkillId === 100)
      .map((hit) => hit.time),
    [500, 2000, 3000],
    'a hit landing exactly at the end of the fight counts',
  );
});

test('buff property mods last for the buff life and stack up to their cap', () => {
  const raw = baseTables();
  raw.activeSkillFactors[0].action = [42, 40];
  raw.actions.push(action(42, { action_type: 5, action_param_id: 60 }));
  raw.activeSkillFactors[0].select_target = 0;
  raw.buffs.push({
    id: 60,
    buff_tag: 7,
    buff_factor: [61],
    life_circle: [1500],
    overlay_type: 2,
    overlay_num_max: [2],
  });
  raw.buffFactors.push({
    id: 61,
    factor_type: 2,
    factor_param: '801;100',
    action: [],
    exe_begin_time: 0,
    exe_loop_circle: 0,
    exe_loop_num_max: 1,
  });
  // The buff goes on the attacker itself.
  raw.activeSkillFactors[0].action = [40];
  raw.activeSkillFactors.push({
    id: 32,
    action: [42],
    delay_time: 0,
    exe_num_max: 1,
    loop_circle_time: 0,
    select_target: 3,
  });
  raw.activeSkillItems[0].askill_factor_id = [32, 30];
  const result = run(raw);
  assert.deepEqual(
    result.hits.map((hit) => hit.damage),
    [1000, 1500, 1500],
    '+100% damage, then two stacks of it',
  );
});

test('conditions gate actions', () => {
  const raw = baseTables();
  raw.actions[0].condition = '70&&71';
  raw.conditions.push(
    { id: 70, condition_type: 2, func: 'T.P_2>=1000000', random_chance: '0' },
    { id: 71, condition_type: 2, func: 'S.P_61>1000', random_chance: '0' },
  );
  assert.equal(run(raw).totalDamage, 0);
  raw.actions[0].condition = '70||71';
  assert.equal(run(raw).totalDamage, 1500);
});

test('skill conditions choose between general attack variants', () => {
  const raw = baseTables();
  raw.battleSkills[0].askill_id = [12, 10];
  raw.activeSkills.push(activeSkill(12, { conditions: '72', step_list: [20] }));
  raw.conditions.push({
    id: 72,
    condition_type: 2,
    func: 'S.Buff_N_60>=1',
    random_chance: '0',
  });
  const result = run(raw);
  assert.equal(result.hits.length, 3);
  assert.deepEqual(result.errors, []);
});

test('value limits cap Max HP based damage', () => {
  const raw = baseTables();
  raw.actions[0].action_param = 'T.P_2*0.03';
  raw.actions[0].action_param_limit = 'S.P_61*(1)';
  const result = run(raw);
  assert.deepEqual(
    result.hits.map((hit) => hit.damage),
    [1000, 1000, 1000],
    "the dummy stays at full HP and the cap is 100% of the attacker's Attack",
  );
});

test('a skill step runs only when its conditions hold as it begins', () => {
  const raw = baseTables();
  // After the swing, a step marks the caster with buff 60. The next step needs
  // twice the caster's Attack and is skipped, taking no time; the last needs
  // the mark and swings for 2000.
  raw.activeSkills[0].step_list = [20, 23, 21, 22];
  raw.activeSkillItems.push(
    { id: 23, duration: 0, conditions: '', askill_factor_id: [32] },
    { id: 21, duration: 1000, conditions: '57', askill_factor_id: [30] },
    { id: 22, duration: 1000, conditions: '58', askill_factor_id: [31] },
  );
  raw.activeSkillFactors.push(
    { ...raw.activeSkillFactors[0], id: 31, action: [41] },
    {
      ...raw.activeSkillFactors[0],
      id: 32,
      action: [42],
      delay_time: 0,
      select_target: 3,
    },
  );
  raw.actions.push(
    hitAction(41, 'S.P_61*2'),
    action(42, { action_type: 5, action_param_id: 60 }),
  );
  raw.buffs.push({
    id: 60,
    buff_tag: 1,
    gain_debuff: 2,
    buff_factor: [],
    life_circle: [0],
    overlay_type: 1,
    overlay_num_max: [1],
    dispel_power: 0,
  });
  raw.conditions.push(
    { id: 57, condition_type: 2, func: 'S.P_61>=2000', random_chance: '0' },
    { id: 58, condition_type: 2, func: 'S.Buff_N_60>=1', random_chance: '0' },
  );
  const result = run(raw, { durationMs: 2000 });
  assert.deepEqual(damages(result), [
    [500, 500],
    [1500, 2000],
  ]);
  assert.deepEqual(result.errors, []);
});

test('projectiles run their trigger logic on the target', () => {
  const raw = baseTables();
  raw.actions[0] = action(40, { action_type: 7, action_param_id: 80 });
  raw.actions.push(action(43, { action_param: 'S.P_61*0.2', other_param: 1 }));
  raw.projectiles.push(projectile(80, { logic_trigger: [81] }));
  raw.projectileLogic.push(projectileLogic(81, [43]));
  assert.equal(run(raw).totalDamage, 600);
});

test('projectiles stay on the field, and field selections act on them', () => {
  const raw = baseTables();
  // Each attack leaves a Fissure (tag 973) that hits every 1000 ms; 100 ms
  // before the next, the oldest Fissure explodes and is destroyed.
  raw.actions[0] = action(40, { action_type: 7, action_param_id: 80 });
  raw.actions.push(
    hitAction(43, 'S.P_61*0.1'),
    action(44, { action_type: 7, action_param_id: 82 }),
    action(45, { action_type: 8, action_param_id: 0 }),
    hitAction(46, 'S.P_61*2'),
    hitAction(47, 'S.P_61*0.01'),
  );
  raw.projectiles.push(
    projectile(80, {
      logic_create: [81],
      logic_destroy: [84],
      prj_duration: [9000000],
      prj_tags: [973],
    }),
    projectile(82, { logic_create: [83], prj_duration: [100] }),
  );
  raw.projectileLogic.push(
    projectileLogic(81, [43], { exe_loop_circle: 1000 }),
    projectileLogic(83, [46]),
    projectileLogic(84, [47]),
  );
  raw.filters.push({
    id: 5,
    iff: '1,2',
    type_id: '',
    prop_func: 'T.Prj_T_973>=1',
  });
  raw.selectTargets.push({ id: 52, source: 20, select_num: 1, filter: 5 });
  raw.activeSkillItems[0].askill_factor_id = [31, 30];
  raw.activeSkillFactors.push({
    id: 31,
    action: [44, 45],
    delay_time: 400,
    exe_num_max: 1,
    loop_circle_time: 0,
    select_target: 52,
    exe_time: 1,
  });
  const result = run(raw);
  assert.deepEqual(damages(result), [
    [500, 100],
    [1400, 2000],
    [1400, 10],
    [1500, 100],
    [2400, 2000],
    [2400, 10],
    [2500, 100],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test("a projectile's area covers the units its filter lets in until it runs out", () => {
  const raw = baseTables();
  raw.actions[0] = action(40, { action_type: 7, action_param_id: 90 });
  raw.actions.push(hitAction(43, 'S.P_61*0.1'), hitAction(47, 'S.P_61*0.001'));
  raw.filters.push({ id: 14, iff: '4', type_id: '', prop_func: '' });
  raw.projectiles.push(
    projectile(90, {
      logic_in: [91],
      logic_out: [92],
      collide_target_filter: 14,
      prj_duration: [1200],
    }),
  );
  raw.projectileLogic.push(
    // Every 400 ms, but at most twice for each unit.
    projectileLogic(91, [43], {
      exe_loop_circle: 400,
      exe_single_num_max: 2,
    }),
    projectileLogic(92, [47]),
  );
  const result = run(raw);
  assert.deepEqual(damages(result), [
    [500, 100],
    [900, 100],
    [1500, 100],
    [1700, 1],
    [1900, 100],
    [2500, 100],
    [2700, 1],
    [2900, 100],
  ]);
  assert.deepEqual(result.errors, []);
});

test('buffs on the enemy run timed actions credited to the caster, with S as the caster', () => {
  const raw = baseTables();
  raw.actions[0] = action(40, { action_type: 5, action_param_id: 62 });
  raw.actions.push(action(44, { action_param: 'S.P_61*0.1', other_param: 1 }));
  raw.buffs.push({
    id: 62,
    buff_tag: 9,
    buff_factor: [63],
    life_circle: [10000],
    overlay_type: 1,
    overlay_num_max: [1],
  });
  raw.buffFactors.push({
    id: 63,
    factor_type: 1,
    factor_param: '',
    action: [44],
    exe_begin_time: 100,
    exe_loop_circle: 1000,
    exe_loop_num_max: 2,
    select_target: 0,
  });
  const result = run(raw);
  assert.deepEqual(
    result.hits.map((hit) => [hit.time, hit.damage]),
    [
      [600, 100],
      [1600, 100],
    ],
    'refreshing the buff does not restart its ticks',
  );
});

test('what the engine cannot run is counted, not guessed', () => {
  const raw = baseTables();
  raw.activeSkillFactors[0].action = [45, 40];
  raw.actions.push(action(45, { action_type: 99 }));
  raw.activeSkillFactors[0].select_target = 50;
  const result = run(raw);
  assert.equal(result.totalDamage, 0);
  assert.deepEqual(result.unsupported, { 'target source 50': 3 });
  raw.activeSkillFactors[0].select_target = 0;
  assert.deepEqual(run(raw).unsupported, { 'action type 99': 3 });
});

test('broken references are reported as errors', () => {
  const raw = baseTables();
  raw.activeSkillFactors[0].action = [999];
  assert.deepEqual(run(raw).errors, ['Action 999 is missing']);
});

test('characters resolve to their skills at a star, with levels clamped', () => {
  const raw = baseTables();
  raw.heroSkills.push({
    id: 12,
    BaseHero: 1,
    Star: 6,
    Skill: [],
    TalentSkill: 101,
    UltraSkill: 0,
  });
  raw.battleSkills.push({
    id: 101,
    Skill_Type: SKILL_TYPES.talent,
    askill_id: [],
    pskill_id: [0, 5],
    ultraskill_id: 13,
  });
  const tables = indexBattleTables(raw);
  const low = resolveCharacter(tables, 'hero_ssr', 5);
  assert.deepEqual(
    low.skills.map((skill) => skill.battleSkillId),
    [100],
  );
  const high = resolveCharacter(tables, 'hero_ssr', 6, {
    [SKILL_TYPES.talent]: 20,
  });
  assert.deepEqual(high.skills[1], {
    battleSkillId: 101,
    skillType: SKILL_TYPES.talent,
    level: MAX_SKILL_LEVEL,
    activeSkillIds: [13],
    passiveSkillIds: [5],
  });
  assert.equal(high.skills[0].level, 1);
  assert.throws(() => resolveCharacter(tables, 'nobody', 6), /No battle data/);
  assert.throws(() => resolveCharacter(tables, 'hero_ssr', 0), /no skills/);
});

test('tables load by path and reject repeated ids or non-row data', async () => {
  const raw = baseTables();
  const files = {
    'heroes.json': raw.heroes,
    'heroes-skill.json': raw.heroSkills,
    'battle-skill.json': raw.battleSkills,
    'a-skill.json': raw.activeSkills,
    'a-skill-item.json': raw.activeSkillItems,
    'a-skill-factor.json': raw.activeSkillFactors,
    'p-skill.json': raw.passiveSkills,
    'p-skill-factor.json': raw.passiveSkillFactors,
    'universal-action.json': raw.actions,
    'universal-condition.json': raw.conditions,
    'universal-select-target.json': raw.selectTargets,
    'universal-filter.json': raw.filters,
    'universal-function.json': raw.functions,
    'buff.json': raw.buffs,
    'buff-factor.json': raw.buffFactors,
    'buff-trigger.json': raw.buffTriggers,
    'buff-halo.json': raw.buffHalos,
    'buff-halo-logic.json': raw.buffHaloLogic,
    'projectile.json': raw.projectiles,
    'projectile-logic.json': raw.projectileLogic,
    'prop.json': raw.props,
    'minion.json': raw.minions,
    'minion-attr.json': raw.minionAttrs,
    'ultra-skill.json': raw.ultraSkills,
    'universal-move.json': raw.moves,
    'universal-attack-state.json': raw.attackStates,
    'universal-transformation.json': raw.transformations,
    'myths.json': raw.myths,
    'myths-skill.json': raw.mythSkills,
    'myth-magic.json': raw.wyrmspells,
    'myth-magic-star.json': raw.wyrmspellStars,
    'myth-skill-slot.json': raw.wyrmspellSlots,
    'a-skill-strategy.json': raw.skillStrategies,
  };
  const requested = [];
  const tables = await loadBattleTables(async (path) => {
    requested.push(path);
    return files[path.replace('data/global/battle/', '')];
  });
  assert.equal(tables.heroes.get(1).slug, 'hero_ssr');
  assert.equal(requested.length, Object.keys(files).length);
  assert.ok(requested.every((path) => path.startsWith('data/global/battle/')));

  await assert.rejects(
    loadBattleTables(async (path) =>
      path.endsWith('prop.json') ? { rows: [] } : [],
    ),
    /prop\.json is not an array of rows/,
  );
  assert.throws(
    () => indexBattleTables({ ...raw, props: [{ id: 1 }, { id: 1 }] }),
    /prop\.json repeats id 1/,
  );
});

test('passives after a hit see what it was and do not set themselves off', () => {
  // D1 is the target's HP before the hit, so D1-P3.P_1 is the damage dealt.
  const raw = withPassives(
    baseTables(),
    [
      passive(60, {
        trigger_event: 8,
        trigger_limit_relation: [1],
        conditions: '61',
        pskill_factor: [70],
      }),
    ],
    [passiveFactor(70, [41])],
    [hitAction(41, '(D1-P3.P_1)*0.2')],
    [[61, 'D2!=4&&D3%4>=2&&D4!=11&&D6==1']],
  );
  const result = run(raw);
  assert.deepEqual(damages(result), [
    [500, 500],
    [500, 100],
    [1500, 500],
    [1500, 100],
    [2500, 500],
    [2500, 100],
  ]);
  assert.deepEqual(result.unsupported, {});
});

test('passives before a hit raise stats for that hit alone', () => {
  const raw = withPassives(
    baseTables(),
    [
      passive(60, {
        trigger_event: 6,
        conditions: '62',
        pskill_factor: [70],
        exe_num_max: 1,
      }),
      passive(62, { pskill_factor: [72] }),
      // Checks between hits that the raised stat is gone again.
      passive(69, { trigger_event: 16, conditions: '61', pskill_factor: [73] }),
    ],
    [
      passiveFactor(70, [41, 42], 2),
      passiveFactor(72, [41], 1),
      passiveFactor(73, [43]),
    ],
    [
      action(41, {
        action_type: 28,
        action_param_id: 801,
        action_param: '100',
      }),
      action(42, { action_type: 28, action_param_id: 996, action_param: '50' }),
      hitAction(43, '3'),
    ],
    [
      [61, 'S.P_801==0'],
      [62, 'D4==9'],
    ],
  );
  const result = run(raw);
  assert.deepEqual(damages(result), [
    [0, 3],
    [500, 1050],
    [1000, 3],
    [1500, 500],
    [2000, 3],
    [2500, 500],
  ]);
  assert.deepEqual(result.unsupported, {
    'stat raised outside an HP change': 1,
  });
});

test('passive cooldowns, chances and relations limit when they fire', () => {
  const extraHit = (id, overrides) =>
    passive(id, {
      trigger_event: 8,
      conditions: '61',
      pskill_factor: [70],
      ...overrides,
    });
  const raw = withPassives(
    baseTables(),
    [
      extraHit(60, { cd_time: [1500] }),
      extraHit(63, { probability: [0] }),
      extraHit(64, { trigger_limit_relation: [2] }),
    ],
    [passiveFactor(70, [41])],
    [hitAction(41, '7')],
    [[61, 'D4!=11']],
  );
  assert.deepEqual(damages(run(raw)), [
    [500, 500],
    [500, 7],
    [1500, 500],
    [2500, 500],
    [2500, 7],
  ]);
});

test('casts, buffs and timers trigger passives', () => {
  const raw = withPassives(
    baseTables(),
    [
      passive(60, { trigger_event: 16, conditions: '61', pskill_factor: [70] }),
      passive(65, { trigger_event: 25, conditions: '62', pskill_factor: [71] }),
      passive(66, { trigger_event: 26, conditions: '63', pskill_factor: [72] }),
      passive(67, {
        trigger_event: 24,
        timer: 1000,
        exe_num_max: 1,
        pskill_factor: [73],
      }),
      passive(68, { trigger_event: 27 }),
      passive(69, { trigger_event: 99 }),
    ],
    [
      passiveFactor(70, [41]),
      passiveFactor(71, [42], 1),
      passiveFactor(72, [43], 1),
      { ...passiveFactor(73, [44]), select_target: 50, select_target_point: 0 },
    ],
    [
      hitAction(41, '3'),
      hitAction(42, '7'),
      hitAction(43, '11'),
      hitAction(44, '13'),
      action(45, { action_type: 5, action_param_id: 90 }),
    ],
    [
      [61, 'D2==10&&D3==1&&P1==S'],
      [62, 'D1==90&&D2==7&&D4==3&&P2==S&&P1.IFF_S==4'],
      [63, 'D1==90'],
    ],
  );
  raw.activeSkillFactors[0].action = [40, 45];
  raw.buffs.push({
    id: 90,
    buff_tag: 7,
    gain_debuff: 3,
    buff_factor: [],
    life_circle: [800],
    overlay_type: 1,
    overlay_num_max: [1],
  });
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  raw.passiveSkillFactors[3].select_target = 51;
  const result = run(raw);
  const count = (amount) =>
    result.hits.filter((hit) => hit.damage === amount).map((hit) => hit.time);
  assert.deepEqual(count(3), [0, 1000, 2000]);
  assert.deepEqual(count(7), [500, 1500, 2500]);
  // The buff gained at 500 runs out at 1300, before it is gained again.
  assert.deepEqual(count(11), [1300, 2300]);
  assert.deepEqual(count(13), [1000]);
  // Fatal damage never happens here, by design; trigger 99 is unknown.
  assert.deepEqual(result.unsupported, { 'passive trigger 99': 1 });
  assert.deepEqual(result.outOfScope, { 'fatal damage': 1 });
});

test('casting pays its cost actions, spending or removing buffs', () => {
  const raw = withPassives(
    baseTables(),
    [
      passive(60, { pskill_factor: [70] }),
      passive(61, { trigger_event: 26, conditions: '64', pskill_factor: [71] }),
    ],
    [
      { ...passiveFactor(70, [45, 45, 46]), select_target: 3 },
      { ...passiveFactor(71, [42]), select_target: 51 },
    ],
    [
      hitAction(41, '17'),
      hitAction(42, '19'),
      action(45, { action_type: 5, action_param_id: 91 }),
      action(46, { action_type: 5, action_param_id: 92 }),
      action(47, { action_type: 30, action_param_id: 91, other_param: 1 }),
      action(48, { action_type: 6, action_param_id: 92 }),
    ],
    [
      [63, 'S.Buff_N_91>=1'],
      [64, 'D1==91||D1==92'],
    ],
  );
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const stacking = (id, overlayType) => ({
    id,
    buff_tag: 1,
    gain_debuff: 2,
    buff_factor: [],
    life_circle: [0],
    overlay_type: overlayType,
    overlay_num_max: [9],
  });
  raw.buffs.push(stacking(91, 2), stacking(92, 1));
  raw.battleSkills.push({
    id: 101,
    Skill_Type: SKILL_TYPES.ultimate,
    askill_id: [11],
    pskill_id: [],
    ultraskill_id: -1,
  });
  raw.heroSkills[0].Skill = [101];
  // Castable while a stack of buff 91 is left, with no cooldown: only spending
  // a stack on each cast stops it.
  raw.activeSkills.push(
    activeSkill(11, {
      skill_type: SKILL,
      priority: 2,
      conditions: '63',
      cost_action: [47, 48],
      step_list: [21],
    }),
  );
  raw.activeSkillItems.push({
    id: 21,
    duration: 500,
    conditions: '',
    askill_factor_id: [31],
  });
  raw.activeSkillFactors.push({
    id: 31,
    action: [41],
    delay_time: 0,
    exe_num_max: 1,
    loop_circle_time: 0,
    select_target: 0,
  });
  const result = run(raw);
  assert.deepEqual(result.units[0].castsBySkill, { 100: 2, 101: 2 });
  assert.deepEqual(damages(result), [
    [0, 19],
    [0, 17],
    [500, 19],
    [500, 17],
    [1500, 500],
    [2500, 500],
  ]);
});

test('target filters narrow candidates by side, kind and condition', () => {
  /** The general attack hits "enemies" through a filter with these columns. */
  const filtered = (columns) => {
    const raw = baseTables();
    raw.selectTargets.push({ id: 52, source: 10, select_num: 1, filter: 7 });
    raw.filters.push({
      id: 7,
      iff: '4',
      type_id: '1',
      prop_func: '',
      ...columns,
    });
    raw.activeSkillFactors[0].select_target = 52;
    return run(raw);
  };
  const hitCount = (columns) => filtered(columns).hits.length;
  assert.equal(hitCount({}), 3);
  assert.equal(hitCount({ iff: '' }), 3);
  assert.equal(hitCount({ iff: '1,2' }), 0);
  assert.equal(hitCount({ type_id: '' }), 3);
  assert.equal(hitCount({ type_id: '2,4' }), 0);
  assert.equal(hitCount({ prop_func: 'T.P_2>=1000000&&S.P_61==1000' }), 3);
  assert.equal(hitCount({ prop_func: 'T.P_2>1000000' }), 0);
  // The dummy belongs to no faction and has no range type; the melee hero
  // (`JobRangeType` 1) does.
  assert.equal(hitCount({ prop_func: 'CampHad_T_101' }), 0);
  assert.equal(hitCount({ prop_func: 'T.P_39==0&&S.P_39==1' }), 3);
  // A condition the engine can't read keeps the candidate and is counted.
  const unknown = filtered({ prop_func: 'Mystery_T_39>0' });
  assert.equal(unknown.hits.length, 3);
  assert.deepEqual(unknown.unsupported, {
    'formula name Mystery_T_N': 3,
  });
});

test('ally filters tell the selecting unit from its allies', () => {
  const withAllyFilter = (iff) => {
    const raw = withPassives(
      baseTables(),
      [passive(60, { pskill_factor: [70] })],
      [{ ...passiveFactor(70, [45]), select_target: 53 }],
      [action(45, { action_type: 5, action_param_id: 94 })],
    );
    raw.selectTargets.push({ id: 53, source: 8, select_num: 99, filter: 8 });
    raw.filters.push({ id: 8, iff, type_id: '1', prop_func: '' });
    raw.buffs.push({
      id: 94,
      buff_tag: 1,
      gain_debuff: 2,
      buff_factor: [95],
      life_circle: [0],
      overlay_type: 1,
      overlay_num_max: [1],
    });
    raw.buffFactors.push({
      id: 95,
      factor_type: 2,
      factor_param: '801;100',
      action: [],
      exe_begin_time: 0,
      exe_loop_circle: 0,
      exe_loop_num_max: 0,
    });
    return run(raw).hits[0].damage;
  };
  assert.equal(withAllyFilter('1,2'), 1000);
  assert.equal(withAllyFilter('2'), 500);
});

test('a missing target filter is an error', () => {
  const raw = baseTables();
  raw.selectTargets.push({ id: 52, source: 10, select_num: 1, filter: 99 });
  raw.activeSkillFactors[0].select_target = 52;
  const result = run(raw);
  assert.equal(result.totalDamage, 0);
  assert.deepEqual(result.errors, ['Target filter 99 is missing']);
});

/**
 * The hero with summon 500, which swings the hero's general attack (ASkill 10
 * as battle skill 101) with 20% of the hero's Attack at level 9, for 1800 ms.
 * `summonAt` names where the summon action runs: at the fight's start or on
 * every general attack.
 */
function withSummon(summonAt, minion = {}, extraPassives = []) {
  const raw = baseTables();
  raw.battleSkills.push({
    id: 101,
    Skill_Type: SKILL_TYPES.generalAttack,
    askill_id: [10],
    pskill_id: [],
    ultraskill_id: -1,
  });
  raw.minions.push({
    id: 500,
    AtkSpd: 1,
    attr: [],
    birth_duration: 0,
    buff_ids: [94],
    buff_levels: [1],
    buff_overlays: [1],
    inherit_props: [31],
    limit_num: 1,
    live_duration: [1800],
    replace_type: 2,
    skills: [101],
    ...minion,
  });
  raw.minionAttrs.push({
    id: 31,
    prop: 1001,
    inherit_prop_percents: [0.1, 0.2],
  });
  raw.buffs.push({
    id: 94,
    buff_tag: 37,
    gain_debuff: 2,
    buff_factor: [],
    life_circle: [0],
    overlay_type: 1,
    overlay_num_max: [1],
  });
  raw.actions.push(action(45, { action_type: 9, action_param_id: 500 }));
  if (summonAt === 'attack') raw.activeSkillFactors[0].action.push(45);
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const passives = [...extraPassives];
  if (summonAt === 'start') {
    passives.push(passive(60, { pskill_factor: [70] }));
    raw.passiveSkillFactors.push({
      ...passiveFactor(70, [45]),
      select_target: 3,
    });
  }
  return withPassives(raw, passives, [], []);
}

/**
 * A passive of the hero that hits the dummy for `damage` on `trigger`, if
 * `condition` (a formula) holds.
 */
function hitOn(id, trigger, damage, overrides = {}, condition = '') {
  return {
    row: passive(id, {
      trigger_event: trigger,
      pskill_factor: [id],
      conditions: condition ? String(id) : '',
      ...overrides,
    }),
    condition: condition && {
      id,
      condition_type: 2,
      func: condition,
      random_chance: '0',
    },
    factor: { ...passiveFactor(id, [id]), select_target: 51 },
    action: hitAction(id, String(damage)),
  };
}

function runWithHits(raw, hitters, stats) {
  raw.battleSkills[0].pskill_id.push(...hitters.map((h) => h.row.id));
  raw.passiveSkills.push(...hitters.map((h) => h.row));
  raw.passiveSkillFactors.push(...hitters.map((h) => h.factor));
  raw.actions.push(...hitters.map((h) => h.action));
  raw.conditions.push(...hitters.flatMap((h) => h.condition || []));
  return run(raw, {}, stats);
}

test("summons fight with a share of their summoner's stats until their time runs out", () => {
  const result = run(withSummon('start'));
  assert.deepEqual(damages(result), [
    [500, 100],
    [500, 500],
    [1500, 100],
    [1500, 500],
    [2500, 500],
  ]);
  // Their damage counts for the summoner, under the skill that summoned them.
  assert.ok(result.hits.every((hit) => hit.unitId === 'hero'));
  assert.deepEqual(result.units[0].damageBySkill, { 100: 1700 });
  assert.deepEqual(result.units[0].castsBySkill, { 100: 3 });
  assert.deepEqual(result.errors, []);
  // Stats it has no share of come over whole: here +100% Bonus Damage.
  const boosted = run(withSummon('start'), {}, { ...HERO_STATS, 801: 100 });
  assert.deepEqual(damages(boosted).slice(0, 2), [
    [500, 200],
    [500, 1000],
  ]);
});

test('summoning and leaving fire their triggers for the right units', () => {
  const result = runWithHits(withSummon('start'), [
    hitOn(61, 33, 33, { trigger_limit_relation: [2] }, 'P2==S'),
    hitOn(62, 3, 3, {
      trigger_limit_relation: [2],
      trigger_limit_entity_detail_type: [8],
    }),
    hitOn(
      63,
      34,
      34,
      { trigger_limit_relation: [2] },
      'P1.Buff_T_37>=1&&P1.P_34==4',
    ),
    // Only a Luminary leaving fires this, and only summons leave here.
    hitOn(64, 34, 1000, { trigger_limit_entity_detail_type: [5] }),
    // The summon enters with its starting buff.
    hitOn(65, 36, 36, { trigger_limit_relation: [2] }, 'P1.Buff_T_37>=1'),
  ]);
  const passiveHits = damages(result).filter(([, damage]) => damage < 100);
  assert.deepEqual(passiveHits, [
    [0, 33],
    [0, 36],
    [1800, 3],
    [1800, 34],
  ]);
  assert.deepEqual(result.errors, []);
});

test("past its limit a summon replaces the oldest or isn't summoned", () => {
  const counts = (replaceType) => {
    const raw = withSummon('attack', {
      replace_type: replaceType,
      live_duration: [0],
      skills: [],
    });
    const result = runWithHits(raw, [
      hitOn(61, 33, 33, { trigger_limit_relation: [2] }),
      hitOn(63, 34, 34, { trigger_limit_relation: [2] }),
    ]);
    const count = (damage) =>
      result.hits.filter((hit) => hit.damage === damage).length;
    return [count(33), count(34)];
  };
  assert.deepEqual(counts(2), [3, 2]);
  assert.deepEqual(counts(1), [1, 0]);
});

test('a missing summon is an error', () => {
  const raw = withSummon('start');
  raw.minions = [];
  const result = run(raw);
  assert.equal(result.totalDamage, 1500);
  assert.deepEqual(result.errors, ['Summon 500 is missing']);
});

test('a defeat action ends a summon and is reported against the dummy', () => {
  const raw = withSummon('start');
  // The summon swings its own attack (ASkill 13), which hits at 500 ms and
  // defeats the summon itself at 600 ms; the hero's attack tries to defeat
  // the dummy.
  raw.battleSkills[1].askill_id = [13];
  raw.activeSkills.push(activeSkill(13, { step_list: [21] }));
  raw.activeSkillItems.push({
    id: 21,
    duration: 1000,
    conditions: '',
    askill_factor_id: [30, 31],
  });
  raw.activeSkillFactors.push({
    id: 31,
    action: [47],
    delay_time: 600,
    exe_num_max: 1,
    loop_circle_time: 0,
    select_target: 3,
  });
  raw.activeSkills[0].step_list = [22];
  raw.activeSkillItems.push({
    id: 22,
    duration: 1000,
    conditions: '',
    askill_factor_id: [32],
  });
  raw.activeSkillFactors.push({
    ...raw.activeSkillFactors[0],
    id: 32,
    action: [40, 48],
  });
  raw.actions.push(
    action(47, { action_type: 35 }),
    action(48, { action_type: 35 }),
  );
  const result = runWithHits(raw, [
    hitOn(63, 34, 34, { trigger_limit_relation: [2] }),
  ]);
  assert.deepEqual(damages(result), [
    [500, 100],
    [500, 500],
    [600, 34],
    [1500, 500],
    [2500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.outOfScope, { 'defeating a Luminary': 3 });
});

test('units hear of HP changes they take, and their HP ratio follows', () => {
  // At the start the hero hits itself for 6000 of its 10000 HP.
  const raw = withPassives(
    baseTables(),
    [passive(70, { pskill_factor: [70] })],
    [{ ...passiveFactor(70, [80]), select_target: 3 }],
    [hitAction(80, '6000')],
  );
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const result = runWithHits(raw, [
    hitOn(62, 10, 10, { trigger_limit_relation: [1] }, 'D1<0'),
    hitOn(61, 11, 11, { trigger_limit_relation: [1] }, 'P1.P_3<=0.5&&P3==S'),
    // The dummy takes the hero's attacks; it stays at full HP.
    hitOn(63, 11, 7, { trigger_limit_relation: [4] }, 'P3==S&&D4==9'),
    hitOn(64, 11, 1000, { trigger_limit_relation: [4] }, 'P1.P_3<1'),
  ]);
  assert.deepEqual(damages(result), [
    [0, 10],
    [0, 11],
    [500, 500],
    [500, 7],
    [1500, 500],
    [1500, 7],
    [2500, 500],
    [2500, 7],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('HP stops at 0, and a Luminary falling there is reported', () => {
  // The hero hits itself for twice its Max HP, then attacks for more the more
  // HP it has (`1+S.P_3`): at 0 HP, not -100%, its hits stay at 50% of Attack.
  const raw = withPassives(
    baseTables(),
    [passive(70, { pskill_factor: [70] })],
    [{ ...passiveFactor(70, [80]), select_target: 3 }],
    [hitAction(80, '20000')],
  );
  raw.actions[0].action_param = 'S.P_61*0.5*(1+S.P_3)';
  const result = run(raw);
  assert.deepEqual(damages(result), [
    [500, 500],
    [1500, 500],
    [2500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.outOfScope, { 'defeating a Luminary': 1 });
});

test('heals restore HP without counting as damage', () => {
  // At the start the hero hits itself for 6000 of its 10000 HP, then heals
  // 3000 through the game's healing function, to 7000.
  const raw = withPassives(
    baseTables(),
    [passive(70, { pskill_factor: [70] })],
    [{ ...passiveFactor(70, [80, 81]), select_target: 3 }],
    [
      hitAction(80, '6000'),
      action(81, { action_param: '3000', other_param: 4 }),
    ],
  );
  raw.functions.push(
    { id: 4, func: 'F_900041>=0?F_900041:0' },
    {
      id: 900041,
      func: '((F_900040>=1?F_900040:1)*(1+T.P_701/100)+T.P_702)',
    },
    { id: 900040, func: '(($FUNC$)*(1+S.P_703/100)+S.P_704)' },
  );
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const result = runWithHits(raw, [
    hitOn(
      61,
      11,
      4,
      { trigger_limit_relation: [1] },
      'D2==4&&D1==3000&&P1.P_3==0.7',
    ),
  ]);
  assert.deepEqual(damages(result).slice(0, 2), [
    [0, 4],
    [500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
});

test('HP taken outright, moves and the caster R', () => {
  const raw = baseTables();
  raw.functions.push({ id: 6, func: '(($FUNC$)>0?($FUNC$)*(-1):0)' });
  // The general attack also takes 1% of the dummy's Max HP outright (not
  // raised by the hero's Bonus Damage), moves the hero, and hits through `R`.
  raw.actions.push(
    action(41, { action_param: 'T.P_2*0.01', other_param: 6 }),
    action(42, { action_type: 16, action_param_id: 9 }),
    action(43, { action_param: 'R.P_61*0.1', other_param: 1 }),
  );
  raw.activeSkillFactors[0].action.push(41, 42, 43);
  const result = run(raw, {}, { ...HERO_STATS, 801: 100 });
  assert.deepEqual(damages(result).slice(0, 3), [
    [500, 1000],
    [500, 10000],
    [500, 200],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

const buff = (id, gainDebuff, factors = [], extra = {}) => ({
  id,
  buff_tag: 0,
  dispel_power: 0,
  record_id: 0,
  jump_full_target_buffid: -1,
  jump_over_target_buffid: -1,
  gain_debuff: gainDebuff,
  buff_factor: factors,
  life_circle: [0],
  overlay_type: 1,
  overlay_num_max: [1],
  ...extra,
});

const buffFactor = (id, type, param) => ({
  id,
  factor_type: type,
  factor_param: param,
  action: [],
  exe_begin_time: 0,
  exe_loop_circle: 0,
  exe_loop_num_max: 1,
  select_target: 0,
});

/**
 * At the start of the fight the hero runs `onSelf` on itself, then `onDummy`
 * on the dummy: each a buff id to grant or an action.
 */
function withStartBuffs(raw, onSelf, onDummy) {
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const toAction = (entry, id) =>
    typeof entry === 'number'
      ? action(id, { action_type: 5, action_param_id: entry })
      : { ...entry, id };
  return withPassives(
    raw,
    [passive(70, { pskill_factor: [70, 71] })],
    [
      {
        ...passiveFactor(
          70,
          onSelf.map((_, i) => 80 + i),
        ),
        select_target: 3,
      },
      {
        ...passiveFactor(
          71,
          onDummy.map((_, i) => 90 + i),
        ),
        select_target: 51,
      },
    ],
    [
      ...onSelf.map((entry, i) => toAction(entry, 80 + i)),
      ...onDummy.map((entry, i) => toAction(entry, 90 + i)),
    ],
  );
}

test('buffs are counted by class, and stat changes follow them', () => {
  const raw = baseTables();
  raw.buffs.push(
    buff(60, 5, [61]),
    buff(62, 2, [63]),
    buff(65, 6),
    buff(66, 1),
    buff(67, 8),
  );
  raw.buffFactors.push(buffFactor(61, 17, '801;100'), buffFactor(63, 16, '64'));
  // +50% damage for each buff on the holder; reading its own stat counts the
  // rest of it only.
  raw.buffTriggers.push({
    id: 64,
    prop_id: 801,
    formula: 'S.P_10001*50+S.P_801*0',
  });
  raw.actions.push(
    hitAction(41, 'T.Buff_P_10002*100+T.P_10003*10+T.Buff_P_10010*1000'),
  );
  raw.activeSkillFactors[0].action.push(41);
  const result = run(withStartBuffs(raw, [60, 62], [65, 66, 67]));
  // 100% + 2 buffs x 50% = +200% damage.
  assert.deepEqual(damages(result).slice(0, 2), [
    [500, 1500],
    [500, (2 * 100 + 10 + 1000) * 3],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('shields add to the shield stat, absorb HP loss and break', () => {
  const raw = baseTables();
  raw.functions.push({
    id: 5,
    func: '($FUNC$)*(C.P_722/100+1)+C.P_723',
  });
  raw.buffs.push(buff(72, 2, [73]));
  raw.buffFactors.push(buffFactor(73, 12, 'C.P_2*0.1;5'));
  // The hero shields itself for 10% of Max HP, +50%, then sacrifices 20% of
  // its HP: 1500 of the 2000 comes off the shield, which breaks.
  const sacrifice = action(0, {
    action_type: 40,
    action_param: 'S.P_1*(-0.2)',
    other_param: 6,
  });
  const result = runWithHits(
    withStartBuffs(raw, [72, sacrifice], []),
    [
      hitOn(74, 9, 6, { trigger_limit_relation: [1] }, 'P1.P_26==1500'),
      hitOn(75, 26, 4, { trigger_limit_relation: [1] }, 'D1==72&&D5==2'),
      hitOn(76, 11, 5, { trigger_limit_relation: [1] }, 'P1.P_3==0.95'),
    ],
    { ...HERO_STATS, 722: 50 },
  );
  assert.deepEqual(damages(result).slice(0, 4), [
    [0, 6],
    [0, 4],
    [0, 5],
    [500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('random buffs pick different buffs by weight', () => {
  for (const [count, damage] of [
    [0, [1000, 1500]],
    [2, [2000]],
    [3, [2000]],
  ]) {
    const raw = baseTables();
    raw.buffs.push(buff(60, 5, [61]), buff(62, 5, [63]), buff(64, 5, [65]));
    raw.buffFactors.push(
      buffFactor(61, 2, '801;100'),
      buffFactor(63, 2, '801;200'),
      buffFactor(65, 2, '801;400'),
    );
    const grant = action(0, {
      action_type: 43,
      action_param: '60_10#62_10#64_0',
      action_param_id: count,
    });
    const result = run(withStartBuffs(raw, [grant], []));
    assert.ok(
      damage.includes(result.hits[0].damage),
      `${count} buffs: ${result.hits[0].damage}`,
    );
  }
});

test('every unit can be selected, and launching a unit is a pose only', () => {
  const raw = baseTables();
  raw.selectTargets.push({ id: 52, source: 11, select_num: -1 });
  raw.actions.push(action(41, { action_type: 4, action_param_id: 9 }));
  raw.activeSkillFactors[0].action.push(41);
  raw.activeSkillFactors[0].select_target = 52;
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  // The general attack reaches the hero too, which hears of it.
  const result = runWithHits(raw, [
    hitOn(75, 11, 5, { trigger_limit_relation: [1] }, 'P1.P_3==0.95'),
  ]);
  assert.deepEqual(damages(result).slice(0, 2), [
    [500, 5],
    [500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
});

test('support Overdrives are cast at the ally lowest on HP, and factors can wait for their item to end', () => {
  const raw = baseTables();
  // A support Overdrive takes 30% of its target's HP, then hits the dummy once
  // its 1000 ms item ends; it's cast once, at the start.
  raw.activeSkills.push(
    activeSkill(11, {
      skill_type: 3,
      skilleffect_type: 2,
      cd_duration: [99999],
      priority: 2,
      step_list: [21],
    }),
  );
  raw.battleSkills[0].askill_id.push(11);
  raw.activeSkillItems.push({
    id: 21,
    duration: 1000,
    conditions: '',
    askill_factor_id: [31, 33],
  });
  raw.activeSkillFactors.push(
    {
      id: 31,
      action: [41],
      delay_time: 0,
      exe_num_max: 1,
      loop_circle_time: 0,
      select_target: 0,
      exe_time: 1,
    },
    {
      id: 33,
      action: [43],
      delay_time: 0,
      exe_num_max: 1,
      loop_circle_time: 0,
      select_target: 51,
      exe_time: 2,
    },
  );
  raw.actions.push(
    action(41, {
      action_type: 40,
      action_param: 'T.P_1*(-0.3)',
      other_param: 6,
    }),
    hitAction(43, '1000'),
  );
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const result = runWithHits(raw, [
    hitOn(75, 11, 5, { trigger_limit_relation: [1] }, 'P1.P_3==0.7'),
  ]);
  assert.deepEqual(damages(result).slice(0, 3), [
    [0, 5],
    [1000, 1000],
    [1500, 500],
  ]);
  assert.deepEqual(result.errors, []);
});

test('property changes fire trigger 23, and dispels take buffs their strength reaches', () => {
  const raw = baseTables();
  raw.buffs.push(
    buff(60, 3, [], { dispel_power: 1 }),
    buff(62, 6, [], { dispel_power: 0 }),
    buff(64, 3, [], { dispel_power: 2 }),
  );
  // The hero gains 100 Rage, then dispels every debuff it can (strength 1)
  // from the dummy, which keeps two of its three.
  const rage = action(0, { action_param: '100', action_param_id: 47 });
  const cleanse = action(0, {
    action_type: 27,
    action_param: '3,6',
    other_param: 1,
    other_param2: 0,
  });
  raw.actions.push(hitAction(41, 'T.Buff_P_10002*100'));
  raw.activeSkillFactors[0].action.push(41);
  const result = runWithHits(
    withStartBuffs(raw, [rage], [60, 62, 64, cleanse]),
    [
      hitOn(
        74,
        23,
        4,
        { trigger_limit_relation: [1] },
        'D2==47&&D1==100&&P1.P_47==100',
      ),
      hitOn(75, 26, 5, {}, 'D1==60&&D5==3'),
    ],
  );
  assert.deepEqual(damages(result).slice(0, 4), [
    [0, 4],
    [0, 5],
    [500, 500],
    [500, 200],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('cooldowns shorten, and aiming an Overdrive differently changes nothing', () => {
  const raw = baseTables();
  // A skill first ready at 3000 ms is brought forward 2 s to 1000 ms.
  raw.activeSkills.push(
    activeSkill(11, {
      skill_type: SKILL,
      cd_begin: [3000],
      cd_duration: [99999],
      priority: 2,
      step_list: [21],
    }),
  );
  raw.battleSkills[0].askill_id.push(11);
  raw.activeSkillItems.push({
    id: 21,
    duration: 1000,
    conditions: '',
    askill_factor_id: [31],
  });
  const factor = (id, actionId) => ({
    id,
    action: [actionId],
    delay_time: 500,
    exe_num_max: 1,
    loop_circle_time: 0,
    select_target: 0,
    exe_time: 1,
  });
  raw.activeSkillFactors.push(factor(31, 41));
  raw.actions.push(hitAction(41, '7000'));
  const result = run(
    withStartBuffs(
      raw,
      [
        action(0, { action_type: 11, action_param: '2', action_param_id: 2 }),
        action(0, {
          action_type: 13,
          action_param: '12#0#1.5',
          action_param_id: 11,
        }),
      ],
      [],
    ),
  );
  assert.deepEqual(damages(result), [
    [500, 500],
    [1500, 7000],
    [2500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('auras, granted skills, immunities and kept-up stat formulas last as long as their buff', () => {
  const raw = baseTables();
  raw.buffs.push(
    buff(60, 2, [61, 62, 63, 64], { life_circle: [1500] }),
    buff(66, 2, [67], { buff_tag: 7 }),
    buff(68, 2, [69]),
  );
  raw.buffFactors.push(
    buffFactor(61, 5, '90'),
    buffFactor(62, 8, '200'),
    buffFactor(63, 15, '7'),
    // +100% damage while the hero belongs to faction 104, read before buffs.
    buffFactor(64, 13, '801;CampHad_S_104*100+S.PB_801'),
    buffFactor(67, 2, '801;1000'),
    buffFactor(69, 2, '801;50'),
  );
  // The aura grants everyone +50% damage, taken back as it ends.
  raw.buffHalos.push({
    id: 90,
    collide_target_filter: 0,
    logic_in: [91],
    logic_out: [92],
  });
  raw.buffHaloLogic.push(
    { id: 91, action: [93], select_target: 27 },
    { id: 92, action: [94], select_target: 27 },
  );
  // The granted skill hits for 7 as each cast ends.
  raw.battleSkills.push({
    id: 200,
    Skill_Type: 1,
    askill_id: [],
    pskill_id: [210],
    ultraskill_id: -1,
  });
  raw.passiveSkills.push(
    passive(210, { trigger_event: 17, pskill_factor: [210] }),
  );
  raw.passiveSkillFactors.push({
    ...passiveFactor(210, [95]),
    select_target: 51,
  });
  raw.actions.push(
    action(93, { action_type: 5, action_param_id: 68 }),
    action(94, { action_type: 6, action_param_id: 68 }),
    hitAction(95, '7'),
  );
  // Buff 66 (+1000%) is kept off by the immunity to its tag. Buff 60 ends
  // after the hit due the moment it runs out (1500 ms).
  const result = run(withStartBuffs(raw, [60, 66], []));
  assert.deepEqual(damages(result), [
    [500, 1250],
    [1000, 17.5],
    [1500, 1250],
    [2500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('a buff steals stats for its caster while it lasts, and can be extended', () => {
  const raw = baseTables();
  // Buff 72 on the dummy steals 500 Attack for 1000 ms, extended by 1000 ms.
  raw.buffs.push(buff(72, 3, [73], { life_circle: [1000] }));
  raw.buffFactors.push({ ...buffFactor(73, 1, ''), action: [74] });
  raw.actions.push(
    action(74, { action_type: 44, action_param_id: 1001, action_param: '500' }),
  );
  const extend = action(0, {
    action_type: 36,
    action_param_id: 72,
    action_param: '1000',
  });
  const result = run(withStartBuffs(raw, [], [72, extend]));
  assert.deepEqual(damages(result), [
    [500, 750],
    [1500, 750],
    [2500, 500],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('buffs are removed by tag, and stat changes add to the value before buffs', () => {
  const raw = baseTables();
  // Two +100% buffs of tag 9 (one is removed) and a +1000% one of tag 10 (all
  // removed); then +50% onto the stat.
  raw.buffs.push(
    buff(72, 2, [75], { buff_tag: 9 }),
    buff(73, 2, [75], { buff_tag: 9 }),
    buff(74, 2, [76], { buff_tag: 10 }),
  );
  raw.buffFactors.push(
    buffFactor(75, 2, '801;100'),
    buffFactor(76, 2, '801;1000'),
  );
  const result = run(
    withStartBuffs(
      raw,
      [
        72,
        73,
        74,
        action(0, { action_type: 31, action_param_id: 9, other_param: 1 }),
        action(0, { action_type: 26, action_param_id: 10 }),
        action(0, { action_type: 3, action_param_id: 801, action_param: '50' }),
      ],
      [],
    ),
  );
  assert.deepEqual(damages(result), [
    [500, 1250],
    [1500, 1250],
    [2500, 1250],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('poses, movement, control states and changes of target change nothing', () => {
  const raw = baseTables();
  raw.activeSkillFactors[0].action = [40, 41, 42, 43, 44, 45, 46, 47, 48, 49];
  raw.actions.push(
    ...[23, 22, 47, 34, 15, 46, 17, 33, 25].map((type, i) =>
      action(41 + i, { action_type: type, action_param_id: 0 }),
    ),
  );
  const result = run(raw);
  assert.equal(result.totalDamage, 1500);
  assert.deepEqual(result.unsupported, {});
});

test('buffs total the HP their holder loses and the healing it receives', () => {
  const raw = baseTables();
  // Buff 80 records HP lost (-1000), buff 82 healing received (+500), buff 83
  // distance moved (0); each raises Bonus Damage by its total.
  raw.buffs.push(
    buff(80, 2, [90], { record_id: 4 }),
    buff(82, 2, [91], { record_id: 5 }),
    buff(83, 2, [92], { record_id: 1 }),
  );
  raw.buffFactors.push(
    buffFactor(90, 13, '801;-0.1*S.Buff_R_80'),
    buffFactor(91, 13, '801;0.1*S.Buff_R_82'),
    buffFactor(92, 13, '801;1000*S.Buff_R_83'),
  );
  const hp = (formula) =>
    action(0, { action_type: 40, action_param_id: 1, action_param: formula });
  const result = run(
    withStartBuffs(raw, [80, 82, 83, hp('-1000'), hp('500')], []),
  );
  assert.deepEqual(damages(result), [
    [500, 1250],
    [1500, 1250],
    [2500, 1250],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('buffs turn into others at full stacks and as their time runs out', () => {
  const raw = baseTables();
  // Two stacks of 84 turn it into 85 (+100%); 86 runs out at 1000 ms and turns
  // into 87 (+300%).
  raw.buffs.push(
    buff(84, 2, [], {
      overlay_type: 2,
      overlay_num_max: [2],
      jump_full_target_buffid: 85,
    }),
    buff(85, 2, [90]),
    buff(86, 2, [], { life_circle: [1000], jump_over_target_buffid: 87 }),
    buff(87, 2, [91]),
  );
  raw.buffFactors.push(
    buffFactor(90, 2, '801;100'),
    buffFactor(91, 2, '801;300'),
  );
  const result = run(withStartBuffs(raw, [84, 84, 86], []));
  assert.deepEqual(damages(result), [
    [500, 1000],
    [1500, 2500],
    [2500, 2500],
  ]);
  assert.deepEqual(result.errors, []);
});

/**
 * Adds an Overdrive (ASkill 11) cast once at the start, whose single 0 ms
 * factor runs `actionId` on the cast target.
 */
function withOverdrive(raw, steps, overrides = {}) {
  raw.activeSkills.push(
    activeSkill(11, {
      skill_type: 3,
      cd_duration: [99999],
      priority: 2,
      step_list: steps.map((step) => step.id),
      ...overrides,
    }),
  );
  raw.battleSkills[0].askill_id.push(11);
  raw.activeSkillItems.push(
    ...steps.map((step) => ({
      id: step.id,
      duration: step.duration,
      conditions: step.conditions ?? '',
      askill_factor_id: step.factors,
    })),
  );
  return raw;
}

const factorOn = (id, actions, selectTarget = 0) => ({
  id,
  action: actions,
  delay_time: 0,
  exe_num_max: 1,
  loop_circle_time: 0,
  select_target: selectTarget,
  exe_time: 1,
});

test('selections rank candidates by their weights, and Overdrives aim as auto battle does', () => {
  const raw = withOverdrive(baseTables(), [
    { id: 21, duration: 100, factors: [31] },
  ]);
  // The Overdrive gives its target +100% Bonus Damage; auto battle aims it at
  // the ally with the highest Attack.
  raw.activeSkillFactors.push(factorOn(31, [41]));
  raw.actions.push(action(41, { action_type: 5, action_param_id: 85 }));
  raw.buffs.push(buff(85, 2, [95]));
  raw.buffFactors.push(buffFactor(95, 2, '801;100'));
  raw.ultraSkills.push({ id: 11, auto_select_info: 52 });
  raw.selectTargets.push({
    id: 52,
    source: 8,
    select_num: 1,
    filter: 0,
    sort_type: 1,
    weight_func: 'P',
    weight_prop: '61:NAN,NAN,0,1',
  });
  const team = (tables) => {
    const loadout = resolveCharacter(tables, 'hero_ssr', 1, maxSkillLevels());
    return [
      { id: 'weak', stats: HERO_STATS, loadout },
      { id: 'strong', stats: { ...HERO_STATS, 1001: 3000 }, loadout },
    ];
  };
  const damageOf = (rows) => {
    const tables = indexBattleTables(rows);
    const result = simulate(tables, team(tables), DUMMY, { durationMs: 3000 });
    assert.deepEqual(result.errors, []);
    return result.units.map((unit) => unit.damage);
  };
  assert.deepEqual(damageOf(raw), [1500, 9000]);
  // Without its aim the Overdrive lands on the dummy, which helps no one.
  assert.deepEqual(damageOf({ ...raw, ultraSkills: [] }), [1500, 4500]);
});

test("a buff ends after the steps due as it runs out, which check it's there", () => {
  // Step 21 marks the hero for 200 ms; step 23 begins exactly then and runs
  // only while the mark is there.
  const raw = withOverdrive(baseTables(), [
    { id: 21, duration: 100, factors: [31] },
    { id: 22, duration: 100, factors: [] },
    { id: 23, duration: 100, factors: [33], conditions: '61' },
  ]);
  raw.activeSkillFactors.push(factorOn(31, [41], 3), factorOn(33, [43], 51));
  raw.actions.push(
    action(41, { action_type: 5, action_param_id: 85 }),
    hitAction(43, '1000'),
  );
  raw.buffs.push(buff(85, 2, [], { life_circle: [200] }));
  raw.conditions.push({
    id: 61,
    condition_type: 2,
    func: 'S.Buff_N_85==1',
    random_chance: '0',
  });
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const result = run(raw);
  assert.deepEqual(damages(result)[0], [200, 1000]);
  assert.deepEqual(result.errors, []);
});

test('timed buff actions act on whom their selection picks', () => {
  const raw = baseTables();
  // A buff on the hero hits the dummy (selection 51) as it's gained.
  raw.buffs.push(buff(85, 2, [95]));
  raw.buffFactors.push({
    ...buffFactor(95, 1, ''),
    action: [97],
    select_target: 51,
  });
  raw.actions.push(hitAction(97, '1000'));
  const result = run(withStartBuffs(raw, [85], []));
  assert.deepEqual(damages(result)[0], [0, 1000]);
  assert.deepEqual(result.errors, []);
});

test('passives run as a skill step begins and ends, and hit the current target', () => {
  const raw = baseTables();
  // Hits of 3 as the general attack's step (item 20) begins and 7 as it ends,
  // both at the unit's current target (source 4), the dummy.
  raw.selectTargets.push({ id: 4, source: 4, select_num: 99 });
  const result = runWithHits(
    raw,
    [
      { ...hitOn(75, 20, 3, {}, 'D2==10&&D4==20') },
      hitOn(76, 21, 7, {}, 'D4==20'),
    ].map((hitter) => ({
      ...hitter,
      factor: { ...hitter.factor, select_target: 4 },
    })),
  );
  const at = (amount) =>
    result.hits.filter((hit) => hit.damage === amount).map((hit) => hit.time);
  assert.deepEqual(at(3), [0, 1000, 2000]);
  assert.deepEqual(at(7), [1000, 2000, 3000]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('passives run as a unit takes its target and as buff stacks are spent; switching targets never happens', () => {
  const raw = baseTables();
  // The hero gains 3 stacks of buff 85 and spends 2 of them (action 30).
  raw.buffs.push(
    buff(85, 2, [], { buff_tag: 104, overlay_type: 2, overlay_num_max: [5] }),
  );
  const spend = action(0, {
    action_type: 30,
    action_param_id: 85,
    other_param: 2,
  });
  const result = runWithHits(withStartBuffs(raw, [85, 85, 85, spend], []), [
    hitOn(75, 29, 3, { trigger_limit_relation: [1] }),
    hitOn(76, 35, 7, {}, 'D1==85&&D2==104&&D3==2&&P1==S'),
    hitOn(77, 28, 1000),
  ]);
  const passiveHits = damages(result).filter(([, damage]) => damage < 100);
  assert.deepEqual(passiveHits, [
    [0, 7],
    [0, 3],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.outOfScope, { 'switching targets': 1 });
  assert.deepEqual(result.errors, []);
});

test('units have no projectile tags, and RNum counts the units a selection picks', () => {
  const raw = baseTables();
  raw.selectTargets.push(
    { id: 51, source: 10, select_num: 1 },
    { id: 52, source: 10, select_num: 99, filter: 501 },
  );
  // Filter 501 keeps enemy projectiles of tag 1: never the dummy.
  raw.filters.push({
    id: 501,
    iff: '4',
    type_id: '',
    prop_func: 'T.Prj_T_1==1',
  });
  const result = runWithHits(raw, [
    hitOn(75, 16, 3, {}, 'RNum_S_51==1'),
    hitOn(76, 16, 7, {}, 'RNum_S_52>=1'),
  ]);
  const passiveHits = damages(result).filter(([, damage]) => damage < 100);
  assert.deepEqual(passiveHits, [
    [0, 3],
    [1000, 3],
    [2000, 3],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('forced moves fire trigger 37 with their move type', () => {
  const raw = baseTables();
  // The general attack knocks the dummy back (move 600, type 7) and launches
  // it (state 601, whose move 602 is type 10).
  raw.activeSkillFactors[0].action = [40, 41, 42];
  raw.actions.push(
    action(41, { action_type: 16, action_param_id: 600 }),
    action(42, { action_type: 4, action_param_id: 601 }),
  );
  raw.moves.push({ id: 600, move_type: 7 }, { id: 602, move_type: 10 });
  raw.attackStates.push({ id: 601, move_action_id: 602 });
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const result = runWithHits(raw, [
    hitOn(75, 37, 7, { trigger_limit_relation: [4] }, 'D1==7&&P2==S'),
    hitOn(76, 37, 10, { trigger_limit_relation: [4] }, 'D1==10'),
  ]);
  const passiveHits = damages(result).filter(([, damage]) => damage < 100);
  assert.deepEqual(passiveHits.slice(0, 2), [
    [500, 7],
    [500, 10],
  ]);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('buff blocks keep buffs off; taunts, possession and seals on the dummy change nothing', () => {
  const raw = baseTables();
  // Buff 86 blocks class-2 buffs, so +100% Bonus Damage (buff 85) never lands;
  // buff 87 carries a taunt, a possession and a seal; buff 88 redirects damage.
  raw.buffs.push(
    buff(85, 2, [95]),
    buff(86, 3, [96]),
    buff(87, 3, [97, 98, 99]),
    buff(88, 3, [94]),
  );
  raw.buffFactors.push(
    buffFactor(95, 2, '801;100'),
    buffFactor(96, 21, '2,5'),
    buffFactor(97, 11, '3'),
    buffFactor(98, 19, '1#0.1'),
    buffFactor(99, 20, '1#4#5'),
    buffFactor(94, 18, '0.6'),
  );
  const result = run(withStartBuffs(raw, [86, 85, 88], [87]));
  assert.equal(result.totalDamage, 1500);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.outOfScope, { 'redirecting damage': 1 });
  assert.deepEqual(result.errors, []);
});

test('the enemy team as a whole is the dummy, and start passives see their holder as P1', () => {
  const raw = baseTables();
  // At battle start, hits of 3 on the enemy team (source 18) when P1 is the
  // holder, and of 7 when P1 is anyone else.
  raw.selectTargets.push({ id: 18, source: 18, select_num: -1 });
  const result = runWithHits(
    raw,
    [hitOn(75, 30, 3, {}, 'P1==S'), hitOn(76, 30, 7, {}, 'P1!=S')].map(
      (hitter) => ({
        ...hitter,
        factor: { ...hitter.factor, select_target: 18 },
      }),
    ),
  );
  assert.deepEqual(
    result.hits.filter((hit) => hit.damage < 100).map((hit) => hit.damage),
    [3],
  );
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

function withForm(endsEarly) {
  const raw = baseTables();
  // The general attack (500 a hit) transforms the hero for 1200 ms into a form
  // whose general attack hits for 200, doubled by +100% Bonus Damage (801).
  // Or the form lasts the whole fight, and its attack ends it through a form
  // with nothing in it.
  raw.actions.push(
    action(41, { action_type: 19, action_param_id: 700 }),
    action(42, { action_param: 'S.P_61*0.2', other_param: 1 }),
    action(43, { action_type: 19, action_param_id: 701 }),
  );
  raw.battleSkills.push({
    id: 101,
    Skill_Type: SKILL_TYPES.generalAttack,
    askill_id: [11],
    pskill_id: [],
    ultraskill_id: -1,
  });
  raw.activeSkills.push(activeSkill(11, { step_list: [21] }));
  // Transforming acts on the caster (selection 3), as in the data.
  raw.activeSkillItems[0].askill_factor_id.push(32);
  raw.activeSkillItems.push({
    id: 21,
    duration: 1000,
    conditions: '',
    askill_factor_id: endsEarly ? [31, 33] : [31],
  });
  raw.activeSkillFactors.push({
    ...raw.activeSkillFactors[0],
    id: 31,
    action: [42],
  });
  raw.activeSkillFactors.push(
    { ...raw.activeSkillFactors[0], id: 32, action: [41], select_target: 3 },
    { ...raw.activeSkillFactors[0], id: 33, action: [43], select_target: 3 },
  );
  const form = {
    duration: endsEarly ? 99999 : 1200,
    modify_prop_id: [],
    modify_prop_value: [],
    skill_add: [],
    skill_hangup: [],
  };
  raw.transformations.push(
    {
      ...form,
      id: 700,
      modify_prop_id: [801],
      modify_prop_value: [100],
      skill_add: ['101-100'],
      skill_hangup: [100],
    },
    { ...form, id: 701 },
  );
  return raw;
}

test('transformations swap skills and change stats until they end', () => {
  const result = run(withForm(false), { durationMs: 3500 });
  assert.deepEqual(damages(result), [
    [500, 500],
    [1500, 400],
    // The form ended at 1700; the hero's own attack transforms it again.
    [2500, 500],
    [3500, 400],
  ]);
  // The form's attack counts under the attack it replaced.
  assert.deepEqual(Object.keys(result.units[0].damageBySkill), ['100']);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('a transformation with nothing in it ends the form the unit is in', () => {
  const result = run(withForm(true), { durationMs: 3500 });
  assert.deepEqual(damages(result), [
    [500, 500],
    [1500, 400],
    [2500, 500],
    [3500, 400],
  ]);
  assert.deepEqual(result.errors, []);
});

const OVERDRIVE = 3;

/**
 * The hero casts an Overdrive (500 damage) every second; its wyrm's Overdrive
 * (7 damage) costs `cost` Wyrm Energy and is ready from `readyAt` ms.
 */
function withWyrm(cost, readyAt) {
  const raw = baseTables();
  raw.heroSkills[0].Skill = [102];
  raw.battleSkills.push(
    {
      id: 102,
      Skill_Type: SKILL_TYPES.overdrive,
      askill_id: [12],
      pskill_id: [],
      ultraskill_id: -1,
    },
    {
      id: 103,
      Skill_Type: WYRM_SKILL_TYPE,
      askill_id: [13],
      pskill_id: [],
      ultraskill_id: -1,
    },
  );
  raw.activeSkills.push(
    activeSkill(12, {
      skill_type: OVERDRIVE,
      cd_duration: [1000],
      priority: 5,
      step_list: [20],
    }),
    activeSkill(13, {
      skill_type: OVERDRIVE,
      cd_begin: [readyAt],
      cost,
      cost_type: 8,
      step_list: [22],
    }),
  );
  raw.activeSkillItems.push({
    id: 22,
    duration: 100,
    conditions: '',
    askill_factor_id: [34],
  });
  raw.activeSkillFactors.push(
    { ...raw.activeSkillFactors[0], id: 34, action: [44] },
    // As in the data: +1 Wyrm Energy to the allied wyrms (filter 31).
    { ...raw.activeSkillFactors[0], id: 1, action: [100], select_target: 13 },
  );
  raw.actions.push(
    action(44, { action_param: '7', other_param: 1 }),
    action(100, { action_param: '1', action_param_id: 8 }),
  );
  raw.selectTargets.push({ id: 13, source: 11, select_num: 99, filter: 31 });
  raw.filters.push({ id: 31, iff: '1,2', type_id: '2', prop_func: '' });
  raw.myths.push({
    id: 9,
    slug: 'wyrm_w',
    AtkSpd: 1,
    GeneralAttack: [],
    JobDepartment: [],
    JobRangeType: 2,
    MythSkill: 90,
  });
  raw.mythSkills.push({
    id: 901,
    BaseMyth: 90,
    Star: 1,
    Skill: [],
    TalentSkill: 103,
  });
  return raw;
}

function runWithWyrm(raw, durationMs) {
  const tables = indexBattleTables(raw);
  const loadout = resolveCharacter(tables, 'hero_ssr', 1, maxSkillLevels());
  return simulate(tables, [{ id: 'hero', stats: HERO_STATS, loadout }], DUMMY, {
    durationMs,
    wyrm: {
      id: 'wyrm',
      stats: HERO_STATS,
      loadout: resolveWyrm(tables, 'wyrm_w', 1),
    },
  });
}

test("a wyrm's Overdrive runs on Wyrm Energy from its allies' Overdrives", () => {
  // Overdrives at 0, 1000, 2000 and 3000 give 4 energy: two casts of 2.
  const result = runWithWyrm(withWyrm(2, 0), 3999);
  const wyrm = result.units.find((unit) => unit.id === 'wyrm');
  assert.deepEqual(wyrm.castsBySkill, { 103: 2 });
  assert.equal(wyrm.damage, 14);
  assert.deepEqual(result.units[0].castsBySkill, { 102: 4 });
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});

test('Wyrm Energy stops at 5', () => {
  // Ten Overdrives by 9000, but the wyrm holds 5 when its Overdrive is ready
  // at 6000: one cast of 5, and the three after it don't pay for another.
  const result = runWithWyrm(withWyrm(5, 6000), 9500);
  const wyrm = result.units.find((unit) => unit.id === 'wyrm');
  assert.deepEqual(wyrm.castsBySkill, { 103: 1 });
  assert.deepEqual(result.errors, []);
});

test("a granted skill's passives run for the rest of the fight, for the granter", () => {
  const raw = withPassives(
    baseTables(),
    [passive(60, { trigger_event: 4, pskill_factor: [70] })],
    [passiveFactor(70, [46], 1)],
    [action(46, { action_type: 20, action_param_id: 200 })],
  );
  raw.battleSkills.push({
    id: 200,
    Skill_Type: 0,
    askill_id: [],
    pskill_id: [67],
    ultraskill_id: -1,
  });
  raw.passiveSkills.push(
    passive(67, { trigger_event: 24, timer: 1000, pskill_factor: [73] }),
  );
  raw.passiveSkillFactors.push({
    ...passiveFactor(73, [44]),
    select_target: 51,
    select_target_point: 0,
  });
  raw.actions.push(hitAction(44, '13'));
  raw.selectTargets.push({ id: 51, source: 10, select_num: 1 });
  const result = run(raw);
  assert.deepEqual(
    result.hits.filter((hit) => hit.damage === 13).map((hit) => hit.time),
    [1000],
  );
  // Counted under the skill that granted it: the general attack's.
  assert.equal(result.units[0].damageBySkill[100], 3 * 500 + 13);
  assert.deepEqual(result.unsupported, {});
  assert.deepEqual(result.errors, []);
});
