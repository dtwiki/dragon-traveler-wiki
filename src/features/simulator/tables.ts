/**
 * The game's battle tables, as the data repository exports them to
 * `data/global/battle/` (one file per table, ids kept). Only the columns the
 * engine reads are typed; rows carry the rest unchanged.
 */

export interface HeroRow {
  id: number;
  slug: string | null;
  AtkSpd: number;
  GeneralAttack: number[];
  HeroSkill: number;
  attack_radius: number;
  /** The character's factions (101-106), which `CampHad_` checks read. */
  JobDepartment: number[];
  /** 1 melee, 2 ranged: Prop 39, as "if the target is melee" reads it. */
  JobRangeType: number;
  /** Its class (1-6), which a target selection's `weight_locate` weighs. */
  Post?: number;
  /** The `UniversalSelectTarget` rows it picks whom to attack with. */
  default_target_select?: number[];
  /** Aptitude: `[attribute, factor]` for 104, 304, 404, 504 and 454. */
  AttrTalent?: [number, number][];
  /** Attributes it always has, `[attribute, value]`. */
  ExtraAtt?: [number, number][];
}

/** A wyrm (m.db `Myths`): its basic attack, attack speed and factions. */
export interface MythRow {
  id: number;
  slug: string | null;
  AtkSpd: number;
  GeneralAttack: number[];
  JobDepartment: number[];
  JobRangeType: number;
  /** The `BaseMyth` of its `MythsSkill` rows. */
  MythSkill: number;
}

/** A wyrm's battle skills from a star on (`Skill_Type` 6). */
export interface MythSkillRow {
  id: number;
  BaseMyth: number;
  Star: number;
  Skill: number[];
  TalentSkill: number;
}

/** A wyrmspell (m.db `MythMagic`): a battle skill per quality. */
export interface WyrmspellRow {
  id: number;
  slug: string | null;
  /** Which kind of wyrmspell slot it goes in (`MythSkillSlot.MagicType`). */
  Type: number;
  /** The qualities it comes in; its skill at quality `q` is `Skill[q - 1]`. */
  Quality: number[];
  Skill: number[];
}

/**
 * A wyrmspell star (1-36) and the skill level it gives; a spell reaches the
 * stars whose `Quality` is at most its own (an SSR spell 30, a UR+ one 36).
 */
export interface WyrmspellStarRow {
  id: number;
  Quality: number;
  SkillLevel: number;
}

/** A wyrmspell slot, which takes wyrmspells of its `MagicType`. */
export interface WyrmspellSlotRow {
  id: number;
  MagicType: number;
  /** The wyrm level that opens it. */
  SlotUnlockLevel: number;
}

/** A summoned unit (m.db `Minion`), created by action type 9. */
export interface MinionRow {
  id: number;
  AtkSpd: number;
  /** Fixed stats, as `[Prop id, value]`. */
  attr: [number, number][];
  /** Time (ms) after appearing before it acts; -1 none. */
  birth_duration: number;
  /** Buffs it starts with, with each one's level and stacks. */
  buff_ids: number[];
  buff_levels: number[];
  buff_overlays: number[];
  /** `MinionAttr` ids: summoner stats it gets a share of. */
  inherit_props: number[];
  /** How many one summoner can have at a time (0 no limit). */
  limit_num: number;
  /** Lifetime (ms) per level; 0 stays for the fight. */
  live_duration: number[];
  /** What happens past the limit: 2 the oldest leaves, else none is summoned. */
  replace_type: number;
  /** Its `BattleSkill` ids. */
  skills: number[];
}

/** A summoner stat a summon gets a share of (m.db `MinionAttr`). */
export interface MinionAttrRow {
  id: number;
  prop: number;
  /** The share per level of the skill that summons it. */
  inherit_prop_percents: number[];
}

export interface HeroSkillRow {
  id: number;
  BaseHero: number;
  Star: number;
  Skill: number[];
  TalentSkill: number;
  UltraSkill: number;
}

export interface BattleSkillRow {
  id: number;
  Skill_Type: number;
  askill_id: number[];
  pskill_id: number[];
  ultraskill_id: number;
}

export interface ActiveSkillRow {
  id: number;
  skill_type: number;
  attack_speed_flag: number;
  conditions: string;
  cd_begin: number[];
  cd_duration: number[];
  cost: number;
  cost_type: number;
  /** Actions run on the caster as the skill is cast, such as spending stacks. */
  cost_action: number[];
  priority: number;
  team_cd: number;
  step_list: number[];
  /** 2 for support skills, whose own target is an ally. */
  skilleffect_type: number;
}

export interface ActiveSkillItemRow {
  id: number;
  duration: number;
  askill_factor_id: number[];
  /** Conditions the step runs on, as "for every 5 stacks, fires 10 more arrows". */
  conditions: string;
}

export interface ActiveSkillFactorRow {
  id: number;
  action: number[];
  delay_time: number;
  exe_num_max: number;
  loop_circle_time: number;
  select_target: number;
  /** 2 to run as its item ends, as removing a drain after its channel. */
  exe_time: number;
}

export interface PassiveSkillRow {
  id: number;
  trigger_event: number;
  /** Who the event must be about, relative to the holder: 1 self, 2 ally, 4 enemy. */
  trigger_limit_relation: number[];
  /** What kind of unit the event must be about: 5 Luminary, 6 Wyrm, 8 summon. */
  trigger_limit_entity_detail_type: number[];
  /** Delay (ms) after the fight starts, for timed passives. */
  timer: number;
  conditions: string;
  /** Per skill level: the chance to trigger (0-1) and the cooldowns (ms). */
  probability: number[];
  cd_time: number[];
  cd_time_begin: number[];
  pskill_factor: number[];
  exe_num_max: number;
}

export interface PassiveSkillFactorRow {
  id: number;
  action: number[];
  conditions: string;
  delay_time: number;
  select_target: number;
  /** Which of the event's units (1-3) a "hit target" selection picks. */
  select_target_point: number;
}

export interface ActionRow {
  id: number;
  action_type: number;
  action_param: string;
  action_param_id: number;
  action_param_limit: string;
  condition: string;
  other_param: number;
  other_param2: number;
}

export interface SelectTargetRow {
  id: number;
  source: number;
  select_num: number;
  /** A `UniversalFilter` row candidates must pass, or 0. */
  filter: number;
  /** 1: candidates are ranked by `weight_func`, highest first. */
  sort_type?: number;
  /** How a candidate's weight is worked out from the terms below (`P*T`). */
  weight_func?: string;
  /** `P`: `<prop>:<min>,<max>,<weight at min>,<weight at max>`. */
  weight_prop?: string;
  /** `T`: `<unit kind>:<weight>;...`. */
  weight_type?: string;
  /** `B`: `<buff>:<min stacks>,<max stacks>,<weight at min>,<weight at max>`. */
  weight_buff?: string;
  /**
   * `D`: how far a candidate is, as `l:<min>,<max>,<weight at min>,<weight at
   * max>` (straight-line distance), or `x:...;y:...` (across and along the
   * field, added).
   */
  weight_distance?: string;
  /** `L`: `<class>:<weight>;...`, a factor on the candidate's distance. */
  weight_locate?: string;
}

/** A forced move: a dash, a knockback, a drag. */
export interface MoveRow {
  id: number;
  /** What kind of move (7, 9, 10 are what "Drag, Knockback, Launch" checks for). */
  move_type: number;
}

/** A state a unit is put in, such as launched, and the move it makes. */
export interface AttackStateRow {
  id: number;
  /** Its `UniversalMove`, or 0. */
  move_action_id: number;
}

/** A form a unit transforms into, as Tyrfing's [Bloodferno Form]. */
export interface TransformationRow {
  id: number;
  /** How long it lasts, in ms. */
  duration: number;
  /** Stats it changes, by the values in `modify_prop_value`. */
  modify_prop_id: number[];
  modify_prop_value: number[];
  /** `<new>-<replaced>` battle skill ids: skills it swaps in. */
  skill_add: string[];
  /** Battle skills of the unit's own it suspends. */
  skill_hangup: number[];
}

/** How an Overdrive is aimed. */
export interface UltraSkillRow {
  /** Its `ASkill` id. */
  id: number;
  /** The selection auto battle aims it with. */
  auto_select_info: number;
}

/** Which candidates a target selection keeps. */
export interface FilterRow {
  id: number;
  /** Sides, seen from the selecting unit: 1 self, 2 ally, 4 enemy ("" any). */
  iff: string;
  /** Kinds of unit: 1 Luminary, 2 Wyrm, 4 summon ("" any). */
  type_id: string;
  /** A condition on the candidate `T`, with `S` the selecting unit. */
  prop_func: string;
}

export interface ConditionRow {
  id: number;
  condition_type: number;
  func: string;
  random_chance: string;
}

export interface FunctionRow {
  id: number;
  func: string;
}

export interface BuffRow {
  id: number;
  buff_tag: number;
  /** 2 or 5 for a buff, 3 or 6 for a debuff. */
  gain_debuff: number;
  /** 0 if it can't be dispelled, else the dispel strength it takes. */
  dispel_power: number;
  buff_factor: number[];
  life_circle: number[];
  overlay_type: number;
  overlay_num_max: number[];
  /** What its `Buff_R_<id>` total counts: 1 distance moved, 4 HP lost, 5 healing received. */
  record_id: number;
  /** The buff it turns into at full stacks (-1 none). */
  jump_full_target_buffid: number;
  /** The buff it turns into as its time runs out (-1 none). */
  jump_over_target_buffid: number;
}

export interface BuffFactorRow {
  id: number;
  factor_type: number;
  factor_param: string;
  action: number[];
  exe_begin_time: number;
  exe_loop_circle: number;
  exe_loop_num_max: number;
  /** Whom its timed actions act on: 0 the holder, else a selection. */
  select_target: number;
}

/**
 * A stat change whose value is a formula (b_g.db `BuffTrigger`), named by a
 * buff factor of type 16, as "+20% Attack while in [Wild]".
 */
export interface BuffTriggerRow {
  id: number;
  prop_id: number;
  formula: string;
}

/**
 * An aura (b_g.db `BuffHalo`), named by a buff factor of type 5: units its
 * `collide_target_filter` keeps run `logic_in` as they enter and `logic_out`
 * as they leave.
 */
export interface BuffHaloRow {
  id: number;
  collide_target_filter: number;
  logic_in: number[];
  logic_out: number[];
}

export interface BuffHaloLogicRow {
  id: number;
  action: number[];
  select_target: number;
}

export interface ProjectileRow {
  id: number;
  logic_create: number[];
  logic_trigger: number[];
  logic_in: number[];
  logic_out: number[];
  logic_destroy: number[];
  collide_target_filter: number;
  prj_delay_duration: number;
  prj_duration: number[];
  prj_tags: number[];
}

export interface ProjectileLogicRow {
  id: number;
  action: number[];
  exe_delay: number;
  exe_loop_circle: number;
  exe_loop_num_max: number;
  exe_single_num_max: number;
  select_target: number;
}

export interface PropRow {
  id: number;
  Desc: string;
  Type: number;
}

/**
 * A boss's skill rotation (a.db `ASkillStrategy`): `ASkillList[i]` is cast
 * `SkillISelectStrategyTime[i]` ms into each `SkillStrategyPeriod`, and its
 * `BattleSkillList[i]` is the battle skill it belongs to.
 */
export interface SkillStrategyRow {
  id: number;
  ASkillList: number[];
  BattleSkillList: number[];
  SkillISelectStrategyTime: number[];
  SkillStrategyPeriod: number;
  /** 1: the rotation's clock stops while that skill is cast. */
  StrategyTimePauseFlag: number[];
}

/** File name (under `data/global/battle/`) of each table the engine reads. */
export const BATTLE_TABLE_FILES = {
  heroes: 'heroes.json',
  heroSkills: 'heroes-skill.json',
  battleSkills: 'battle-skill.json',
  activeSkills: 'a-skill.json',
  activeSkillItems: 'a-skill-item.json',
  activeSkillFactors: 'a-skill-factor.json',
  passiveSkills: 'p-skill.json',
  passiveSkillFactors: 'p-skill-factor.json',
  actions: 'universal-action.json',
  conditions: 'universal-condition.json',
  selectTargets: 'universal-select-target.json',
  filters: 'universal-filter.json',
  functions: 'universal-function.json',
  buffs: 'buff.json',
  buffFactors: 'buff-factor.json',
  buffTriggers: 'buff-trigger.json',
  buffHalos: 'buff-halo.json',
  buffHaloLogic: 'buff-halo-logic.json',
  projectiles: 'projectile.json',
  projectileLogic: 'projectile-logic.json',
  props: 'prop.json',
  minions: 'minion.json',
  minionAttrs: 'minion-attr.json',
  ultraSkills: 'ultra-skill.json',
  moves: 'universal-move.json',
  attackStates: 'universal-attack-state.json',
  transformations: 'universal-transformation.json',
  myths: 'myths.json',
  mythSkills: 'myths-skill.json',
  wyrmspells: 'myth-magic.json',
  wyrmspellStars: 'myth-magic-star.json',
  wyrmspellSlots: 'myth-skill-slot.json',
  skillStrategies: 'a-skill-strategy.json',
} as const;

export type BattleTableName = keyof typeof BATTLE_TABLE_FILES;

interface RowTypes {
  heroes: HeroRow;
  heroSkills: HeroSkillRow;
  battleSkills: BattleSkillRow;
  activeSkills: ActiveSkillRow;
  activeSkillItems: ActiveSkillItemRow;
  activeSkillFactors: ActiveSkillFactorRow;
  passiveSkills: PassiveSkillRow;
  passiveSkillFactors: PassiveSkillFactorRow;
  actions: ActionRow;
  conditions: ConditionRow;
  selectTargets: SelectTargetRow;
  filters: FilterRow;
  functions: FunctionRow;
  buffs: BuffRow;
  buffFactors: BuffFactorRow;
  buffTriggers: BuffTriggerRow;
  buffHalos: BuffHaloRow;
  buffHaloLogic: BuffHaloLogicRow;
  projectiles: ProjectileRow;
  projectileLogic: ProjectileLogicRow;
  props: PropRow;
  minions: MinionRow;
  minionAttrs: MinionAttrRow;
  ultraSkills: UltraSkillRow;
  moves: MoveRow;
  attackStates: AttackStateRow;
  transformations: TransformationRow;
  myths: MythRow;
  mythSkills: MythSkillRow;
  wyrmspells: WyrmspellRow;
  wyrmspellStars: WyrmspellStarRow;
  wyrmspellSlots: WyrmspellSlotRow;
  skillStrategies: SkillStrategyRow;
}

export type BattleTables = {
  [Name in BattleTableName]: ReadonlyMap<number, RowTypes[Name]>;
};

export type RawBattleTables = {
  [Name in BattleTableName]: readonly RowTypes[Name][];
};

export function battleTablePath(name: BattleTableName): string {
  return `data/global/battle/${BATTLE_TABLE_FILES[name]}`;
}

/** Rows by id; a repeated id means the export of `file` is broken. */
export function indexById<Row extends { id: number }>(
  file: string,
  rows: readonly Row[],
): ReadonlyMap<number, Row> {
  const map = new Map<number, Row>();
  for (const row of rows) {
    if (map.has(row.id)) throw new Error(`${file} repeats id ${row.id}`);
    map.set(row.id, row);
  }
  return map;
}

/**
 * A battle table's rows, checked for ids only: the columns come from the data
 * export, whose own tests check them.
 */
export async function fetchRows(
  fetchJson: (path: string) => Promise<unknown>,
  file: string,
): Promise<{ id: number }[]> {
  const path = `data/global/battle/${file}`;
  const rows = await fetchJson(path);
  const isRow = (row: unknown) =>
    typeof row === 'object' &&
    row !== null &&
    typeof (row as { id?: unknown }).id === 'number';
  if (!Array.isArray(rows) || !rows.every(isRow)) {
    throw new Error(`${path} is not an array of rows`);
  }
  return rows as { id: number }[];
}

/** Index each table's rows by id; a repeated id means the export is broken. */
export function indexBattleTables(raw: RawBattleTables): BattleTables {
  const index = <Row extends { id: number }>(
    name: BattleTableName,
    rows: readonly Row[],
  ): ReadonlyMap<number, Row> => indexById(BATTLE_TABLE_FILES[name], rows);
  return {
    heroes: index('heroes', raw.heroes),
    heroSkills: index('heroSkills', raw.heroSkills),
    battleSkills: index('battleSkills', raw.battleSkills),
    activeSkills: index('activeSkills', raw.activeSkills),
    activeSkillItems: index('activeSkillItems', raw.activeSkillItems),
    activeSkillFactors: index('activeSkillFactors', raw.activeSkillFactors),
    passiveSkills: index('passiveSkills', raw.passiveSkills),
    passiveSkillFactors: index('passiveSkillFactors', raw.passiveSkillFactors),
    actions: index('actions', raw.actions),
    conditions: index('conditions', raw.conditions),
    selectTargets: index('selectTargets', raw.selectTargets),
    filters: index('filters', raw.filters),
    functions: index('functions', raw.functions),
    buffs: index('buffs', raw.buffs),
    buffFactors: index('buffFactors', raw.buffFactors),
    buffTriggers: index('buffTriggers', raw.buffTriggers),
    buffHalos: index('buffHalos', raw.buffHalos),
    buffHaloLogic: index('buffHaloLogic', raw.buffHaloLogic),
    projectiles: index('projectiles', raw.projectiles),
    projectileLogic: index('projectileLogic', raw.projectileLogic),
    props: index('props', raw.props),
    minions: index('minions', raw.minions),
    minionAttrs: index('minionAttrs', raw.minionAttrs),
    ultraSkills: index('ultraSkills', raw.ultraSkills),
    moves: index('moves', raw.moves),
    attackStates: index('attackStates', raw.attackStates),
    transformations: index('transformations', raw.transformations),
    myths: index('myths', raw.myths),
    mythSkills: index('mythSkills', raw.mythSkills),
    wyrmspells: index('wyrmspells', raw.wyrmspells),
    wyrmspellStars: index('wyrmspellStars', raw.wyrmspellStars),
    wyrmspellSlots: index('wyrmspellSlots', raw.wyrmspellSlots),
    skillStrategies: index('skillStrategies', raw.skillStrategies),
  };
}

/** Fetch every table the engine reads, given a JSON fetcher for a data path. */
export async function loadBattleTables(
  fetchJson: (path: string) => Promise<unknown>,
): Promise<BattleTables> {
  const names = Object.keys(BATTLE_TABLE_FILES) as BattleTableName[];
  const loaded = await Promise.all(
    names.map(
      async (name) =>
        [name, await fetchRows(fetchJson, BATTLE_TABLE_FILES[name])] as const,
    ),
  );
  return indexBattleTables(
    Object.fromEntries(loaded) as unknown as RawBattleTables,
  );
}
