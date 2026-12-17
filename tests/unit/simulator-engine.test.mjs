import assert from 'node:assert/strict';
import test from 'node:test';
import { simulate } from '../../src/features/simulator/engine.ts';
import {
  MAX_SKILL_LEVEL,
  maxSkillLevels,
  resolveCharacter,
  SKILL_TYPES,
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
  priority: 1,
  team_cd: 0,
  step_list: [],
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
    activeSkillItems: [{ id: 20, duration: 1000, askill_factor_id: [30] }],
    activeSkillFactors: [
      {
        id: 30,
        action: [40],
        delay_time: 500,
        exe_num_max: 1,
        loop_circle_time: 0,
        select_target: 0,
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
    functions: [
      { id: 1, func: '(F_900011<=0?F_900011:0)' },
      { id: 900011, func: '($FUNC$)*(1+S.P_801/100)*(-1)' },
    ],
    buffs: [],
    buffFactors: [],
    projectiles: [],
    projectileLogic: [],
    props: [],
  };
}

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
  raw.activeSkillItems.push({ id: 21, duration: 500, askill_factor_id: [31] });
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

test('projectiles run their trigger logic on the target', () => {
  const raw = baseTables();
  raw.actions[0] = action(40, { action_type: 7, action_param_id: 80 });
  raw.actions.push(action(43, { action_param: 'S.P_61*0.2', other_param: 1 }));
  raw.projectiles.push({ id: 80, logic_create: [], logic_trigger: [81] });
  raw.projectileLogic.push({
    id: 81,
    action: [43],
    exe_delay: 0,
    select_target: 27,
  });
  assert.equal(run(raw).totalDamage, 600);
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
    'universal-function.json': raw.functions,
    'buff.json': raw.buffs,
    'buff-factor.json': raw.buffFactors,
    'projectile.json': raw.projectiles,
    'projectile-logic.json': raw.projectileLogic,
    'prop.json': raw.props,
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
