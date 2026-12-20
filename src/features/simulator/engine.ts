/**
 * A battle simulator that runs the game's skill data: a team of characters,
 * with the units they summon, against a training dummy that never acts or
 * against an enemy team that fights back. Rules come from the battle tables
 * and from observing fights; where the data does not say how something works,
 * the engine follows the assumptions listed in this folder's README, and anything
 * it cannot run yet is counted in `SimulationResult.unsupported` rather than
 * guessed.
 */

import {
  compileFormula,
  FormulaError,
  type FormulaContext,
  type FormulaRef,
} from './formula.ts';
import {
  battleSkillLoadout,
  type CharacterLoadout,
  type WyrmLoadout,
  type SkillLoadout,
} from './loadout.ts';
import type {
  ActionRow,
  ActiveSkillRow,
  BattleSkillRow,
  BattleTables,
  BuffHaloRow,
  BuffRow,
  BuffTriggerRow,
  FilterRow,
  MinionRow,
  PassiveSkillFactorRow,
  PassiveSkillRow,
  ProjectileRow,
  SelectTargetRow,
  SkillStrategyRow,
  TransformationRow,
} from './tables.ts';

/** Property ids (Prop) the engine reads or writes itself. */
export const PROPS = {
  currentHp: 1,
  maxHp: 2,
  /** A wyrm's Wyrm Energy, which its Overdrive costs, and its most. */
  wyrmEnergy: 8,
  wyrmEnergyMax: 9,
  /** Current HP over Max HP (0-1), which "below 50% HP" checks read. */
  hpRatio: 3,
  /** Shields on the unit, as "deals damage equal to 200% of its shield". */
  shield: 26,
  defenseGrowth: 28,
  unitType: 34,
  /** 1 melee, 2 ranged; summons and the dummy have none. */
  rangeType: 39,
  attack: 61,
  armor: 62,
  magicResist: 63,
  penetration: 64,
  attackSpeedPercent: 151,
  mainHp: 1002,
  mainAttack: 1001,
  mainArmor: 1003,
  mainMagicResist: 1004,
  mainPenetration: 1005,
} as const;

/**
 * Current stats in battle: the pre-battle stat (`主属性`, "main attribute")
 * raised by the in-battle skill percentage and skill extra properties that buffs
 * change, as `main * (1 + percent / 100) + extra`.
 */
const DERIVED_PROPS: Record<
  number,
  [main: number, percent: number, extra: number]
> = {
  [PROPS.maxHp]: [PROPS.mainHp, 320, 321],
  [PROPS.attack]: [PROPS.mainAttack, 120, 121],
  [PROPS.armor]: [PROPS.mainArmor, 420, 421],
  [PROPS.magicResist]: [PROPS.mainMagicResist, 520, 521],
  [PROPS.penetration]: [PROPS.mainPenetration, 470, 471],
};

/**
 * Buffs counted by their `gain_debuff` class, as "for each buff on self"
 * (`S.Buff_P_10001`, or `S.P_10001`). Prop names the ids: 10001 buffs, 10002
 * debuffs, 10003 neither, and 10004-10010 one class each, 2-8.
 */
const BUFF_COUNTS = {
  buffs: 10001,
  debuffs: 10002,
  neither: 10003,
  firstClass: 10004,
  lastClass: 10010,
} as const;
/** `gain_debuff` classes: 2 buff, 5 stat buff; 3 debuff, 6 stat debuff, 7 abnormal and 8 control. */
const BENEFICIAL_CLASSES = new Set([2, 5]);
const HARMFUL_CLASSES = new Set([3, 6, 7, 8]);

/**
 * Shared functions (UniversalFunction) an HP change can go through: damage
 * (1 physical, 2 magic, 3 true, 7-9 their Overdrive versions), 4 healing and 6
 * HP taken outright ("true damage equal to 24% of the target's Max HP").
 */
const HP_FUNCTIONS = new Set([1, 2, 3, 4, 6, 7, 8, 9]);
const CRIT_FUNCTIONS = new Set([1, 2, 7, 8]);

/**
 * `PSkill.trigger_event` values the engine runs. The data names none of them:
 * their meanings come from the skill texts of the passives that use them and
 * from the event values their conditions read (see the README).
 */
const TRIGGERS = {
  setup: 1,
  /** A unit is defeated (`P1`). */
  defeated: 3,
  enter: 4,
  beforeDealing: 6,
  afterChange: 7,
  afterDealing: 8,
  beforeTaking: 9,
  /** A unit (`P1`) is attacked, by `P3`: dodged hits too. */
  attacked: 10,
  /** A unit (`P1`) takes an HP change from `P3`. */
  taken: 11,
  castStart: 16,
  castEnd: 17,
  /**
   * A step of an active skill begins (20, "Before dealing damage with a
   * skill") or ends (21, "cooldown resets if the target is defeated", read
   * from a mark the step leaves): `D2` the skill, `D3` its `skill_type`, `D4`
   * the step.
   */
  stepStart: 20,
  stepEnd: 21,
  timer: 24,
  buffGained: 25,
  buffEnded: 26,
  battleStart: 30,
  /** A summon (`P1`) appears, summoned by `P2`. */
  summoned: 33,
  /**
   * A summon (`P1`) enters the field with its starting buffs, as "allied elite
   * summons gain [Hellfire] for 6s upon entering the field" (`P1.Buff_N_17`).
   */
  summonEntered: 36,
  /**
   * A unit (`P1`) takes a target (`P2`): "When continuously attacking the same
   * target" counts from here. Against one dummy it happens once, as the unit
   * enters the fight.
   */
  targetTaken: 29,
  /**
   * Stacks of a buff are spent (action 30), as "When an allied Luminary
   * consumes [Awakening]": `D1` the buff, `D2` its tag (104 Awakening), `D3`
   * how many, `P1` its holder.
   */
  stacksSpent: 35,
  /**
   * A unit (`P1`) is forcibly moved by `P2`: `D1` the move's `move_type`, as
   * "When enemy units ... are forcibly displaced (Drag, Knockback, Launch)"
   * checks `D1==7||D1==9||D1==10`.
   */
  displaced: 37,
  /** A unit (`P1`) leaves the fight, as "after a Mummy is defeated". */
  left: 34,
  /**
   * A property of a unit (`P1`) changes: `D1` by how much, `D2` which ("Gains
   * Rage when HP decreases" is `D2==1`; reaching full Rage is `D2==47`).
   */
  propChanged: 23,
} as const;
/** Triggers that fire once as the fight starts, in this order. */
const START_TRIGGERS = [TRIGGERS.setup, TRIGGERS.enter, TRIGGERS.battleStart];
const SUPPORTED_TRIGGERS = new Set<number>(Object.values(TRIGGERS));
/**
 * Taking fatal damage ("When receiving fatal damage", "Upon death"): `P1` the
 * unit, with the HP change's values. Against the dummy it never happens, since
 * the dummy doesn't fight back and the team doesn't fall.
 */
const FATAL_DAMAGE_TRIGGER = 27;
/**
 * Switching targets ("Resets when changing targets"): `P1` the unit, `P2` its
 * new target. Against one dummy it never happens.
 */
const TARGET_SWITCH_TRIGGER = 28;

/** `trigger_limit_relation` values: who an event is about, seen from the holder. */
const RELATIONS = { self: 1, ally: 2, enemy: 4 } as const;
/** Kinds of unit (Prop 34), which target filters' `type_id` name too. */
const UNIT_TYPES = { luminary: 1, wyrm: 2, summon: 4 } as const;
type UnitType = (typeof UNIT_TYPES)[keyof typeof UNIT_TYPES];
/** A passive's `trigger_limit_entity_detail_type` value for each kind of unit. */
const ENTITY_DETAILS: Record<UnitType, number> = {
  [UNIT_TYPES.luminary]: 5,
  [UNIT_TYPES.wyrm]: 6,
  [UNIT_TYPES.summon]: 8,
};
/** `ASkill.cost_type` of a wyrm's Overdrive, paid in Wyrm Energy. */
const WYRM_ENERGY_COST_TYPE = 8;
/** "Requires at least 2 points of Wyrm Energy to cast (maximum 5 points)." */
const WYRM_ENERGY_MAX = 5;
/**
 * The `ASkillFactor` that gives allied wyrms 1 Wyrm Energy. No skill names it:
 * it runs as a Luminary casts an Overdrive.
 */
const WYRM_ENERGY_FACTOR = 1;
/** `Minion.replace_type`: past its limit, a new summon replaces the oldest. */
const REPLACE_OLDEST = 2;

/** What produced an HP change (event value D4); its id is D5. */
const SOURCE_KINDS = {
  skill: 9,
  buff: 10,
  passive: 11,
  projectile: 12,
} as const;
/** Bits of an HP change's flags (D3). */
const HIT_FLAGS = { landed: 2, crit: 4 } as const;
/**
 * Added to the result of the HP change being worked out, as its Prop row
 * describes: passives raise it to deal extra damage or to block some.
 */
const RESULT_BONUS_PROP = 996;
const MAX_TRIGGER_DEPTH = 8;

const ACTION_TYPES = {
  changeProp: 2,
  /** Transforms a unit (`UniversalTransformation`), as into [Spider Form]. */
  transform: 19,
  /**
   * Gives the target a battle skill's passives for the rest of the fight, as
   * [Temporal Roar] gives its allies "the next basic attack ... can trigger
   * {punishment}" at the start.
   */
  grantSkill: 20,
  /** Puts a unit in a state such as launched (`UniversalAttackState`). */
  attackState: 4,
  addBuff: 5,
  removeBuff: 6,
  projectile: 7,
  /** Ends the projectile it acts on, as "the [Fissure] explodes". */
  destroyProjectile: 8,
  /** Moves a unit (`UniversalMove`): a dash, charge or knockback. */
  move: 16,
  /**
   * Raises a stat for the HP change being worked out only: just the passives
   * that fire before one (triggers 6 and 9) use it.
   */
  hitProp: 28,
  summon: 9,
  /** Defeats the target, as "executes foes" or a summon that self-destructs. */
  defeat: 35,
  /** Takes `other_param` stacks off a buff, as skills spending Awakening do. */
  removeStacks: 30,
  /**
   * Changes a stat by its value as it is, as "sacrifices 10% of current HP"
   * (`S.P_1*(-0.1)`). Its `other_param` 6 isn't a function here: F_6 would turn
   * that loss into 0.
   */
  changePropAsIs: 40,
  /**
   * Grants `action_param_id` (at least 1) different buffs picked at random by
   * weight from `action_param`, a list of `buff_weight` terms joined by `#`.
   */
  randomBuffs: 43,
  /**
   * Takes cooldown off the target's skills: those of `skill_type`
   * `action_param_id` (below 100) or that `ASkill` ("resets the cooldown of
   * [Dominion Slash]"), by `action_param` seconds, or by that percent of what's
   * left when `other_param` is 1.
   */
  shortenCooldown: 11,
  /** Adds `action_param` seconds to the cooldown of the target's skills of `skill_type` `action_param_id`. */
  delayCooldown: 12,
  /**
   * Swaps how an Overdrive is aimed (`UltraSkill`, its selection and aiming
   * effect) for another for a while; what the Overdrive does is unchanged.
   */
  aimOverdrive: 13,
  /**
   * Dispels up to `other_param2` (0 all) buffs of the `gain_debuff` classes in
   * `action_param` from the target, those its strength `other_param` reaches.
   */
  dispel: 27,
  /**
   * Steals `action_param` of property `action_param_id` from the holder of the
   * buff it runs in, for its caster, while the buff lasts ("Steals 20% Attack
   * ... from a single target for 8s").
   */
  steal: 44,
  /** Extends buff `action_param_id` on the target by `action_param` ms. */
  extendBuff: 36,
  /** Removes up to `other_param` buffs with `buff_tag` `action_param_id`. */
  removeTagged: 31,
  /** Removes every buff with `buff_tag` `action_param_id` (101 shields). */
  removeAllTagged: 26,
  /** Adds `action_param` to a property as it is ("Increases Overdrive Damage by 25%"). */
  addProp: 3,
  /** Launches a unit into the air (`action_param` its height). */
  launch: 23,
  /** Knocks a unit back (`action_param` the distance). */
  knockBack: 22,
  /** Pulls units in an area together. */
  pull: 47,
  /** Moves the caster on a skill's path ("Moves to a chosen location"). */
  moveCaster: 34,
  /** Puts a unit in a control state: [Taunt], "cannot move", "immune to control". */
  controlState: 15,
  /** Restarts the unit's attack, as it enters a new form. */
  restartAttack: 46,
  /**
   * Makes the target attack the unit selection `action_param_id` picks: "all
   * Mummies on the field charge at the designated target".
   */
  commandTarget: 17,
  /**
   * Makes the unit attack the one selection `action_param_id` picks: "the
   * caster and the nearest ally Melee Luminary target the enemy", "immediately
   * changes target".
   */
  takeTarget: 33,
  /**
   * Has no parameters and runs as a forced target ends ("continuously attacks
   * the target for the next 12s" as that buff ends, after flying to clones):
   * read as releasing the unit's forced target.
   */
  releaseTarget: 25,
} as const;
/** Ids below this in a cooldown action are a `skill_type`, others an `ASkill`. */
const SKILL_TYPE_LIMIT = 100;
/** A cooldown change by a percent of what's left (`other_param`). */
const COOLDOWN_PERCENT = 1;

const BUFF_FACTOR_TYPES = {
  timedActions: 1,
  propMods: 2,
  /** An aura (`BuffHalo`) acting on the units it covers. */
  aura: 5,
  /** Grants a `BattleSkill`'s passives while it lasts. */
  grantSkill: 8,
  /** Stat changes as `prop;formula`, kept up to date like type 16. */
  propFormula: 13,
  /** Keeps buffs with the `buff_tag`s listed from being gained ("immune to control"). */
  immunity: 15,
  /** A shield of `formula;function`, as "a shield equal to 17% of Max HP". */
  shield: 12,
  /** A stat change kept up to date (`BuffTrigger`), as "+20% Attack while in [Wild]". */
  propTrigger: 16,
  /** Stat changes as type 2 has them, which the stat buffs and debuffs use. */
  statBuff: 17,
  /**
   * Makes the holder attack the unit the selection `factor_param` picks (3 the
   * buff's caster), as [Taunt] does.
   */
  forcedTarget: 11,
  /** Redirects a share (`factor_param`) of the damage the holder takes. */
  redirectDamage: 18,
  /** Possesses the holder: the caster rides along, untargetable. */
  possess: 19,
  /** Seals the holder's skills of the `Skill_Type`s listed (`1#4#5`). */
  seal: 20,
  /** Keeps buffs of the `gain_debuff` classes listed from being gained ([Buff Block]). */
  buffBlock: 21,
} as const;

/** `UniversalSelectTarget.sort_type` of selections ranked by weight. */
const SORT_BY_WEIGHT = 1;
/**
 * Weight terms of where units stand (`D` distance, `L` place in the line-up),
 * which isn't modelled: they weigh every candidate the same.
 */
const UNPLACED_WEIGHT = 1;
/**
 * Whom a unit attacks when its hero names no selection (summons, wyrms): the
 * selection most heroes use, the nearest enemy, then the one lowest on HP.
 */
const DEFAULT_TARGET_SELECT = 24;
/**
 * Where units stand in a battle, in the field's units (attack ranges are 1.5
 * to 4.5): rows of a side's grid this far apart, front rows this far from
 * each other. The game places formations in code, so these are a guess that
 * keeps the order of distances: the nearest enemies are the facing front row.
 */
const FIELD = { rowGap: 2, columnGap: 2, frontGap: 4, columns: 3 } as const;

/** `UniversalSelectTarget.source` values. */
const TARGET_SOURCES = {
  hitTarget: 1,
  projectile: 2,
  self: 3,
  /**
   * The unit's current target, what it's attacking ("deals magic damage to the
   * current target"): for the team, the dummy.
   */
  currentTarget: 4,
  castTarget: 5,
  allies: 8,
  enemies: 10,
  /** Every unit, as "[Global Effect] increases all characters' Damage Bonus". */
  everyone: 11,
  /**
   * The opposing team as a whole, where its Overdrive Points are and its centre
   * ("generates a [Frost Vortex] at the center of the enemy team", "reduces
   * enemy Overdrive Point Recovery Speed"): for the team, the dummy.
   */
  enemyTeam: 18,
  /**
   * Projectiles on the field, oldest first, which `Prj_T_<tag>` picks by tag:
   * "all [Fissures] explode".
   */
  fieldProjectiles: 20,
} as const;

/** Why a buff ended (event value D5): 2 a shield was broken. */
const BUFF_END_REASONS = { other: 0, broken: 2, dispelled: 3 } as const;

const OVERLAY_STACKING = 2;
/** What a buff's `Buff_R` total counts (`record_id`). */
const RECORDS = { distance: 1, hpLost: 4, healing: 5 } as const;
/** How long a unit with nothing it can cast waits before looking again. */
const IDLE_RETRY_MS = 100;
const MAX_FUNCTION_DEPTH = 32;
/** A bare unit name in a formula, compared by identity as in `P2==S`. */
const UNIT_NAME = /^(?:[STCR]|P\d)$/;

export interface UnitInput {
  id: string;
  /** Property values by Prop id, such as the main stats 1001-1005. */
  stats: Readonly<Record<number, number>>;
  loadout?: CharacterLoadout | WyrmLoadout;
  /**
   * Its grid cell, 0-8 by rows from the front (0-2 the front row), where it
   * stands in a battle. Against the dummy where units stand isn't modelled.
   */
  cell?: number;
  /** A boss's skill rotation (`ASkillStrategy`), which it casts instead. */
  strategy?: number;
}

/** An enemy team that fights back: its Luminaries and its wyrm. */
export interface EnemySide {
  units: readonly UnitInput[];
  wyrm?: UnitInput;
}

/** How a battle against an enemy team ended. */
export type BattleOutcome = 'win' | 'loss' | 'timeout';

/** A fighter's state as the fight ends. */
export interface FighterResult {
  id: string;
  side: 'team' | 'enemy';
  alive: boolean;
  hp: number;
  maxHp: number;
}

export interface SimulationOptions {
  durationMs: number;
  seed?: number;
  /** Crit chance (0-1) and crit damage multiplier, applied as expected damage. */
  critChance?: number;
  critDamage?: number;
  /**
   * Team energy for skills that cost it (`cost_type` 12); when left out, those
   * skills cast whenever their cooldown allows.
   */
  energy?: { start: number; perSecond: number; max: number };
  /** The team's wyrm, which fights beside it on Wyrm Energy. */
  wyrm?: UnitInput;
}

export interface DamageHit {
  time: number;
  unitId: string;
  battleSkillId: number;
  damage: number;
}

export interface UnitResult {
  id: string;
  damage: number;
  damageBySkill: Record<number, number>;
  castsBySkill: Record<number, number>;
}

export interface SimulationResult {
  durationMs: number;
  /** When the fight ended: `durationMs`, or earlier when a side fell. */
  endedAtMs: number;
  /** The team's damage to its opponent. */
  totalDamage: number;
  units: UnitResult[];
  /** The team's hits on its opponent. */
  hits: DamageHit[];
  /** Against an enemy team: who won, and each Luminary's state as it ended. */
  battle?: {
    outcome: BattleOutcome;
    fighters: FighterResult[];
    /** The enemies' damage to the team, by enemy. */
    enemyUnits: UnitResult[];
  };
  /** What the engine met but cannot run yet, with how often. */
  unsupported: Record<string, number>;
  /**
   * What the engine met that never happens in this fight, by design (against
   * the dummy the team never falls), with how often.
   */
  outOfScope: Record<string, number>;
  errors: string[];
}

const ENERGY_COST_TYPE = 12;
const GENERAL_ATTACK_SKILL_TYPE = 1;
/** `ASkill.skill_type` of Overdrives, the skills the player aims. */
const OVERDRIVE_SKILL_TYPE = 3;
/**
 * `ASkill.skilleffect_type` of support skills. A support Overdrive is aimed at
 * an ally ("select an allied Luminary"): what it does to its target is heal
 * it, buff it or take its HP, never damage. Other support skills keep the
 * dummy, as one (Siren's chord) fires at it what hits enemies.
 */
const SUPPORT_SKILL = 2;
/** `ASkillFactor.exe_time` of factors that run as their item ends. */
const AT_ITEM_END = 2;

interface BuffInstance {
  buff: BuffRow;
  caster: Unit;
  /** The scope it was gained in, which a buff it turns into is gained in too. */
  scope: Scope;
  /** Its `Buff_R` total (`record_id`). */
  record: number;
  stacks: number;
  expiresAt: number;
  mods: [prop: number, value: number][];
  /** Stat changes worked out whenever they're read, in `scope`. */
  triggers: { row: BuffTriggerRow; scope: Scope }[];
  /** What is left of its shields. */
  shield: number;
  /** Buff tags its holder can't gain while it lasts. */
  immuneTags: number[];
  /** `gain_debuff` classes it keeps from being gained. */
  blockedClasses: number[];
  /** An aura's row and the units it covers, which hear of it ending. */
  aura?: { halo: BuffHaloRow; scope: Scope; members: Unit[] };
  /** Passives it grants its holder while it lasts. */
  passives: PassiveState[];
  /** Whom its holder must attack while it lasts ([Taunt]). */
  forcedTarget?: Unit;
}

interface ActiveState {
  row: ActiveSkillRow;
  skill: SkillLoadout;
  readyAt: number;
}

interface PassiveState {
  row: PassiveSkillRow;
  skill: SkillLoadout;
  readyAt: number;
  uses: number;
  /** Who granted it through a buff, whose damage it counts as (`C`). */
  caster?: Unit;
}

/** A unit's skill states, as one skill gives them or a unit holds them. */
interface SkillStates {
  actives: ActiveState[];
  generalAttacks: ActiveState[];
  passives: PassiveState[];
}

/** A form a unit has transformed into, and what it changed. */
interface Form {
  row: TransformationRow;
  mods: [prop: number, value: number][];
  /** The skill states it swapped in, and the unit's own it suspended. */
  added: SkillStates;
  suspended: SkillStates;
}

/**
 * A boss's place in its skill rotation: the next entry, the cycle it's in, and
 * the rotation's own clock, which stops while a pausing skill is cast.
 */
interface Rotation {
  row: SkillStrategyRow;
  index: number;
  cycle: number;
  clock: number;
  clockAt: number;
  paused: boolean;
}

interface Summon {
  summoner: Unit;
  /** The summoner's skill that summoned it, which its damage is counted under. */
  skill: SkillLoadout;
  minion: MinionRow;
}

interface Unit {
  /** A number naming the unit in formulas, as in `P2==S`. */
  key: number;
  input: UnitInput;
  side: 'team' | 'enemy';
  type: UnitType;
  /** Attacks per second before buffs. */
  attackSpeed: number;
  alive: boolean;
  summon?: Summon;
  base: Map<number, number>;
  buffs: BuffInstance[];
  /** Stats it has stolen, held while the buff that stole them lasts. */
  stolen: { instance: BuffInstance; prop: number; value: number }[];
  actives: ActiveState[];
  generalAttacks: ActiveState[];
  passives: PassiveState[];
  nextGeneral: number;
  form?: Form;
  result: UnitResult;
  /** Where it stands in a battle; against the dummy, nowhere. */
  position?: { x: number; y: number };
  /** Whom it attacks in a battle. */
  target?: Unit;
  rotation?: Rotation;
}

/**
 * What a passive's trigger passes on: values `D1`.. and units `P1`.. (the unit
 * the event is about, then for HP changes its source and target).
 */
interface EventData {
  params: number[];
  units: Unit[];
}

/** What an action runs as part of, for the HP change events it causes. */
interface Origin {
  kind: number;
  id: number;
  /** The `skill_type` of the active skill behind it (3 an Overdrive). */
  skillType: number;
}

interface HitMod {
  unit: Unit;
  prop: number;
  value: number;
}

/** A projectile from its launch until it's destroyed or runs out. */
interface Projectile {
  row: ProjectileRow;
  scope: Scope;
  alive: boolean;
  /** The units its area covers, which leave it as it ends. */
  inside: Unit[];
}

interface Scope {
  actor: Unit;
  target: Unit;
  /** The buff its actions run in. */
  buff?: BuffInstance;
  /** The projectile its actions run in, or act on. */
  projectile?: Projectile;
  caster?: Unit;
  skill: SkillLoadout;
  raw?: number;
  event?: EventData;
  origin?: Origin;
}

interface QueuedEvent {
  time: number;
  order: number;
  run: () => void;
}

class EventQueue {
  private heap: QueuedEvent[] = [];
  private order = 0;

  push(time: number, run: () => void): void {
    this.heap.push({ time, order: this.order++, run });
    let index = this.heap.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!this.before(this.heap[index], this.heap[parent])) break;
      [this.heap[index], this.heap[parent]] = [
        this.heap[parent],
        this.heap[index],
      ];
      index = parent;
    }
  }

  pop(): QueuedEvent | undefined {
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0 && last) {
      this.heap[0] = last;
      let index = 0;
      for (;;) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        if (
          left < this.heap.length &&
          this.before(this.heap[left], this.heap[smallest])
        ) {
          smallest = left;
        }
        if (
          right < this.heap.length &&
          this.before(this.heap[right], this.heap[smallest])
        ) {
          smallest = right;
        }
        if (smallest === index) break;
        [this.heap[index], this.heap[smallest]] = [
          this.heap[smallest],
          this.heap[index],
        ];
        index = smallest;
      }
    }
    return top;
  }

  private before(a: QueuedEvent, b: QueuedEvent): boolean {
    return a.time < b.time || (a.time === b.time && a.order < b.order);
  }
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The value of a per-level array at a skill level, the last one past its end. */
function atLevel(values: readonly number[], level: number): number {
  if (values.length === 0) return 0;
  return values[Math.min(level, values.length) - 1];
}

/**
 * Run a fight of `team` (and `options.wyrm`) against `opponent`: a training
 * dummy that never acts and stays at full HP, or an enemy team that fights
 * back until one side falls or time runs out.
 */
export function simulate(
  tables: BattleTables,
  team: readonly UnitInput[],
  opponent: UnitInput | EnemySide,
  options: SimulationOptions,
): SimulationResult {
  const enemySide = 'units' in opponent ? opponent : undefined;
  const queue = new EventQueue();
  const random = seededRandom(options.seed ?? 1);
  const unsupported: Record<string, number> = {};
  const outOfScope: Record<string, number> = {};
  const errors: string[] = [];
  const hits: DamageHit[] = [];
  const critMultiplier =
    1 + (options.critChance ?? 0) * ((options.critDamage ?? 1) - 1);
  let now = 0;
  /** Each side's energy for Overdrives and the lock `team_cd` puts on its skills. */
  const pools = {
    team: { energy: options.energy?.start ?? 0, at: 0, lockUntil: 0 },
    enemy: { energy: options.energy?.start ?? 0, at: 0, lockUntil: 0 },
  };
  let outcome: BattleOutcome | undefined;

  let reportCount = 0;
  const report = (what: string) => {
    unsupported[what] = (unsupported[what] ?? 0) + 1;
    reportCount += 1;
  };
  const skip = (what: string) => {
    outOfScope[what] = (outOfScope[what] ?? 0) + 1;
  };
  const fail = (message: string) => {
    if (!errors.includes(message)) errors.push(message);
  };

  /** Adds the states of a skill's actives and passives to `states`. */
  const addSkillStates = (states: SkillStates, skill: SkillLoadout) => {
    for (const id of skill.activeSkillIds) {
      const row = tables.activeSkills.get(id);
      if (!row) {
        fail(`ASkill ${id} of skill ${skill.battleSkillId} is missing`);
        continue;
      }
      const state = {
        row,
        skill,
        readyAt: now + atLevel(row.cd_begin, skill.level),
      };
      if (row.skill_type === GENERAL_ATTACK_SKILL_TYPE)
        states.generalAttacks.push(state);
      else states.actives.push(state);
    }
    for (const id of skill.passiveSkillIds) {
      const row = tables.passiveSkills.get(id);
      if (!row) {
        fail(`PSkill ${id} of skill ${skill.battleSkillId} is missing`);
        continue;
      }
      states.passives.push({
        row,
        skill,
        readyAt: now + atLevel(row.cd_time_begin, skill.level),
        uses: 0,
      });
    }
  };

  let nextKey = 1;
  const makeUnit = (
    input: UnitInput,
    side: Unit['side'],
    skills: readonly SkillLoadout[] = input.loadout?.skills ?? [],
    type: UnitType = UNIT_TYPES.luminary,
    attackSpeed = input.loadout?.hero.AtkSpd ?? 1,
  ): Unit => {
    const unit: Unit = {
      key: nextKey++,
      input,
      side,
      type,
      attackSpeed,
      alive: true,
      base: new Map([
        [PROPS.unitType, type],
        [PROPS.rangeType, input.loadout?.hero.JobRangeType ?? 0],
        ...Object.entries(input.stats).map(
          ([id, v]) => [Number(id), v] as [number, number],
        ),
      ]),
      buffs: [],
      stolen: [],
      actives: [],
      generalAttacks: [],
      passives: [],
      nextGeneral: 0,
      result: { id: input.id, damage: 0, damageBySkill: {}, castsBySkill: {} },
    };
    for (const skill of skills) addSkillStates(unit, skill);
    if (enemySide && input.cell !== undefined) {
      // Each side's grid faces the other's: front rows nearest, columns lined up.
      const row = Math.floor(input.cell / FIELD.columns);
      const depth = FIELD.frontGap / 2 + row * FIELD.rowGap;
      unit.position = {
        x: side === 'team' ? -depth : depth,
        y: ((input.cell % FIELD.columns) - 1) * FIELD.columnGap,
      };
    }
    if (input.strategy) {
      const row = tables.skillStrategies.get(input.strategy);
      if (row) {
        unit.rotation = {
          row,
          index: 0,
          cycle: 0,
          clock: 0,
          clockAt: now,
          paused: false,
        };
      } else {
        fail(`Skill rotation ${input.strategy} of ${input.id} is missing`);
      }
    }
    return unit;
  };

  /** A side's Luminaries, then its wyrm, which isn't on the field to be attacked. */
  const sideUnits = (
    inputs: readonly UnitInput[],
    side: Unit['side'],
    wyrmInput?: UnitInput,
  ): Unit[] => {
    const made = inputs.map((input) => makeUnit(input, side));
    if (wyrmInput) {
      const wyrm = makeUnit(wyrmInput, side, undefined, UNIT_TYPES.wyrm);
      wyrm.base.set(PROPS.wyrmEnergyMax, WYRM_ENERGY_MAX);
      made.push(wyrm);
    }
    return made;
  };
  const units = sideUnits(team, 'team', options.wyrm);
  const enemies = enemySide
    ? sideUnits(enemySide.units, 'enemy', enemySide.wyrm)
    : [];
  const dummy = enemySide
    ? undefined
    : makeUnit(opponent as UnitInput, 'enemy');
  /** Every unit in the fight, summons included, in the order they arrived. */
  const everyone = [...units, ...enemies, ...(dummy ? [dummy] : [])];
  /** Projectiles on the field, in the order they were launched. */
  const projectiles: Projectile[] = [];
  /** Stats raised for the HP change being worked out, while there is one. */
  let hitMods: HitMod[] | undefined;
  let triggerDepth = 0;
  /** Stat changes being worked out, which don't count toward their own value. */
  const evaluatingTriggers = new Set<BuffTriggerRow>();

  const rawProp = (unit: Unit, id: number): number => {
    // The training dummy is always at full HP, so damage it takes never changes
    // what HP-based skills deal to it.
    if (unit === dummy && id === PROPS.currentHp)
      return prop(unit, PROPS.maxHp);
    let value = unit.base.get(id) ?? 0;
    for (const instance of unit.buffs) {
      for (const [prop, amount] of instance.mods) {
        if (prop === id) value += amount * instance.stacks;
      }
      // Not times the stacks: the one stacking buff with such a change counts
      // its own stacks in the formula.
      for (const { row, scope } of instance.triggers) {
        if (row.prop_id !== id || evaluatingTriggers.has(row)) continue;
        evaluatingTriggers.add(row);
        try {
          value += evaluate(row.formula, scope);
        } finally {
          evaluatingTriggers.delete(row);
        }
      }
      if (id === PROPS.shield) value += instance.shield;
    }
    for (const { instance, prop, value: amount } of unit.stolen) {
      if (prop === id) value += amount * instance.stacks;
    }
    for (const [prop, amount] of unit.form?.mods ?? []) {
      if (prop === id) value += amount;
    }
    for (const mod of hitMods ?? []) {
      if (mod.unit === unit && mod.prop === id) value += mod.value;
    }
    return value;
  };

  const buffCount = (unit: Unit, id: number): number | undefined => {
    const inClass = (test: (cls: number) => boolean) =>
      unit.buffs.filter((b) => test(b.buff.gain_debuff)).length;
    switch (id) {
      case BUFF_COUNTS.buffs:
        return inClass((cls) => BENEFICIAL_CLASSES.has(cls));
      case BUFF_COUNTS.debuffs:
        return inClass((cls) => HARMFUL_CLASSES.has(cls));
      case BUFF_COUNTS.neither:
        return inClass(
          (cls) => !BENEFICIAL_CLASSES.has(cls) && !HARMFUL_CLASSES.has(cls),
        );
    }
    if (id < BUFF_COUNTS.firstClass || id > BUFF_COUNTS.lastClass)
      return undefined;
    return inClass((cls) => cls === id - BUFF_COUNTS.firstClass + 2);
  };

  const prop = (unit: Unit, id: number): number => {
    const count = buffCount(unit, id);
    if (count !== undefined) return count;
    if (id === PROPS.hpRatio) {
      const max = prop(unit, PROPS.maxHp);
      return max > 0 ? prop(unit, PROPS.currentHp) / max : 0;
    }
    const derived = DERIVED_PROPS[id];
    if (!derived) return rawProp(unit, id);
    const [main, percent, extra] = derived;
    return (
      rawProp(unit, main) * (1 + rawProp(unit, percent) / 100) +
      rawProp(unit, extra)
    );
  };

  const buffFact = (unit: Unit, fact: string, id: number): number => {
    if (fact === 'N') {
      return unit.buffs.find((b) => b.buff.id === id)?.stacks ?? 0;
    }
    if (fact === 'T') {
      return unit.buffs.filter((b) => b.buff.buff_tag === id).length;
    }
    if (fact === 'P') {
      const count = buffCount(unit, id);
      if (count !== undefined) return count;
    }
    if (fact === 'R') {
      const instance = unit.buffs.find((b) => b.buff.id === id);
      if (!instance) return 0;
      // Where units stand isn't modelled, so no one moves: a distance total
      // ("The farther the total distance moved") stays 0.
      if (
        instance.buff.record_id === RECORDS.hpLost ||
        instance.buff.record_id === RECORDS.healing ||
        instance.buff.record_id === RECORDS.distance
      )
        return instance.record;
      report(`buff record ${instance.buff.record_id}`);
      return 0;
    }
    report(`buff fact Buff_${fact}`);
    return 0;
  };

  const scopeUnit = (scope: Scope, name: string): Unit | undefined => {
    if (name === 'S') return scope.actor;
    if (name === 'T') return scope.target;
    // `R` is the caster too: "heals for 6% of the caster's Max HP" is `R.P_2`
    // in the buffs and projectiles that use it.
    if (name === 'C' || name === 'R') return scope.caster ?? scope.actor;
    const eventUnit = /^P(\d)$/.exec(name);
    if (eventUnit && scope.event)
      return scope.event.units[Number(eventUnit[1]) - 1];
    return undefined;
  };

  /** A character's factions; summons and the dummy have none. */
  const factionsOf = (unit: Unit): readonly number[] =>
    unit.input.loadout?.hero.JobDepartment ?? [];

  const relationOf = (unit: Unit, other: Unit): number => {
    if (unit === other) return RELATIONS.self;
    return unit.side === other.side ? RELATIONS.ally : RELATIONS.enemy;
  };

  const context = (scope: Scope, depth = 0): FormulaContext => ({
    resolve(ref: FormulaRef): number {
      switch (ref.kind) {
        case 'level':
          return scope.skill.level;
        case 'raw':
          return scope.raw ?? 0;
        case 'function':
          return runFunction(ref.id, scope, depth + 1);
        case 'prop':
        case 'buff': {
          const unit = scopeUnit(scope, ref.scope);
          if (!unit) {
            report(`formula scope ${ref.scope}`);
            return 0;
          }
          if (ref.kind === 'buff') return buffFact(unit, ref.fact, ref.id);
          return ref.base ? (unit.base.get(ref.id) ?? 0) : prop(unit, ref.id);
        }
        case 'relation': {
          const unit = scopeUnit(scope, ref.scope);
          const other = scopeUnit(scope, ref.other);
          if (!unit || !other) {
            report(`formula scope ${unit ? ref.other : ref.scope}`);
            return 0;
          }
          return relationOf(unit, other);
        }
        case 'name': {
          if (UNIT_NAME.test(ref.name)) {
            const unit = scopeUnit(scope, ref.name);
            if (unit) return unit.key;
            report(`formula scope ${ref.name}`);
            return 0;
          }
          const param = /^D(\d)$/.exec(ref.name);
          if (param) return scope.event?.params[Number(param[1]) - 1] ?? 0;
          const condition = /^COND_(\d+)$/.exec(ref.name);
          if (condition)
            return checkCondition(Number(condition[1]), scope) ? 1 : 0;
          const tag = /^T\.Prj_T_(\d+)$/.exec(ref.name);
          // A unit has no projectile tags: barriers that intercept enemy
          // projectiles ("capable of intercepting up to 20 projectiles") test
          // the units they touch too.
          if (tag)
            return scope.projectile?.row.prj_tags.includes(Number(tag[1]))
              ? 1
              : 0;
          // How many units a selection picks for a unit: "When no enemy is
          // afflicted with [Cocoon]" is `RNum_S_<enemies with [Cocoon]><1`.
          const count = /^RNum_([A-Z]\d?)_(\d+)$/.exec(ref.name);
          if (count) {
            const unit = scopeUnit(scope, count[1]);
            if (unit)
              return selectTargets(Number(count[2]), {
                ...scope,
                actor: unit,
                projectile: undefined,
              }).length;
          }
          const faction = /^CampHad_([A-Z]\d?)_(\d+)$/.exec(ref.name);
          if (faction) {
            const unit = scopeUnit(scope, faction[1]);
            if (unit)
              return factionsOf(unit).includes(Number(faction[2])) ? 1 : 0;
          }
          const shared = /^CampSameNum_([A-Z]\d?)_([A-Z]\d?)$/.exec(ref.name);
          if (shared) {
            const unit = scopeUnit(scope, shared[1]);
            const other = scopeUnit(scope, shared[2]);
            if (unit && other) {
              const theirs = factionsOf(other);
              return factionsOf(unit).filter((f) => theirs.includes(f)).length;
            }
          }
          report(`formula name ${ref.name.replace(/\d+/g, 'N')}`);
          return 0;
        }
      }
    },
  });

  const evaluate = (source: string, scope: Scope, depth = 0): number => {
    try {
      return compileFormula(source)(context(scope, depth));
    } catch (error) {
      if (!(error instanceof FormulaError)) throw error;
      fail(error.message);
      return 0;
    }
  };

  const runFunction = (id: number, scope: Scope, depth: number): number => {
    const row = tables.functions.get(id);
    if (!row) {
      fail(`Shared function F_${id} is missing`);
      return 0;
    }
    if (depth > MAX_FUNCTION_DEPTH) {
      fail(`Shared function F_${id} nests too deeply`);
      return 0;
    }
    return evaluate(row.func, scope, depth);
  };

  const checkCondition = (id: number, scope: Scope): boolean => {
    const row = tables.conditions.get(id);
    if (!row) {
      fail(`Condition ${id} is missing`);
      return false;
    }
    switch (row.condition_type) {
      case 1:
        return random() < evaluate(row.random_chance, scope);
      case 2:
        return evaluate(row.func, scope) !== 0;
      case 3:
      case 4:
        // Range checks: the dummy stands within every unit's reach.
        return true;
      default:
        report(`condition type ${row.condition_type}`);
        return false;
    }
  };

  /** A condition list such as `150&&118||1018`, of condition ids. */
  const checkConditions = (conditions: string, scope: Scope): boolean => {
    const source = conditions.trim();
    if (source === '') return true;
    return (
      evaluate(
        source.replace(/\d+/g, (id) => `COND_${id}`),
        scope,
      ) !== 0
    );
  };

  const listOf = (value: string): number[] =>
    value
      .split(',')
      .filter((part) => part.trim() !== '')
      .map(Number);

  const passesFilter = (
    filter: FilterRow,
    candidate: Unit,
    scope: Scope,
  ): boolean => {
    const sides = listOf(filter.iff);
    if (sides.length > 0 && !sides.includes(relationOf(scope.actor, candidate)))
      return false;
    const kinds = listOf(filter.type_id);
    if (kinds.length > 0 && !kinds.includes(candidate.type)) return false;
    if (filter.prop_func.trim() === '') return true;
    const reported = reportCount;
    const passes =
      evaluate(filter.prop_func, {
        ...scope,
        target: candidate,
        projectile: undefined,
      }) !== 0;
    // A condition the engine can't fully read (factions, projectile counts)
    // keeps the candidate rather than guessing it away; it's counted as
    // unsupported.
    return passes || reportCount > reported;
  };

  /**
   * A weight term's value for a candidate: from `atMin` at `min` to `atMax` at
   * `max` (NAN: the lowest and highest among the candidates), as "the ally with
   * the lowest HP percentage" is `3:NAN,NAN,100,1`.
   */
  const scaledWeight = (
    spec: string,
    values: number[],
    value: number,
  ): number => {
    const [rawMin, rawMax, atMin, atMax] = spec.split(',').map(Number);
    const min = Number.isNaN(rawMin) ? Math.min(...values) : rawMin;
    const max = Number.isNaN(rawMax) ? Math.max(...values) : rawMax;
    if (max <= min) return atMin;
    const share = Math.max(0, Math.min(1, (value - min) / (max - min)));
    return atMin + share * (atMax - atMin);
  };

  /** `<key>:<weight>;...` as a map, as `weight_type` and `weight_locate` have them. */
  const keyedWeights = (spec: string | undefined): Map<number, number> => {
    const weights = new Map<number, number>();
    for (const part of (spec ?? '').split(';')) {
      const [key, weight] = part.split(':').map(Number);
      if (!Number.isNaN(key) && !Number.isNaN(weight)) weights.set(key, weight);
    }
    return weights;
  };

  /** A unit's class (`Post`, 1-6); summons and wyrms have none. */
  const classOf = (unit: Unit): number => {
    const hero = unit.input.loadout?.hero;
    return hero && 'Post' in hero ? (hero.Post ?? 0) : 0;
  };

  /**
   * Each candidate's distance term (`weight_distance`): `l` straight-line, `x`
   * across the field and `y` along it, each scaled as a weight and added. Where
   * units stand is only known in a battle; elsewhere it's the same for all.
   */
  const distanceWeights = (
    spec: string | undefined,
    candidates: Unit[],
    scope: Scope,
  ): number[] => {
    const from = scope.actor.position;
    const parts = (spec ?? '')
      .split(';')
      .map((part) => /^([lxy]):(.+)$/.exec(part.trim()))
      .filter((match) => match !== null);
    if (
      !enemySide ||
      !from ||
      parts.length === 0 ||
      candidates.some((unit) => !unit.position)
    )
      return candidates.map(() => UNPLACED_WEIGHT);
    const totals = candidates.map(() => 0);
    for (const [, axis, scale] of parts) {
      const values = candidates.map((unit) => {
        const to = unit.position as { x: number; y: number };
        const dx = Math.abs(to.x - from.x);
        const dy = Math.abs(to.y - from.y);
        return axis === 'x' ? dx : axis === 'y' ? dy : Math.hypot(dx, dy);
      });
      values.forEach((value, index) => {
        totals[index] += scaledWeight(scale, values, value);
      });
    }
    return totals;
  };

  /** Candidates ranked by the selection's weights, highest first. */
  const rankByWeight = (
    row: SelectTargetRow,
    candidates: Unit[],
    scope: Scope,
  ): Unit[] => {
    const termWeights = (
      spec: string | undefined,
      read: (unit: Unit, id: number) => number,
    ): number[] => {
      const match = /^(-?\d+):(.+)$/.exec(spec?.trim() ?? '');
      if (!match) return candidates.map(() => 0);
      const values = candidates.map((unit) => read(unit, Number(match[1])));
      return values.map((value) => scaledWeight(match[2], values, value));
    };
    const props = termWeights(row.weight_prop, (unit, id) => prop(unit, id));
    const buffs = termWeights(row.weight_buff, (unit, id) => {
      const instance = unit.buffs.find((b) => b.buff.id === id);
      return instance?.stacks ?? 0;
    });
    const types = keyedWeights(row.weight_type);
    const distances = distanceWeights(row.weight_distance, candidates, scope);
    const classes = keyedWeights(row.weight_locate);
    // A class weight scales distance, so it only means something where units
    // stand: against the dummy it weighs every candidate the same.
    const locate = (unit: Unit): number =>
      enemySide && classes.size > 0
        ? (classes.get(classOf(unit)) ?? UNPLACED_WEIGHT)
        : UNPLACED_WEIGHT;
    const formula = row.weight_func ?? '';
    const weights = candidates.map((unit, index) =>
      evaluate(
        formula.replace(/\b([PTBDL])\b(?![._])/g, (term) => {
          switch (term) {
            case 'P':
              return `(${props[index]})`;
            case 'B':
              return `(${buffs[index]})`;
            case 'T':
              return `(${types.get(unit.type) ?? 0})`;
            case 'D':
              return `(${distances[index]})`;
            default:
              return `(${locate(unit)})`;
          }
        }),
        { ...scope, target: unit, projectile: undefined },
      ),
    );
    return candidates
      .map((unit, index) => ({ unit, weight: weights[index] }))
      .sort((a, b) => b.weight - a.weight)
      .map(({ unit }) => unit);
  };

  /**
   * Candidates narrowed by the selection's filter, ranked by its weights, then
   * cut to `select_num`.
   */
  const narrow = (
    row: SelectTargetRow,
    candidates: Unit[],
    scope: Scope,
  ): Unit[] => {
    let kept = candidates;
    if (row.filter > 0) {
      const filter = tables.filters.get(row.filter);
      if (!filter) {
        fail(`Target filter ${row.filter} is missing`);
        return [];
      }
      kept = candidates.filter((unit) => passesFilter(filter, unit, scope));
    }
    if (
      row.sort_type === SORT_BY_WEIGHT &&
      (row.weight_func ?? '').trim() !== '' &&
      kept.length > 1
    )
      kept = rankByWeight(row, kept, scope);
    return row.select_num > 0 ? kept.slice(0, row.select_num) : kept;
  };

  const selectTargets = (selectId: number, scope: Scope): Unit[] => {
    if (selectId <= 0) return [scope.target];
    const row = tables.selectTargets.get(selectId);
    if (!row) {
      fail(`Target selection ${selectId} is missing`);
      return [];
    }
    const side = scope.actor.side;
    const allies = everyone.filter((unit) => unit.side === side);
    const enemies = everyone.filter((unit) => unit.side !== side);
    switch (row.source) {
      case TARGET_SOURCES.hitTarget:
      case TARGET_SOURCES.castTarget:
        return narrow(row, [scope.target], scope);
      case TARGET_SOURCES.self:
        return narrow(row, [scope.actor], scope);
      case TARGET_SOURCES.currentTarget:
      case TARGET_SOURCES.enemyTeam: {
        const target = currentTarget(scope.actor);
        return narrow(row, target ? [target] : [], scope);
      }
      case TARGET_SOURCES.allies:
        return narrow(row, allies, scope);
      case TARGET_SOURCES.enemies:
        return narrow(row, enemies, scope);
      case TARGET_SOURCES.everyone:
        return narrow(row, [...everyone], scope);
      default:
        report(`target source ${row.source}`);
        return [];
    }
  };

  const NO_SKILL: SkillLoadout = {
    battleSkillId: 0,
    skillType: 0,
    level: 1,
    activeSkillIds: [],
    passiveSkillIds: [],
  };

  /**
   * Whom a unit would attack now: the enemy its hero's `default_target_select`
   * picks among those on the field (a wyrm isn't), as the nearest weighs most.
   */
  const pickTarget = (unit: Unit): Unit | undefined => {
    const onField = everyone.filter(
      (other) => other.side !== unit.side && other.position,
    );
    if (onField.length === 0) return undefined;
    const hero = unit.input.loadout?.hero;
    const selectId =
      (hero && 'default_target_select' in hero
        ? hero.default_target_select?.[0]
        : undefined) ?? DEFAULT_TARGET_SELECT;
    const row = tables.selectTargets.get(selectId);
    if (!row) {
      fail(`Target selection ${selectId} is missing`);
      return onField[0];
    }
    const [picked] = narrow(row, onField, {
      actor: unit,
      target: unit,
      skill: NO_SKILL,
    });
    return picked ?? onField[0];
  };

  /**
   * Whom a unit attacks: against the dummy, the dummy for the team. In a battle,
   * whom a [Taunt] makes it attack, else its target while that stands, else
   * whom it would pick.
   */
  function currentTarget(unit: Unit): Unit | undefined {
    if (!enemySide) return unit.side === 'team' ? dummy : undefined;
    const forced = unit.buffs.find((b) => b.forcedTarget?.alive)?.forcedTarget;
    if (forced) return forced;
    if (unit.target?.alive) return unit.target;
    return pickTarget(unit);
  }

  /**
   * Settles whom a unit attacks before it acts, firing trigger 29 for a new
   * target and 28 when it had one before.
   */
  const aim = (unit: Unit) => {
    if (!enemySide) return;
    const next = currentTarget(unit);
    if (next === unit.target) return;
    const previous = unit.target;
    unit.target = next;
    if (!next) return;
    const event: EventData = { params: [], units: [unit, next] };
    if (previous) emit(TARGET_SWITCH_TRIGGER, unit, event);
    emit(TRIGGERS.targetTaken, unit, event);
  };

  /** Projectiles on the field that a selection's filter keeps. */
  const fieldProjectiles = (
    row: SelectTargetRow,
    scope: Scope,
  ): Projectile[] => {
    const filter = row.filter > 0 ? tables.filters.get(row.filter) : undefined;
    if (row.filter > 0 && !filter) {
      fail(`Target filter ${row.filter} is missing`);
      return [];
    }
    const kept = projectiles.filter((projectile) => {
      if (!filter) return true;
      const sides = listOf(filter.iff);
      if (
        sides.length > 0 &&
        !sides.includes(relationOf(scope.actor, projectile.scope.actor))
      )
        return false;
      return (
        filter.prop_func.trim() === '' ||
        evaluate(filter.prop_func, { ...scope, projectile }) !== 0
      );
    });
    return row.select_num > 0 ? kept.slice(0, row.select_num) : kept;
  };

  /**
   * The scopes a selection's actions run in: one per unit it selects, or per
   * projectile (the one they run in, or those on the field), which they act on
   * where it is.
   */
  const selectScopes = (selectId: number, scope: Scope): Scope[] => {
    const row = selectId > 0 ? tables.selectTargets.get(selectId) : undefined;
    if (row?.source === TARGET_SOURCES.projectile)
      return scope.projectile ? [scope] : [];
    if (row?.source === TARGET_SOURCES.fieldProjectiles)
      return fieldProjectiles(row, scope).map((projectile) => ({
        ...scope,
        projectile,
      }));
    return selectTargets(selectId, scope).map((target) => ({
      ...scope,
      target,
    }));
  };

  /** The unit credited with what an action does: a buff's caster, else the actor. */
  const owner = (scope: Scope): Unit => scope.caster ?? scope.actor;

  const recordDamage = (scope: Scope, amount: number) => {
    let dealer = owner(scope);
    let skillId = scope.skill.battleSkillId;
    // A summon's damage counts for its summoner, under the skill that summoned it.
    while (dealer.summon) {
      skillId = dealer.summon.skill.battleSkillId;
      dealer = dealer.summon.summoner;
    }
    const result = dealer.result;
    result.damage += amount;
    result.damageBySkill[skillId] =
      (result.damageBySkill[skillId] ?? 0) + amount;
    if (dealer.side !== 'team') return;
    hits.push({
      time: now,
      unitId: result.id,
      battleSkillId: skillId,
      damage: amount,
    });
  };

  const actionValue = (action: ActionRow, scope: Scope): number => {
    const raw = evaluate(action.action_param, scope);
    // The limit caps the value's size, as in "3% of the target's Max HP, at most
    // 100% of own Attack".
    if (action.action_param_limit.trim() === '') return raw;
    const limit = Math.abs(evaluate(action.action_param_limit, scope));
    return Math.sign(raw) * Math.min(Math.abs(raw), limit);
  };

  const changeProp = (
    action: ActionRow,
    scope: Scope,
    fn = action.other_param,
  ) => {
    if (action.action_param_id === PROPS.currentHp) {
      changeHp(action, scope, fn);
      return;
    }
    const { target } = scope;
    let value = actionValue(action, scope);
    const before = target.base.get(action.action_param_id) ?? 0;
    if (action.action_param_id === PROPS.wyrmEnergy) {
      const max = prop(target, PROPS.wyrmEnergyMax);
      value = Math.min(max, Math.max(0, before + value)) - before;
    }
    // Onto the value before buffs, which keep their own share until they end.
    target.base.set(action.action_param_id, before + value);
    propChanged(target, owner(scope), action.action_param_id, value);
  };

  const propChanged = (unit: Unit, by: Unit, id: number, change: number) => {
    if (change === 0) return;
    emit(TRIGGERS.propChanged, unit, {
      params: [change, id],
      units: [unit, by, unit],
    });
  };

  /** Take up to `loss` from the target's shields; returns what is left of it. */
  const absorb = (target: Unit, loss: number): number => {
    let left = loss;
    for (const instance of [...target.buffs]) {
      if (left <= 0) break;
      if (instance.shield <= 0) continue;
      const taken = Math.min(instance.shield, left);
      instance.shield -= taken;
      left -= taken;
      if (instance.shield <= 0)
        endBuff(target, instance, BUFF_END_REASONS.broken);
    }
    return left;
  };

  const changeHp = (action: ActionRow, scope: Scope, fn: number) => {
    if (fn > 0 && !HP_FUNCTIONS.has(fn)) {
      report(`hp change through F_${fn}`);
      return;
    }
    const dealer = owner(scope);
    const { target, origin } = scope;
    // A hit that lands after its target fell (a projectile still flying, a
    // step already under way) finds no one.
    if (!target.alive) return;
    const critChance = options.critChance ?? 0;
    // Damage counts crits as their expected value; the crit flag that passives
    // react to is rolled, so they fire about as often as crits land.
    const crit =
      CRIT_FUNCTIONS.has(fn) && critChance > 0 && random() < critChance;
    const flags = HIT_FLAGS.landed | (crit ? HIT_FLAGS.crit : 0);
    const event = (amount: number, about: Unit): EventData => ({
      params: [
        amount,
        fn,
        flags,
        origin?.kind ?? 0,
        origin?.id ?? 0,
        origin?.skillType ?? 0,
      ],
      units: [about, dealer, target],
    });
    const outer = hitMods;
    const mods: HitMod[] = [];
    hitMods = mods;
    let change: number;
    try {
      const before = rawProp(target, PROPS.currentHp);
      emit(TRIGGERS.beforeDealing, dealer, event(before, dealer));
      emit(TRIGGERS.beforeTaking, target, event(before, target));
      const raw = actionValue(action, scope);
      change = raw;
      if (fn > 0) {
        change = runFunction(fn, { ...scope, raw }, 0);
        if (CRIT_FUNCTIONS.has(fn)) change *= critMultiplier;
      }
      const bonus = mods
        .filter((mod) => mod.prop === RESULT_BONUS_PROP)
        .reduce((sum, mod) => sum + mod.value, 0);
      if (change < 0) change = Math.min(0, change - bonus);
      else if (change > 0) change = Math.max(0, change + bonus);
    } finally {
      hitMods = outer;
    }
    if (change < 0 && target.side !== dealer.side) {
      recordDamage(scope, -change);
    }
    let fell = false;
    if (target !== dummy) {
      const before = rawProp(target, PROPS.currentHp);
      const hp = before + (change < 0 ? -absorb(target, -change) : change);
      target.base.set(
        PROPS.currentHp,
        Math.max(0, Math.min(prop(target, PROPS.maxHp), hp)),
      );
      fell = change < 0 && hp <= 0;
      const actual = rawProp(target, PROPS.currentHp) - before;
      propChanged(target, dealer, PROPS.currentHp, actual);
      // HP lost is what's actually lost ("for each certain amount of HP
      // lost"); healing received is the heal's amount, since the team is mostly
      // at full HP.
      for (const instance of target.buffs) {
        if (instance.buff.record_id === RECORDS.hpLost && actual < 0)
          instance.record += actual;
        if (instance.buff.record_id === RECORDS.healing && change > 0)
          instance.record += change;
      }
    }
    // After a change, D1 is the change itself for trigger 7 ("heals for 40% of
    // the damage dealt" is `D1*(-0.4)`) and the target's HP before it for
    // trigger 8 (the damage dealt is `D1-P3.P_1`).
    emit(TRIGGERS.afterChange, dealer, event(change, dealer));
    emit(
      TRIGGERS.afterDealing,
      dealer,
      event(rawProp(target, PROPS.currentHp) - change, dealer),
    );
    // The unit taking it hears of it as well, with `D1` the change and `P3` the
    // dealer ("steals the attacker's Attack" reads `P3`). Every hit lands here,
    // so trigger 10's dodges ("each time damage is dodged", `D3%4<2`) never come.
    const taken: EventData = {
      params: event(change, target).params,
      units: [target, target, dealer],
    };
    emit(TRIGGERS.attacked, target, taken);
    emit(TRIGGERS.taken, target, taken);
    // A summon brought to 0 HP is defeated. Against the dummy the team doesn't
    // fall: a Luminary at 0 HP fights on ("Dies after attacking" too). In a
    // battle, a unit hears of the fatal hit first ("When receiving fatal
    // damage"), and falls unless that brought its HP back.
    if (fell && target.alive) {
      if (target.summon) leave(target);
      else if (!enemySide) skip('defeating a Luminary');
      else {
        emit(FATAL_DAMAGE_TRIGGER, target, taken);
        if (rawProp(target, PROPS.currentHp) <= 0) leave(target);
      }
    }
  };

  // D5 is why a buff ended: 2 broken (shields), 3 dispelled. Dispels don't
  // happen against the dummy, and the value for running out or being spent
  // isn't known, so it's 0.
  const buffEvent = (
    holder: Unit,
    buff: BuffRow,
    caster: Unit,
    reason: number = BUFF_END_REASONS.other,
  ): EventData => ({
    params: [buff.id, buff.buff_tag, 0, buff.gain_debuff, reason],
    units: [holder, caster, holder],
  });

  const endBuff = (
    holder: Unit,
    instance: BuffInstance,
    reason: number = BUFF_END_REASONS.other,
  ) => {
    holder.buffs = holder.buffs.filter((b) => b !== instance);
    instance.caster.stolen = instance.caster.stolen.filter(
      (steal) => steal.instance !== instance,
    );
    if (instance.passives.length > 0) {
      holder.passives = holder.passives.filter(
        (passive) => !instance.passives.includes(passive),
      );
    }
    if (instance.aura) {
      const { halo, scope, members } = instance.aura;
      for (const member of members) {
        if (member.alive) runAuraLogic(halo.logic_out, scope, member);
      }
    }
    emit(
      TRIGGERS.buffEnded,
      holder,
      buffEvent(holder, instance.buff, instance.caster, reason),
    );
  };

  /** Remove a buff from the target, or only `stacks` of it. */
  const removeBuff = (action: ActionRow, scope: Scope, stacks?: number) => {
    const { target } = scope;
    const instance = target.buffs.find(
      (b) => b.buff.id === action.action_param_id,
    );
    if (!instance) return;
    if (stacks !== undefined && instance.stacks > stacks) {
      instance.stacks -= stacks;
      return;
    }
    endBuff(target, instance);
  };

  const addBuff = (buffId: number, scope: Scope) => {
    const buff = tables.buffs.get(buffId);
    if (!buff) {
      fail(`Buff ${buffId} is missing`);
      return;
    }
    const { target } = scope;
    if (
      target.buffs.some(
        (b) =>
          b.immuneTags.includes(buff.buff_tag) ||
          b.blockedClasses.includes(buff.gain_debuff),
      )
    )
      return;
    const life = atLevel(buff.life_circle, scope.skill.level);
    const expiresAt = life > 0 ? now + life : Number.POSITIVE_INFINITY;
    const existing = target.buffs.find((b) => b.buff.id === buff.id);
    if (existing) {
      if (buff.overlay_type === OVERLAY_STACKING) {
        existing.stacks = Math.min(
          existing.stacks + 1,
          Math.max(1, atLevel(buff.overlay_num_max, scope.skill.level)),
        );
      }
      existing.expiresAt = expiresAt;
    } else {
      const instance: BuffInstance = {
        buff,
        caster: owner(scope),
        scope,
        record: 0,
        stacks: 1,
        expiresAt,
        mods: [],
        triggers: [],
        shield: 0,
        immuneTags: [],
        blockedClasses: [],
        passives: [],
      };
      target.buffs.push(instance);
      // In a buff's formulas `S` and `C` are its caster and `T` the unit holding
      // it: a damage-over-time buff on an enemy scales with `S.P_2`, the caster's
      // Max HP, as its skill text says.
      const caster = owner(scope);
      const buffScope: Scope = {
        ...scope,
        caster,
        actor: caster,
        target,
        buff: instance,
        origin: {
          kind: SOURCE_KINDS.buff,
          id: buff.id,
          skillType: scope.origin?.skillType ?? 0,
        },
      };
      for (const factorId of buff.buff_factor) {
        startBuffFactor(factorId, instance, buffScope);
      }
    }
    emit(TRIGGERS.buffGained, target, buffEvent(target, buff, owner(scope)));
    // At full stacks it turns into another buff ("When possessing 6 stacks of
    // the same color Elemental Alchemy, consumes them and applies the
    // corresponding buff").
    const held = target.buffs.find((b) => b.buff.id === buff.id);
    if (
      held &&
      buff.jump_full_target_buffid > 0 &&
      held.stacks >=
        Math.max(1, atLevel(buff.overlay_num_max, scope.skill.level))
    ) {
      endBuff(target, held);
      addBuff(buff.jump_full_target_buffid, scope);
      return;
    }
    scheduleExpiry(target, buff, expiresAt);
  };

  const scheduleExpiry = (holder: Unit, buff: BuffRow, at: number) => {
    if (!Number.isFinite(at)) return;
    const expire = () => {
      const instance = holder.buffs.find((b) => b.buff.id === buff.id);
      if (!instance || instance.expiresAt > now) return;
      endBuff(holder, instance);
      // As its time runs out it can turn into another buff ("then after 5s,
      // restores HP").
      if (buff.jump_over_target_buffid > 0)
        addBuff(buff.jump_over_target_buffid, instance.scope);
    };
    // A buff ends after what else is due that moment: skills mark a choice
    // with a buff lasting exactly as long as the steps before the one that
    // checks it (Xuanwu's 200 ms "melee ally chosen" marker, then two 100 ms
    // steps).
    queue.push(at, () => queue.push(now, expire));
  };

  const extendBuff = (action: ActionRow, scope: Scope) => {
    const instance = scope.target.buffs.find(
      (b) => b.buff.id === action.action_param_id,
    );
    if (!instance || !Number.isFinite(instance.expiresAt)) return;
    instance.expiresAt += actionValue(action, scope);
    scheduleExpiry(scope.target, instance.buff, instance.expiresAt);
  };

  /** Remove the target's buffs with a `buff_tag`, oldest first, up to `limit`. */
  const removeTagged = (tag: number, scope: Scope, limit = Infinity) => {
    const tagged = scope.target.buffs.filter((b) => b.buff.buff_tag === tag);
    for (const instance of tagged.slice(0, limit))
      endBuff(scope.target, instance);
  };

  const steal = (action: ActionRow, scope: Scope) => {
    const instance = scope.buff;
    if (!instance) {
      report('stat steal outside a buff');
      return;
    }
    const value = actionValue(action, scope);
    instance.mods.push([action.action_param_id, -value]);
    instance.caster.stolen.push({
      instance,
      prop: action.action_param_id,
      value,
    });
  };

  const startBuffFactor = (
    factorId: number,
    instance: BuffInstance,
    scope: Scope,
  ) => {
    const factor = tables.buffFactors.get(factorId);
    if (!factor) {
      fail(`Buff factor ${factorId} is missing`);
      return;
    }
    switch (factor.factor_type) {
      case BUFF_FACTOR_TYPES.propMods:
      case BUFF_FACTOR_TYPES.statBuff:
        for (const term of factor.factor_param.split('#')) {
          const [propId, value] = term.split(';');
          if (propId === undefined || value === undefined) {
            fail(`Buff factor ${factorId} has a malformed term "${term}"`);
            continue;
          }
          instance.mods.push([Number(propId), evaluate(value, scope)]);
        }
        return;
      case BUFF_FACTOR_TYPES.shield: {
        const [formula, fn] = factor.factor_param.split(';');
        if (formula === undefined || fn === undefined) {
          fail(`Buff factor ${factorId} has a malformed shield`);
          return;
        }
        const raw = evaluate(formula, scope);
        instance.shield += Math.max(
          0,
          Number(fn) > 0 ? runFunction(Number(fn), { ...scope, raw }, 0) : raw,
        );
        return;
      }
      case BUFF_FACTOR_TYPES.propFormula:
        for (const term of factor.factor_param.split('#')) {
          const at = term.indexOf(';');
          if (at < 0) {
            fail(`Buff factor ${factorId} has a malformed term "${term}"`);
            continue;
          }
          instance.triggers.push({
            row: {
              id: factorId,
              prop_id: Number(term.slice(0, at)),
              formula: term.slice(at + 1),
            },
            scope: { ...scope, actor: scope.target },
          });
        }
        return;
      case BUFF_FACTOR_TYPES.immunity:
        instance.immuneTags.push(...listOf(factor.factor_param));
        return;
      case BUFF_FACTOR_TYPES.buffBlock:
        instance.blockedClasses.push(...listOf(factor.factor_param));
        return;
      // Whom a unit attacks: against the dummy the team only has the dummy to
      // attack. In a battle the holder attacks whom the selection picks
      // ([Taunt]: 3, the caster) while the buff lasts.
      case BUFF_FACTOR_TYPES.forcedTarget: {
        if (!enemySide) return;
        const [forced] = selectTargets(Number(factor.factor_param), scope);
        if (forced && forced.side !== scope.target.side)
          instance.forcedTarget = forced;
        return;
      }
      // Where the possessing caster rides isn't modelled.
      case BUFF_FACTOR_TYPES.possess:
        return;
      // The dummy never hits anyone, so there's no damage to redirect.
      case BUFF_FACTOR_TYPES.redirectDamage:
        if (enemySide) report(`buff factor type ${factor.factor_type}`);
        else skip('redirecting damage');
        return;
      // The dummy never acts, so sealing its skills changes nothing; a seal on
      // anyone else isn't run.
      case BUFF_FACTOR_TYPES.seal:
        if (scope.target !== dummy)
          report(`buff factor type ${factor.factor_type}`);
        return;
      case BUFF_FACTOR_TYPES.aura: {
        const halo = tables.buffHalos.get(Number(factor.factor_param));
        if (!halo) {
          fail(`Aura ${factor.factor_param} is missing`);
          return;
        }
        const filter = tables.filters.get(halo.collide_target_filter);
        if (halo.collide_target_filter > 0 && !filter) {
          fail(`Target filter ${halo.collide_target_filter} is missing`);
          return;
        }
        // The aura is centred on its holder (`S`); where units stand isn't
        // modelled, so it covers everyone its filter lets in.
        const auraScope: Scope = { ...scope, actor: scope.target };
        const members = everyone.filter(
          (unit) => !filter || passesFilter(filter, unit, auraScope),
        );
        instance.aura = { halo, scope: auraScope, members };
        for (const member of members) {
          runAuraLogic(halo.logic_in, auraScope, member);
        }
        return;
      }
      case BUFF_FACTOR_TYPES.grantSkill: {
        const row = tables.battleSkills.get(Number(factor.factor_param));
        if (!row) {
          fail(
            `Skill ${factor.factor_param} of buff factor ${factorId} is missing`,
          );
          return;
        }
        instance.passives.push(...grantedPassives(row, scope));
        scope.target.passives.push(...instance.passives);
        preparePassives(scope.target, instance.passives);
        return;
      }
      case BUFF_FACTOR_TYPES.propTrigger: {
        const row = tables.buffTriggers.get(Number(factor.factor_param));
        if (!row) {
          fail(`Buff trigger ${factor.factor_param} is missing`);
          return;
        }
        // `S` is the unit holding the buff ("while in [Wild]" is
        // `S.Buff_T_103`), which buffs granted to allies make plain.
        instance.triggers.push({
          row,
          scope: { ...scope, actor: scope.target },
        });
        return;
      }
      case BUFF_FACTOR_TYPES.timedActions: {
        const runs = Math.max(1, factor.exe_loop_num_max);
        for (let run = 0; run < runs; run += 1) {
          const at = now + factor.exe_begin_time + run * factor.exe_loop_circle;
          queue.push(at, () => {
            if (!scope.target.buffs.includes(instance)) return;
            // Selection 3 (self) is the buff's caster, as a marker the aimed
            // ally's buff gives back to the caster.
            for (const each of selectScopes(factor.select_target, scope)) {
              for (const actionId of factor.action) runAction(actionId, each);
            }
          });
        }
        return;
      }
      default:
        report(`buff factor type ${factor.factor_type}`);
    }
  };

  /**
   * Run a projectile logic row from `at`: every `exe_loop_circle` ms up to
   * `exe_loop_num_max` times (-1 for as long as the projectile lasts), reaching
   * each unit at most `exe_single_num_max` times. Rows run as it ends
   * (`ending`) run though it's gone.
   */
  const runProjectileLogic = (
    projectile: Projectile,
    logicId: number,
    at: number,
    target = projectile.scope.target,
    ending = false,
  ) => {
    const logic = tables.projectileLogic.get(logicId);
    if (!logic) {
      fail(`Projectile logic ${logicId} is missing`);
      return;
    }
    const runs =
      logic.exe_loop_circle > 0 && logic.exe_loop_num_max !== 0
        ? logic.exe_loop_num_max
        : 1;
    const reached = new Map<Unit, number>();
    let done = 0;
    const run = () => {
      if (!ending && !projectile.alive) return;
      for (const each of selectScopes(logic.select_target, {
        ...projectile.scope,
        target,
      })) {
        const times = reached.get(each.target) ?? 0;
        if (logic.exe_single_num_max >= 0 && times >= logic.exe_single_num_max)
          continue;
        reached.set(each.target, times + 1);
        for (const actionId of logic.action) runAction(actionId, each);
      }
      done += 1;
      if (runs < 0 || done < runs) queue.push(now + logic.exe_loop_circle, run);
    };
    queue.push(at + logic.exe_delay, run);
  };

  const launchProjectile = (action: ActionRow, scope: Scope) => {
    const row = tables.projectiles.get(action.action_param_id);
    if (!row) {
      fail(`Projectile ${action.action_param_id} is missing`);
      return;
    }
    const projectile: Projectile = {
      row,
      scope,
      alive: true,
      inside: [],
    };
    projectile.scope = {
      ...scope,
      projectile,
      origin: {
        kind: SOURCE_KINDS.projectile,
        id: row.id,
        skillType: scope.origin?.skillType ?? 0,
      },
    };
    projectiles.push(projectile);
    const start = now + row.prj_delay_duration;
    // Travel time is not modelled: the projectile hits as it is created.
    for (const logicId of [...row.logic_create, ...row.logic_trigger])
      runProjectileLogic(projectile, logicId, start);
    if (row.logic_in.length > 0) {
      const filter =
        row.collide_target_filter > 0
          ? tables.filters.get(row.collide_target_filter)
          : undefined;
      if (row.collide_target_filter > 0 && !filter)
        fail(`Target filter ${row.collide_target_filter} is missing`);
      queue.push(start, () => {
        if (!projectile.alive) return;
        // Where units stand isn't modelled, so as with an aura its area covers
        // every unit its filter lets in.
        projectile.inside = everyone.filter(
          (unit) => !filter || passesFilter(filter, unit, projectile.scope),
        );
        for (const unit of projectile.inside) {
          for (const logicId of row.logic_in)
            runProjectileLogic(projectile, logicId, now, unit);
        }
      });
    }
    // A duration of 0 or less lasts until something destroys it.
    const life = atLevel(row.prj_duration, scope.skill.level);
    if (life > 0) queue.push(start + life, () => endProjectile(projectile));
  };

  const endProjectile = (projectile: Projectile) => {
    if (!projectile.alive) return;
    projectile.alive = false;
    projectiles.splice(projectiles.indexOf(projectile), 1);
    for (const unit of projectile.inside) {
      if (!unit.alive) continue;
      for (const logicId of projectile.row.logic_out)
        runProjectileLogic(projectile, logicId, now, unit, true);
    }
    for (const logicId of projectile.row.logic_destroy)
      runProjectileLogic(projectile, logicId, now, undefined, true);
  };

  /** Run an aura's logic rows for one unit it covers. */
  function runAuraLogic(
    logicIds: readonly number[],
    scope: Scope,
    member: Unit,
  ) {
    for (const logicId of logicIds) {
      const logic = tables.buffHaloLogic.get(logicId);
      if (!logic) {
        fail(`Aura logic ${logicId} is missing`);
        continue;
      }
      for (const each of selectScopes(logic.select_target, {
        ...scope,
        target: member,
      })) {
        for (const actionId of logic.action) runAction(actionId, each);
      }
    }
  }

  const dispel = (action: ActionRow, scope: Scope) => {
    const classes = listOf(action.action_param);
    let left =
      action.other_param2 > 0 ? action.other_param2 : Number.POSITIVE_INFINITY;
    for (const instance of [...scope.target.buffs]) {
      if (left <= 0) return;
      const { buff } = instance;
      if (
        !classes.includes(buff.gain_debuff) ||
        buff.dispel_power <= 0 ||
        buff.dispel_power > action.other_param
      )
        continue;
      endBuff(scope.target, instance, BUFF_END_REASONS.dispelled);
      left -= 1;
    }
  };

  const changeCooldowns = (action: ActionRow, scope: Scope, sign: 1 | -1) => {
    const id = action.action_param_id;
    const value = actionValue(action, scope);
    const { target } = scope;
    for (const state of [...target.actives, ...target.generalAttacks]) {
      const matches =
        id < SKILL_TYPE_LIMIT
          ? state.row.skill_type === id
          : state.row.id === id;
      if (!matches) continue;
      if (sign < 0 && action.other_param === COOLDOWN_PERCENT) {
        state.readyAt -= (Math.max(0, state.readyAt - now) * value) / 100;
      } else {
        state.readyAt += sign * value * 1000;
      }
    }
  };

  const addRandomBuffs = (action: ActionRow, scope: Scope) => {
    const pool: [buffId: number, weight: number][] = [];
    for (const term of action.action_param.split('#')) {
      const [buffId, weight] = term.split('_').map(Number);
      if (!Number.isFinite(buffId) || !Number.isFinite(weight)) {
        fail(`Action ${action.id} has a malformed buff "${term}"`);
        return;
      }
      if (weight > 0) pool.push([buffId, weight]);
    }
    for (let n = Math.max(1, action.action_param_id); n > 0; n -= 1) {
      const total = pool.reduce((sum, [, weight]) => sum + weight, 0);
      if (total <= 0) return;
      let roll = random() * total;
      const index = pool.findIndex(([, weight]) => (roll -= weight) < 0);
      const [[buffId]] = pool.splice(index < 0 ? pool.length - 1 : index, 1);
      addBuff(buffId, scope);
    }
  };

  const runAction = (actionId: number, scope: Scope) => {
    const action = tables.actions.get(actionId);
    if (!action) {
      fail(`Action ${actionId} is missing`);
      return;
    }
    if (!checkConditions(action.condition, scope)) return;
    switch (action.action_type) {
      case ACTION_TYPES.changeProp:
        changeProp(action, scope);
        return;
      case ACTION_TYPES.transform:
        transform(scope.target, action.action_param_id);
        return;
      case ACTION_TYPES.grantSkill: {
        const row = tables.battleSkills.get(action.action_param_id);
        if (!row) {
          fail(
            `Skill ${action.action_param_id} of action ${action.id} is missing`,
          );
          return;
        }
        const passives = grantedPassives(row, scope);
        scope.target.passives.push(...passives);
        preparePassives(scope.target, passives);
        return;
      }
      case ACTION_TYPES.changePropAsIs:
        changeProp(action, scope, 0);
        return;
      case ACTION_TYPES.randomBuffs:
        addRandomBuffs(action, scope);
        return;
      case ACTION_TYPES.dispel:
        dispel(action, scope);
        return;
      case ACTION_TYPES.steal:
        steal(action, scope);
        return;
      case ACTION_TYPES.extendBuff:
        extendBuff(action, scope);
        return;
      case ACTION_TYPES.removeTagged:
        removeTagged(action.action_param_id, scope, action.other_param);
        return;
      case ACTION_TYPES.removeAllTagged:
        removeTagged(action.action_param_id, scope);
        return;
      case ACTION_TYPES.addProp:
        changeProp(action, scope, 0);
        return;
      case ACTION_TYPES.shortenCooldown:
        changeCooldowns(action, scope, -1);
        return;
      case ACTION_TYPES.delayCooldown:
        changeCooldowns(action, scope, 1);
        return;
      case ACTION_TYPES.hitProp:
        if (!hitMods) {
          report('stat raised outside an HP change');
          return;
        }
        hitMods.push({
          unit: scope.target,
          prop: action.action_param_id,
          value: actionValue(action, scope),
        });
        return;
      case ACTION_TYPES.addBuff:
        addBuff(action.action_param_id, scope);
        return;
      case ACTION_TYPES.summon:
        summon(action, scope);
        return;
      case ACTION_TYPES.defeat:
        // Against the dummy only summons leave the fight: the dummy and the
        // team stay.
        if (scope.target.summon || enemySide) leave(scope.target);
        else skip('defeating a Luminary');
        return;
      case ACTION_TYPES.removeBuff:
        if (action.other_param !== 0) {
          report(`buff removal mode ${action.other_param}`);
          return;
        }
        removeBuff(action, scope);
        return;
      case ACTION_TYPES.removeStacks: {
        const instance = scope.target.buffs.find(
          (b) => b.buff.id === action.action_param_id,
        );
        if (!instance) return;
        const spent = Math.min(
          instance.stacks,
          Math.max(1, action.other_param),
        );
        removeBuff(action, scope, spent);
        const { buff } = instance;
        emit(TRIGGERS.stacksSpent, scope.target, {
          params: [buff.id, buff.buff_tag, spent, buff.gain_debuff],
          units: [scope.target, owner(scope), scope.target],
        });
        return;
      }
      case ACTION_TYPES.projectile:
        launchProjectile(action, scope);
        return;
      case ACTION_TYPES.destroyProjectile: {
        // It ends once what's due at this moment has run, as the other rows
        // of the hit that destroys it still land.
        const { projectile } = scope;
        if (projectile) queue.push(now, () => endProjectile(projectile));
        return;
      }
      // Where units stand or how they're posed (launched, knocked down) isn't
      // modelled. In a battle being launched or knocked down stops a unit
      // acting, which isn't run.
      case ACTION_TYPES.move:
      case ACTION_TYPES.attackState: {
        if (enemySide && action.action_type === ACTION_TYPES.attackState)
          report('control state');
        // Where units go isn't modelled, but being moved fires trigger 37.
        const moveId =
          action.action_type === ACTION_TYPES.move
            ? action.action_param_id
            : (tables.attackStates.get(action.action_param_id)
                ?.move_action_id ?? 0);
        const move = tables.moves.get(moveId);
        if (move)
          emit(TRIGGERS.displaced, scope.target, {
            params: [move.move_type],
            units: [scope.target, owner(scope), scope.target],
          });
        return;
      }
      case ACTION_TYPES.launch:
      case ACTION_TYPES.knockBack:
      case ACTION_TYPES.pull:
      case ACTION_TYPES.moveCaster:
      case ACTION_TYPES.aimOverdrive:
        return;
      // The dummy never acts, so control states ([Taunt], "cannot move") change
      // nothing against it; in a battle they aren't run. Attack variants are
      // picked afresh at every cast, so restarting an attack as a new form
      // begins changes nothing.
      case ACTION_TYPES.controlState:
        if (enemySide) report('control state');
        return;
      case ACTION_TYPES.restartAttack:
        return;
      // Whom a unit attacks: against the dummy the team only ever has the
      // dummy. In a battle the target attacks whom the selection picks ("all
      // Mummies on the field charge at the designated target").
      case ACTION_TYPES.commandTarget:
      case ACTION_TYPES.takeTarget: {
        if (!enemySide) return;
        const [picked] = selectTargets(action.action_param_id, scope);
        if (picked && picked.side !== scope.target.side)
          scope.target.target = picked;
        return;
      }
      // Once a forced target ends, whom a unit attacks is settled afresh as it
      // next acts.
      case ACTION_TYPES.releaseTarget:
        return;
      default:
        report(`action type ${action.action_type}`);
    }
  };

  const attackSpeed = (unit: Unit): number =>
    unit.attackSpeed * (1 + prop(unit, PROPS.attackSpeedPercent) / 100);

  const currentEnergy = (side: Unit['side']): number => {
    if (!options.energy) return Number.POSITIVE_INFINITY;
    const pool = pools[side];
    pool.energy = Math.min(
      options.energy.max,
      pool.energy + ((now - pool.at) / 1000) * options.energy.perSecond,
    );
    pool.at = now;
    return pool.energy;
  };

  /**
   * Whom a skill is cast at: the unit's target, or for an Overdrive the ally
   * auto battle aims it at (`UltraSkill`: Xuanwu's "Can select 1 melee ally"
   * picks the one with the highest Attack). A support Overdrive aimed otherwise
   * goes to the Luminary with the lowest share of its HP, as most support texts
   * have it. With no target, nothing is cast.
   */
  const castTarget = (
    unit: Unit,
    row: ActiveSkillRow,
    skill: SkillLoadout,
  ): Unit | undefined => {
    const target = currentTarget(unit);
    if (row.skill_type !== OVERDRIVE_SKILL_TYPE) return target;
    const aim = tables.ultraSkills.get(row.id);
    const aimRow = aim && tables.selectTargets.get(aim.auto_select_info);
    // Overdrives aimed at an enemy or a spot (around the caster, at the target)
    // land on the unit's target.
    if (
      aimRow?.source === TARGET_SOURCES.allies ||
      aimRow?.source === TARGET_SOURCES.everyone
    ) {
      const [picked] = selectTargets(aimRow.id, {
        actor: unit,
        target: target ?? unit,
        skill,
      });
      if (picked) return picked;
    }
    if (row.skilleffect_type !== SUPPORT_SKILL) return target;
    const allies = everyone.filter(
      (other) => other.side === unit.side && other.type === UNIT_TYPES.luminary,
    );
    return allies.reduce(
      (lowest, other) =>
        prop(other, PROPS.hpRatio) < prop(lowest, PROPS.hpRatio)
          ? other
          : lowest,
      allies[0] ?? unit,
    );
  };

  const cast = (unit: Unit, state: ActiveState) => {
    const { row, skill } = state;
    const scale =
      row.attack_speed_flag === 1 &&
      row.skill_type === GENERAL_ATTACK_SKILL_TYPE
        ? 1 / attackSpeed(unit)
        : 1;
    const result = unit.result;
    result.castsBySkill[skill.battleSkillId] =
      (result.castsBySkill[skill.battleSkillId] ?? 0) + 1;
    state.readyAt = now + atLevel(row.cd_duration, skill.level);
    if (row.team_cd > 0) pools[unit.side].lockUntil = now + row.team_cd;
    if (options.energy && row.cost_type === ENERGY_COST_TYPE) {
      currentEnergy(unit.side);
      pools[unit.side].energy -= row.cost;
    }
    if (row.cost_type === WYRM_ENERGY_COST_TYPE) {
      unit.base.set(PROPS.wyrmEnergy, prop(unit, PROPS.wyrmEnergy) - row.cost);
      propChanged(unit, unit, PROPS.wyrmEnergy, -row.cost);
    }
    if (
      unit.type === UNIT_TYPES.luminary &&
      row.skill_type === OVERDRIVE_SKILL_TYPE
    )
      giveWyrmEnergy(unit, skill);
    for (const actionId of row.cost_action) {
      runAction(actionId, { actor: unit, target: unit, skill });
    }
    const target = castTarget(unit, row, skill) ?? unit;
    const scope: Scope = { actor: unit, target, skill };
    const castEvent: EventData = {
      params: [0, row.id, row.skill_type],
      units: [unit, unit, target],
    };
    emit(TRIGGERS.castStart, unit, castEvent);
    const startedAt = now;
    const finish = () => {
      const at = Math.max(startedAt + 1, now);
      queue.push(at, () => {
        if (unit.alive) emit(TRIGGERS.castEnd, unit, castEvent);
      });
      queue.push(at, () => think(unit));
    };
    const runStep = (index: number) => {
      if (index >= row.step_list.length) {
        finish();
        return;
      }
      const item = tables.activeSkillItems.get(row.step_list[index]);
      if (!item) {
        fail(`ASkill item ${row.step_list[index]} is missing`);
        runStep(index + 1);
        return;
      }
      const itemScope: Scope = {
        ...scope,
        origin: {
          kind: SOURCE_KINDS.skill,
          id: item.id,
          skillType: row.skill_type,
        },
      };
      // Checked as the step begins, since earlier steps set what it checks
      // (the buff that marks "a melee ally was chosen"); a step whose
      // conditions fail is skipped and takes no time.
      if (!checkConditions(item.conditions, itemScope)) {
        runStep(index + 1);
        return;
      }
      const stepEvent: EventData = {
        params: [0, row.id, row.skill_type, item.id],
        units: [unit, unit, target],
      };
      emit(TRIGGERS.stepStart, unit, stepEvent);
      for (const factorId of item.askill_factor_id) {
        const factor = tables.activeSkillFactors.get(factorId);
        if (!factor) {
          fail(`ASkill factor ${factorId} is missing`);
          continue;
        }
        const runs = Math.max(1, factor.exe_num_max);
        for (let run = 0; run < runs; run += 1) {
          const start =
            factor.exe_time === AT_ITEM_END
              ? item.duration
              : factor.delay_time + run * factor.loop_circle_time;
          const at = now + start * scale;
          queue.push(at, () => {
            if (!unit.alive) return;
            for (const each of selectScopes(factor.select_target, itemScope)) {
              for (const actionId of factor.action) runAction(actionId, each);
            }
          });
        }
      }
      queue.push(now + item.duration * scale, () => {
        if (unit.alive) emit(TRIGGERS.stepEnd, unit, stepEvent);
        runStep(index + 1);
      });
    };
    runStep(0);
  };

  const noStates = (): SkillStates => ({
    actives: [],
    generalAttacks: [],
    passives: [],
  });

  /** Takes the states `drop` picks out of `list` and adds `add`, in place. */
  const swapStates = <T>(list: T[], drop: (state: T) => boolean, add: T[]) => {
    list.splice(
      0,
      list.length,
      ...list.filter((state) => !drop(state)),
      ...add,
    );
  };

  /** Ends a unit's transformation: the skills it suspended come back. */
  const endForm = (unit: Unit) => {
    const form = unit.form;
    if (!form) return;
    unit.form = undefined;
    const { added, suspended } = form;
    swapStates(
      unit.actives,
      (s) => added.actives.includes(s),
      suspended.actives,
    );
    swapStates(
      unit.generalAttacks,
      (s) => added.generalAttacks.includes(s),
      suspended.generalAttacks,
    );
    swapStates(
      unit.passives,
      (s) => added.passives.includes(s),
      suspended.passives,
    );
  };

  /**
   * Transforms a unit, ending the form it is in first: a form with no skills or
   * stats of its own (Arachne's return to [Human Form]) only ends it.
   */
  /**
   * A granted skill's passives. Their damage counts for whoever granted them,
   * under the skill that did, as a summon's does ("grants an ally a light orb
   * ... the orb fires").
   */
  const grantedPassives = (
    row: BattleSkillRow,
    scope: Scope,
  ): PassiveState[] => {
    const skill = {
      ...battleSkillLoadout(row, scope.skill.level),
      battleSkillId: scope.skill.battleSkillId,
    };
    return skill.passiveSkillIds.flatMap((id) => {
      const passiveRow = tables.passiveSkills.get(id);
      if (!passiveRow) {
        fail(`PSkill ${id} of skill ${row.id} is missing`);
        return [];
      }
      return [
        {
          row: passiveRow,
          skill,
          readyAt: now + atLevel(passiveRow.cd_time_begin, skill.level),
          uses: 0,
          caster: owner(scope),
        },
      ];
    });
  };

  const transform = (unit: Unit, id: number) => {
    const row = tables.transformations.get(id);
    if (!row) {
      fail(`Transformation ${id} is missing`);
      return;
    }
    endForm(unit);
    const form: Form = {
      row,
      mods: row.modify_prop_id.map((prop, i) => [
        prop,
        row.modify_prop_value[i] ?? 0,
      ]),
      added: noStates(),
      suspended: noStates(),
    };
    const hangup = new Set(row.skill_hangup);
    // Passives a buff granted stay: only the unit's own skills are suspended.
    const suspends = (state: { skill: SkillLoadout; caster?: Unit }) =>
      !state.caster && hangup.has(state.skill.battleSkillId);
    form.suspended.actives = unit.actives.filter(suspends);
    form.suspended.generalAttacks = unit.generalAttacks.filter(suspends);
    form.suspended.passives = unit.passives.filter(suspends);
    const levels = new Map(
      (unit.input.loadout?.skills ?? []).map((skill) => [
        skill.battleSkillId,
        skill.level,
      ]),
    );
    for (const pair of row.skill_add) {
      const [added, replaced] = pair.split('-').map(Number);
      const skillRow = tables.battleSkills.get(added);
      if (!skillRow) {
        fail(`Skill ${added} of transformation ${id} is missing`);
        continue;
      }
      // Its damage counts under the skill it replaces, at that skill's level:
      // [Bloodferno Form]'s basic attacks are still "Basic Attack".
      addSkillStates(form.added, {
        ...battleSkillLoadout(skillRow, levels.get(replaced) ?? 1),
        battleSkillId: replaced,
      });
    }
    swapStates(unit.actives, suspends, form.added.actives);
    swapStates(unit.generalAttacks, suspends, form.added.generalAttacks);
    swapStates(unit.passives, suspends, form.added.passives);
    unit.form = form;
    preparePassives(unit, form.added.passives);
    queue.push(now + row.duration, () => {
      if (unit.form === form) endForm(unit);
    });
  };

  const affordable = (unit: Unit, row: ActiveSkillRow): boolean => {
    if (row.cost_type === WYRM_ENERGY_COST_TYPE)
      return prop(unit, PROPS.wyrmEnergy) >= row.cost;
    return (
      !options.energy ||
      row.cost_type !== ENERGY_COST_TYPE ||
      currentEnergy(unit.side) >= row.cost
    );
  };

  /** A Luminary's Overdrive gives the wyrms on its side 1 Wyrm Energy. */
  const giveWyrmEnergy = (unit: Unit, skill: SkillLoadout) => {
    const hasWyrm = everyone.some(
      (other) =>
        other.alive &&
        other.side === unit.side &&
        other.type === UNIT_TYPES.wyrm,
    );
    if (!hasWyrm) return;
    const factor = tables.activeSkillFactors.get(WYRM_ENERGY_FACTOR);
    if (!factor) {
      fail(`ASkill factor ${WYRM_ENERGY_FACTOR} (Wyrm Energy) is missing`);
      return;
    }
    const scope: Scope = { actor: unit, target: unit, skill };
    for (const each of selectScopes(factor.select_target, scope)) {
      for (const actionId of factor.action) runAction(actionId, each);
    }
  };

  const usable = (unit: Unit, state: ActiveState): boolean => {
    const target = castTarget(unit, state.row, state.skill);
    return (
      target !== undefined &&
      checkConditions(state.row.conditions, {
        actor: unit,
        target,
        skill: state.skill,
      })
    );
  };

  /** A rotation entry's skill: the unit's own state for it, else a new one. */
  const rotationState = (
    unit: Unit,
    activeId: number,
    battleSkillId: number,
  ): ActiveState | undefined => {
    const own = [...unit.actives, ...unit.generalAttacks].find(
      (state) => state.row.id === activeId,
    );
    if (own) return own;
    const row = tables.activeSkills.get(activeId);
    const skillRow = tables.battleSkills.get(battleSkillId);
    if (!row || !skillRow) {
      fail(`Rotation skill ${activeId} (${battleSkillId}) is missing`);
      return undefined;
    }
    const level =
      unit.input.loadout?.skills.find((s) => s.battleSkillId === battleSkillId)
        ?.level ?? 1;
    return { row, skill: battleSkillLoadout(skillRow, level), readyAt: 0 };
  };

  /**
   * A boss casts its rotation's entries as its clock reaches them, one after
   * another, cycle after cycle; the clock stops while a pausing entry is cast.
   */
  const followRotation = (unit: Unit, rotation: Rotation) => {
    // A unit thinks again as its cast ends, so a pause ends here.
    if (!rotation.paused) rotation.clock += now - rotation.clockAt;
    rotation.clockAt = now;
    rotation.paused = false;
    const { row } = rotation;
    const count = row.ASkillList.length;
    const period = row.SkillStrategyPeriod;
    if (count === 0 || (rotation.cycle > 0 && period <= 0)) {
      queue.push(now + IDLE_RETRY_MS, () => think(unit));
      return;
    }
    const due =
      (row.SkillISelectStrategyTime[rotation.index] ?? 0) +
      rotation.cycle * period;
    if (rotation.clock < due) {
      queue.push(now + (due - rotation.clock), () => think(unit));
      return;
    }
    const state = rotationState(
      unit,
      row.ASkillList[rotation.index],
      row.BattleSkillList[rotation.index] ?? 0,
    );
    rotation.paused = row.StrategyTimePauseFlag[rotation.index] === 1;
    rotation.index += 1;
    if (rotation.index >= count) {
      rotation.index = 0;
      rotation.cycle += 1;
    }
    if (state) cast(unit, state);
    else queue.push(now + IDLE_RETRY_MS, () => think(unit));
  };

  const think = (unit: Unit) => {
    if (now >= options.durationMs || outcome || !unit.alive) return;
    aim(unit);
    if (unit.rotation) {
      followRotation(unit, unit.rotation);
      return;
    }
    const ready = unit.actives
      .filter(
        (state) =>
          state.readyAt <= now &&
          (state.row.team_cd === 0 || pools[unit.side].lockUntil <= now) &&
          affordable(unit, state.row) &&
          usable(unit, state),
      )
      .sort((a, b) => b.row.priority - a.row.priority);
    let state = ready[0];
    if (!state) {
      // General attacks without conditions take turns; conditions pick variants.
      const generals = unit.generalAttacks.filter((general) =>
        usable(unit, general),
      );
      state = generals[unit.nextGeneral % generals.length];
      unit.nextGeneral += 1;
    }
    if (!state) {
      queue.push(now + IDLE_RETRY_MS, () => think(unit));
      return;
    }
    cast(unit, state);
  };

  /** A passive factor's scopes: "hit target" picks one of the event's units. */
  const passiveScopes = (
    factor: PassiveSkillFactorRow,
    scope: Scope,
  ): Scope[] => {
    const row = tables.selectTargets.get(factor.select_target);
    if (row?.source === TARGET_SOURCES.hitTarget && scope.event) {
      const unit =
        scope.event.units[Math.max(1, factor.select_target_point) - 1];
      return unit
        ? narrow(row, [unit], scope).map((target) => ({ ...scope, target }))
        : [];
    }
    return selectScopes(factor.select_target, scope);
  };

  const runPassive = (
    holder: Unit,
    passive: PassiveState,
    event?: EventData,
  ) => {
    const { row, skill } = passive;
    if (passive.readyAt > now) return;
    if (row.exe_num_max >= 0 && passive.uses >= row.exe_num_max) return;
    const scope: Scope = {
      actor: holder,
      target: holder,
      caster: passive.caster,
      skill,
      event,
      origin: { kind: SOURCE_KINDS.passive, id: row.id, skillType: 0 },
    };
    if (!checkConditions(row.conditions, scope)) return;
    const chance =
      row.probability.length > 0 ? atLevel(row.probability, skill.level) : 1;
    if (chance < 1 && random() >= chance) return;
    passive.uses += 1;
    passive.readyAt = now + atLevel(row.cd_time, skill.level);
    for (const factorId of row.pskill_factor) {
      const factor = tables.passiveSkillFactors.get(factorId);
      if (!factor) {
        fail(`PSkill factor ${factorId} is missing`);
        continue;
      }
      const run = () => {
        if (!checkConditions(factor.conditions, scope)) return;
        for (const each of passiveScopes(factor, scope)) {
          for (const actionId of factor.action) runAction(actionId, each);
        }
      };
      // Run at once when there is no delay: a passive that fires before an HP
      // change has to raise its stats before the change is worked out.
      if (factor.delay_time > 0) queue.push(now + factor.delay_time, run);
      else run();
    }
  };

  /** Run the passives that `trigger` fires for an event about `subject`. */
  function emit(trigger: number, subject: Unit, event: EventData) {
    if (triggerDepth >= MAX_TRIGGER_DEPTH) {
      report('passives triggering each other too deeply');
      return;
    }
    triggerDepth += 1;
    try {
      // A copy: passives can summon units or end them.
      for (const holder of [...everyone]) {
        if (!holder.alive) continue;
        for (const passive of holder.passives) {
          const { row } = passive;
          if (row.trigger_event !== trigger) continue;
          const relations = row.trigger_limit_relation;
          if (
            relations.length > 0 &&
            !relations.includes(relationOf(holder, subject))
          ) {
            continue;
          }
          const entities = row.trigger_limit_entity_detail_type;
          if (
            entities.length > 0 &&
            !entities.includes(ENTITY_DETAILS[subject.type])
          ) {
            continue;
          }
          runPassive(holder, passive, event);
        }
      }
    } finally {
      triggerDepth -= 1;
    }
  }

  const startEvent = (unit: Unit): EventData => ({ params: [], units: [unit] });

  /** Report passives the engine can't run, and start their timers. */
  function preparePassives(holder: Unit, passives = holder.passives) {
    for (const passive of passives) {
      const trigger = passive.row.trigger_event;
      // Fatal damage and target switches only happen in a battle.
      if (trigger === FATAL_DAMAGE_TRIGGER) {
        if (!enemySide) skip('fatal damage');
      } else if (trigger === TARGET_SWITCH_TRIGGER) {
        if (!enemySide) skip('switching targets');
      } else if (!SUPPORTED_TRIGGERS.has(trigger)) {
        report(`passive trigger ${trigger}`);
      } else if (trigger === TRIGGERS.timer) {
        queue.push(now + passive.row.timer, () => {
          if (holder.alive && holder.passives.includes(passive))
            runPassive(holder, passive);
        });
      }
    }
  }

  /**
   * A unit leaves the fight when it is defeated, and a summon also when its time
   * runs out or a newer one replaces it. Each counts as being defeated, so
   * effects such as "after a Mummy is defeated" fire; who defeated it (`P2`) is
   * left out.
   */
  const leave = (unit: Unit) => {
    if (!unit.alive) return;
    const event: EventData = { params: [], units: [unit] };
    emit(TRIGGERS.defeated, unit, event);
    emit(TRIGGERS.left, unit, event);
    unit.alive = false;
    unit.buffs = [];
    everyone.splice(everyone.indexOf(unit), 1);
  };

  function summon(action: ActionRow, scope: Scope) {
    const minion = tables.minions.get(action.action_param_id);
    if (!minion) {
      fail(`Summon ${action.action_param_id} is missing`);
      return;
    }
    const summoner = owner(scope);
    const { level } = scope.skill;
    const present = everyone.filter(
      (unit) =>
        unit.summon?.summoner === summoner && unit.summon.minion === minion,
    );
    if (minion.limit_num > 0 && present.length >= minion.limit_num) {
      if (minion.replace_type !== REPLACE_OLDEST) return;
      leave(present[0]);
    }
    const skills: SkillLoadout[] = [];
    for (const id of minion.skills) {
      const row = tables.battleSkills.get(id);
      if (!row) {
        fail(`Skill ${id} of summon ${minion.id} is missing`);
        continue;
      }
      skills.push(battleSkillLoadout(row, level));
    }
    const unit = makeUnit(
      { id: `${summoner.input.id} summon ${minion.id}`, stats: {} },
      summoner.side,
      skills,
      UNIT_TYPES.summon,
      minion.AtkSpd,
    );
    unit.summon = { summoner, skill: scope.skill, minion };
    // Summon texts agree that a summon gets 100% of its summoner's stats but
    // the ones listed, which get their share of the summoner's current value
    // ("inherits 80% of Attack, 20% of HP, and 100% of other stats").
    for (const [id, value] of summoner.base) {
      if (
        id !== PROPS.currentHp &&
        id !== PROPS.unitType &&
        id !== PROPS.rangeType
      )
        unit.base.set(id, value);
    }
    for (const attrId of minion.inherit_props) {
      const attr = tables.minionAttrs.get(attrId);
      if (!attr) {
        fail(`Summon stat share ${attrId} is missing`);
        continue;
      }
      unit.base.set(
        attr.prop,
        rawProp(summoner, attr.prop) *
          atLevel(attr.inherit_prop_percents, level),
      );
    }
    for (const [id, value] of minion.attr) {
      unit.base.set(id, (unit.base.get(id) ?? 0) + value);
    }
    unit.base.set(PROPS.currentHp, prop(unit, PROPS.maxHp));
    everyone.push(unit);
    minion.buff_ids.forEach((buffId, index) => {
      const buffScope: Scope = {
        actor: unit,
        target: unit,
        skill: { ...scope.skill, level: minion.buff_levels[index] ?? 1 },
      };
      const stacks = Math.max(1, minion.buff_overlays[index] ?? 1);
      for (let stack = 0; stack < stacks; stack += 1) {
        addBuff(buffId, buffScope);
      }
    });
    preparePassives(unit);
    for (const trigger of START_TRIGGERS) {
      for (const passive of unit.passives) {
        if (passive.row.trigger_event === trigger)
          runPassive(unit, passive, startEvent(unit));
      }
    }
    emit(TRIGGERS.summoned, unit, { params: [], units: [unit, summoner] });
    emit(TRIGGERS.summonEntered, unit, {
      params: [],
      units: [unit, summoner],
    });
    if (dummy)
      emit(TRIGGERS.targetTaken, unit, { params: [], units: [unit, dummy] });
    else aim(unit);
    const life = atLevel(minion.live_duration, level);
    if (life > 0) queue.push(now + life, () => leave(unit));
    queue.push(now + Math.max(0, minion.birth_duration), () => think(unit));
  }

  for (const unit of [...units, ...enemies]) {
    if (!unit.base.has(PROPS.currentHp)) {
      unit.base.set(PROPS.currentHp, prop(unit, PROPS.maxHp));
    }
  }
  for (const holder of everyone) preparePassives(holder);
  // Start passives fire for their holder alone (`P1`); their relation limits
  // name whom their effects reach (as "grants allied Luminaries ...").
  for (const trigger of START_TRIGGERS) {
    for (const holder of everyone) {
      for (const passive of holder.passives) {
        if (passive.row.trigger_event === trigger)
          runPassive(holder, passive, startEvent(holder));
      }
    }
  }
  if (dummy) {
    for (const unit of units) {
      emit(TRIGGERS.targetTaken, unit, { params: [], units: [unit, dummy] });
    }
  } else {
    for (const unit of [...units, ...enemies]) aim(unit);
  }
  for (const unit of [...units, ...enemies]) queue.push(0, () => think(unit));

  /** A side stands while one of its Luminaries does; summons and wyrms don't count. */
  const stands = (side: Unit['side']) =>
    everyone.some(
      (unit) => unit.side === side && unit.type === UNIT_TYPES.luminary,
    );
  let endedAtMs = options.durationMs;
  for (let event = queue.pop(); event; event = queue.pop()) {
    if (event.time > options.durationMs) break;
    now = event.time;
    event.run();
    if (!enemySide) continue;
    if (!stands('enemy')) outcome = 'win';
    else if (!stands('team')) outcome = 'loss';
    if (outcome) {
      endedAtMs = now;
      break;
    }
  }

  const unitResults = units.map((unit) => unit.result);
  const fighter = (unit: Unit): FighterResult => ({
    id: unit.input.id,
    side: unit.side,
    alive: unit.alive,
    hp: unit.alive ? rawProp(unit, PROPS.currentHp) : 0,
    maxHp: prop(unit, PROPS.maxHp),
  });
  return {
    durationMs: options.durationMs,
    endedAtMs,
    totalDamage: unitResults.reduce((sum, unit) => sum + unit.damage, 0),
    units: unitResults,
    hits,
    battle: enemySide && {
      outcome: outcome ?? 'timeout',
      fighters: [...units, ...enemies]
        .filter((unit) => unit.type === UNIT_TYPES.luminary)
        .map(fighter),
      enemyUnits: enemies.map((unit) => unit.result),
    },
    unsupported,
    outOfScope,
    errors,
  };
}
