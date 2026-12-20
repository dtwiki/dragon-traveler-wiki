import assert from 'node:assert/strict';
import test from 'node:test';
import { simulate } from '../../src/features/simulator/engine.ts';
import {
  enemyTeam,
  indexEnemyTables,
  monsterSkills,
  monsterStats,
} from '../../src/features/simulator/enemies.ts';
import {
  maxSkillLevels,
  resolveCharacter,
} from '../../src/features/simulator/loadout.ts';
import { indexBattleTables } from '../../src/features/simulator/tables.ts';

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

/**
 * One hero, "hero_ssr" (class 1): a general attack (ASkill 10) of a 1000 ms
 * swing that hits its target at 500 ms for 50% of Attack, through a stand-in
 * for the physical damage function. Selection 24 is the game's usual choice of
 * whom to attack: the nearest enemy, then the one lowest on HP.
 */
function battleTables() {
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
        Post: 1,
        AttrTalent: [
          [104, 1.1],
          [304, 1],
          [404, 1],
          [504, 1],
          [454, 1],
        ],
        ExtraAtt: [[971, 5]],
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
        Skill_Type: 0,
        askill_id: [10],
        pskill_id: [],
        ultraskill_id: -1,
      },
      {
        id: 101,
        Skill_Type: 1,
        askill_id: [],
        pskill_id: [],
        ultraskill_id: -1,
      },
    ],
    activeSkills: [
      {
        id: 10,
        skill_type: 1,
        attack_speed_flag: 1,
        conditions: '',
        cd_begin: [0],
        cd_duration: [0],
        cost: 0,
        cost_type: 0,
        cost_action: [],
        priority: 1,
        team_cd: 0,
        step_list: [20],
        skilleffect_type: 1,
      },
    ],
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
      { id: 27, source: 1, select_num: 99, filter: 0 },
      {
        id: 24,
        source: 10,
        select_num: 1,
        filter: 0,
        sort_type: 1,
        weight_func: 'P-D*L',
        weight_prop: '3:0,100,10,0',
        weight_distance: 'l:0,20,0,1000',
        weight_locate: '1:1;2:1;3:1.5',
      },
    ],
    filters: [],
    functions: [
      { id: 1, func: '(F_900011<=0?F_900011:0)' },
      { id: 900011, func: '($FUNC$)*(-1)' },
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

/** A fighter: `hero_ssr` with Attack `attack` and HP `hp` in grid cell `cell`. */
function fighter(tables, id, cell, attack, hp, extra = {}) {
  return {
    id,
    cell,
    stats: { 1001: attack, 1002: hp, 28: 1 },
    loadout: resolveCharacter(tables, 'hero_ssr', 1, maxSkillLevels()),
    ...extra,
  };
}

const state = (result, id) =>
  result.battle.fighters.find((unit) => unit.id === id);

test('a battle ends with a win as the last enemy falls', () => {
  const tables = indexBattleTables(battleTables());
  const result = simulate(
    tables,
    [fighter(tables, 'hero', 0, 1000, 10000)],
    { units: [fighter(tables, 'foe', 0, 200, 1200)] },
    { durationMs: 10000 },
  );
  // The hero hits for 500 at 500, 1500 and 2500 ms; the foe falls at the third,
  // before its own swing at 2500 ms lands.
  assert.equal(result.battle.outcome, 'win');
  assert.equal(result.endedAtMs, 2500);
  assert.equal(result.totalDamage, 1500);
  assert.deepEqual(state(result, 'foe'), {
    id: 'foe',
    side: 'enemy',
    alive: false,
    hp: 0,
    maxHp: 1200,
  });
  assert.equal(state(result, 'hero').hp, 9800);
  assert.equal(result.battle.enemyUnits[0].damage, 200);
  assert.deepEqual(
    result.hits.map((hit) => hit.unitId),
    ['hero', 'hero', 'hero'],
  );
  assert.deepEqual(result.errors, []);
});

test('a battle is lost when the team falls, and runs to time when no side does', () => {
  const tables = indexBattleTables(battleTables());
  const lost = simulate(
    tables,
    [fighter(tables, 'hero', 0, 10, 1000)],
    { units: [fighter(tables, 'foe', 0, 1000, 100000)] },
    { durationMs: 10000 },
  );
  assert.equal(lost.battle.outcome, 'loss');
  assert.equal(lost.endedAtMs, 1500);
  assert.equal(state(lost, 'hero').alive, false);

  const timeout = simulate(
    tables,
    [fighter(tables, 'hero', 0, 10, 100000)],
    { units: [fighter(tables, 'foe', 0, 10, 100000)] },
    { durationMs: 3000 },
  );
  assert.equal(timeout.battle.outcome, 'timeout');
  assert.equal(timeout.endedAtMs, 3000);
});

test('units attack the nearest enemy, and take another as it falls', () => {
  const raw = battleTables();
  // On switching targets the hero strikes the new one for 10x Attack.
  raw.battleSkills[0].pskill_id = [500];
  raw.passiveSkills.push(
    passive(500, { trigger_event: 28, pskill_factor: [501] }),
  );
  raw.passiveSkillFactors.push({
    id: 501,
    action: [502],
    conditions: '',
    delay_time: 0,
    select_target: 27,
    select_target_point: 2,
  });
  raw.actions.push(action(502, { action_param: 'S.P_61*10', other_param: 1 }));
  const tables = indexBattleTables(raw);
  const result = simulate(
    tables,
    [fighter(tables, 'hero', 0, 1000, 100000)],
    {
      units: [
        fighter(tables, 'back', 7, 0, 100000),
        fighter(tables, 'front', 0, 0, 1000),
      ],
    },
    { durationMs: 3000 },
  );
  // Two hits fell the front-row foe at 1500 ms; the switch to the back row
  // strikes it for 10000, and the swing at 2500 ms for 500 more.
  assert.equal(state(result, 'front').alive, false);
  assert.equal(state(result, 'back').hp, 100000 - 10000 - 500);
});

test('a unit that fatal damage heals back to life stays in the fight', () => {
  const raw = battleTables();
  raw.battleSkills.push({
    id: 102,
    Skill_Type: 1,
    askill_id: [],
    pskill_id: [600],
    ultraskill_id: -1,
  });
  // Once: on fatal damage, regain 1000 HP.
  raw.passiveSkills.push(
    passive(600, {
      trigger_event: 27,
      trigger_limit_relation: [1],
      pskill_factor: [601],
      exe_num_max: 1,
    }),
  );
  raw.passiveSkillFactors.push({
    id: 601,
    action: [602],
    conditions: '',
    delay_time: 0,
    select_target: 27,
    select_target_point: 1,
  });
  raw.actions.push(action(602, { action_param: '1000' }));
  const tables = indexBattleTables(raw);
  const foe = fighter(tables, 'foe', 0, 0, 1000);
  foe.loadout = {
    ...foe.loadout,
    skills: [
      ...foe.loadout.skills,
      {
        battleSkillId: 102,
        skillType: 1,
        level: 1,
        activeSkillIds: [],
        passiveSkillIds: [600],
      },
    ],
  };
  const result = simulate(
    tables,
    [fighter(tables, 'hero', 0, 1000, 100000)],
    { units: [foe] },
    { durationMs: 3000 },
  );
  // Felled at 1500 ms, back to 1000 HP, then down to 500 at 2500 ms.
  assert.equal(result.battle.outcome, 'timeout');
  assert.equal(state(result, 'foe').alive, true);
  assert.equal(state(result, 'foe').hp, 500);
  assert.deepEqual(result.outOfScope, {});
});

test('a boss casts its rotation on its own clock instead of when skills are ready', () => {
  const raw = battleTables();
  raw.skillStrategies.push({
    id: 7,
    ASkillList: [10, 10],
    BattleSkillList: [100, 100],
    SkillISelectStrategyTime: [0, 2000],
    SkillStrategyPeriod: 4000,
    StrategyTimePauseFlag: [0, 0],
  });
  const tables = indexBattleTables(raw);
  const result = simulate(
    tables,
    [fighter(tables, 'hero', 0, 1, 100000)],
    { units: [fighter(tables, 'boss', 4, 100, 100000, { strategy: 7 })] },
    { durationMs: 5000 },
  );
  // At 0, 2000 and 4000 ms, not every 1000 ms as its swing allows.
  assert.deepEqual(result.battle.enemyUnits[0].castsBySkill, { 100: 3 });
  assert.equal(state(result, 'hero').hp, 100000 - 3 * 50);
  assert.deepEqual(result.errors, []);
});

test('against the dummy fatal damage and target switches stay out of scope', () => {
  const raw = battleTables();
  raw.battleSkills[0].pskill_id = [700];
  raw.passiveSkills.push(passive(700, { trigger_event: 28 }));
  const tables = indexBattleTables(raw);
  const result = simulate(
    tables,
    [fighter(tables, 'hero', 0, 1000, 10000)],
    { id: 'dummy', stats: { 1002: 1000000, 28: 1 } },
    { durationMs: 3000 },
  );
  assert.equal(result.battle, undefined);
  assert.equal(result.endedAtMs, 3000);
  assert.deepEqual(result.outOfScope, { 'switching targets': 1 });
  assert.equal(result.totalDamage, 1500);
});

/**
 * Enemy tables for one battle (1): a wave (2) with monster 3 at position 1
 * and monster 4 at position 8, and enemy wyrm 5.
 */
function enemyTables() {
  const wave = Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [`role_id_${i + 1}`, 0]),
  );
  return {
    copies: [{ id: 1, npc_id: [2] }],
    waves: [{ ...wave, id: 2, role_id_1: 3, role_id_8: 4, role_id_10: 5 }],
    monsters: [
      {
        id: 3,
        HeroId: 1,
        HeroSelfLevelId: 1,
        HeroPostLevelId: 0,
        StarId: 6,
        AttrCorrection: [
          [102, 50],
          [321, 999],
        ],
        MonsterEquip: [9, -1, -1, -1, -1, -1],
        MonsterSkill: -1,
        IsBoss: 0,
        FightScore: 100,
      },
      {
        id: 4,
        HeroId: 1,
        HeroSelfLevelId: 1,
        HeroPostLevelId: 2,
        StarId: 6,
        AttrCorrection: [[102, -300]],
        MonsterEquip: [-1, -1, -1, -1, -1, -1],
        MonsterSkill: 8,
        IsBoss: 1,
        FightScore: 100,
      },
    ],
    heroLevels: [
      {
        id: 1,
        PostAttr: [
          [
            1,
            [
              [101, 100],
              [301, 1000],
              [401, 50],
              [501, 60],
              [451, 5],
            ],
          ],
        ],
        SkillLevel: [
          [0, 1],
          [1, 0],
        ],
      },
    ],
    postLevels: [
      {
        id: 2,
        PostAttr: [
          [
            1,
            [
              [101, 200],
              [301, 2000],
              [401, 100],
              [501, 120],
              [451, 10],
            ],
          ],
        ],
        SkillLevel: [
          [0, 4],
          [1, 3],
        ],
      },
    ],
    stars: [{ id: 6, StarMag: 1.2 }],
    equipment: [{ id: 9, BasicAttr: [[103, 10]] }],
    monsterSkills: [
      {
        id: 8,
        AddSkill: [[101, 2]],
        GeneralAttack: [],
        Skill: [],
        TalentSkill: [],
        UltraSkill: [],
        SkillStrategy: 7,
      },
    ],
    monsterWyrms: [
      { id: 5, MythId: 8, MythStar: 1, AttrCorrection: [[102, -50]] },
    ],
  };
}

function wyrmTables() {
  const raw = battleTables();
  raw.myths.push({
    id: 8,
    slug: 'whelp',
    AtkSpd: 1,
    GeneralAttack: [],
    JobDepartment: [],
    JobRangeType: 2,
    MythSkill: 80,
  });
  raw.mythSkills.push({
    id: 81,
    BaseMyth: 80,
    Star: 1,
    Skill: [],
    TalentSkill: 101,
  });
  return raw;
}

test("a monster's stats are its level's times aptitude and star, raised by gear and corrections", () => {
  const tables = indexBattleTables(battleTables());
  const enemies = indexEnemyTables(enemyTables());
  const hero = tables.heroes.get(1);
  const stats = monsterStats(enemies, hero, enemies.monsters.get(3));
  // Attack: 100 * 1.1 aptitude * 1.2 stars, +50%, +10 from gear.
  assert.ok(Math.abs(stats[1001] - 208) < 1e-9);
  assert.ok(Math.abs(stats[1002] - 1200) < 1e-9);
  assert.ok(Math.abs(stats[1003] - 60) < 1e-9);
  assert.ok(Math.abs(stats[1005] - 6) < 1e-9);
  // The in-battle HP attribute and the hero's own attributes pass through.
  assert.equal(stats[321], 999);
  assert.equal(stats[971], 5);
  assert.equal(stats[102], undefined);
  // From its Class Level row, and a correction below -100% reads as 0.
  const lowered = monsterStats(enemies, hero, enemies.monsters.get(4));
  assert.equal(lowered[1001], 0);
  assert.ok(Math.abs(lowered[1002] - 2400) < 1e-9);
});

test("a monster's skills are its hero's at its level, with its own list's changes", () => {
  const tables = indexBattleTables(battleTables());
  const enemies = indexEnemyTables(enemyTables());
  const hero = tables.heroes.get(1);
  const plain = monsterSkills(tables, enemies, hero, enemies.monsters.get(3));
  assert.deepEqual(
    plain.skills.map((s) => [s.battleSkillId, s.level]),
    [[100, 1]],
  );
  assert.equal(plain.strategy, undefined);
  const boss = monsterSkills(tables, enemies, hero, enemies.monsters.get(4));
  assert.deepEqual(
    boss.skills.map((s) => [s.battleSkillId, s.level]),
    [
      [100, 4],
      [101, 2],
    ],
  );
  assert.equal(boss.strategy, 7);
});

test('a battle id gives its enemies in their cells, and its wyrm at the team average', () => {
  const tables = indexBattleTables(wyrmTables());
  const enemies = indexEnemyTables(enemyTables());
  const { side, boss } = enemyTeam(tables, enemies, 1);
  assert.equal(boss, true);
  assert.deepEqual(
    side.units.map((unit) => [unit.id, unit.cell, unit.strategy]),
    [
      ['enemy 1', 0, undefined],
      ['enemy 8', 7, 7],
    ],
  );
  // The average of 1200 and 2400 HP; Attack's average of 208 and 0, -50%.
  assert.ok(Math.abs(side.wyrm.stats[1002] - 1800) < 1e-9);
  assert.ok(Math.abs(side.wyrm.stats[1001] - 52) < 1e-9);
  assert.equal(side.wyrm.loadout.slug, 'whelp');
  assert.throws(() => enemyTeam(tables, enemies, 99), /Battle 99/);
});
