/**
 * A battle simulator that runs the game's skill data: a team of characters
 * against a training dummy that never acts. Rules come from the battle tables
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
import type { CharacterLoadout, SkillLoadout } from './loadout.ts';
import type {
  ActionRow,
  ActiveSkillRow,
  BattleTables,
  BuffRow,
  PassiveSkillRow,
} from './tables.ts';

/** Property ids (Prop) the engine reads or writes itself. */
export const PROPS = {
  currentHp: 1,
  maxHp: 2,
  defenseGrowth: 28,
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

/** Shared functions (UniversalFunction) a property change can go through. */
const DAMAGE_FUNCTIONS = new Set([1, 2, 3, 7, 8, 9]);
const CRIT_FUNCTIONS = new Set([1, 2, 7, 8]);

/** `PSkill.trigger_event` of passives that run once when the battle starts. */
const BATTLE_START_TRIGGER = 30;

const ACTION_TYPES = {
  changeProp: 2,
  addBuff: 5,
  projectile: 7,
  destroyProjectile: 8,
  addProp: 28,
} as const;

const BUFF_FACTOR_TYPES = { timedActions: 1, propMods: 2 } as const;

/** `UniversalSelectTarget.source` values. */
const TARGET_SOURCES = {
  hitTarget: 1,
  projectile: 2,
  self: 3,
  castTarget: 5,
  allies: 8,
  enemies: 10,
} as const;

const OVERLAY_STACKING = 2;
/** How long a unit with nothing it can cast waits before looking again. */
const IDLE_RETRY_MS = 100;
const MAX_FUNCTION_DEPTH = 32;

export interface UnitInput {
  id: string;
  /** Property values by Prop id, such as the main stats 1001-1005. */
  stats: Readonly<Record<number, number>>;
  loadout?: CharacterLoadout;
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
  totalDamage: number;
  units: UnitResult[];
  hits: DamageHit[];
  /** What the engine met but cannot run yet, with how often. */
  unsupported: Record<string, number>;
  errors: string[];
}

const ENERGY_COST_TYPE = 12;
const GENERAL_ATTACK_SKILL_TYPE = 1;

interface BuffInstance {
  buff: BuffRow;
  caster: Unit;
  stacks: number;
  expiresAt: number;
  mods: [prop: number, value: number][];
}

interface ActiveState {
  row: ActiveSkillRow;
  skill: SkillLoadout;
  readyAt: number;
}

interface Unit {
  input: UnitInput;
  side: 'team' | 'enemy';
  base: Map<number, number>;
  buffs: BuffInstance[];
  actives: ActiveState[];
  generalAttacks: ActiveState[];
  nextGeneral: number;
  result: UnitResult;
}

interface EventData {
  params: number[];
  units: Unit[];
}

interface Scope {
  actor: Unit;
  target: Unit;
  caster?: Unit;
  skill: SkillLoadout;
  raw?: number;
  event?: EventData;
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

export function simulate(
  tables: BattleTables,
  team: readonly UnitInput[],
  dummy: UnitInput,
  options: SimulationOptions,
): SimulationResult {
  const queue = new EventQueue();
  const random = seededRandom(options.seed ?? 1);
  const unsupported: Record<string, number> = {};
  const errors: string[] = [];
  const hits: DamageHit[] = [];
  const critMultiplier =
    1 + (options.critChance ?? 0) * ((options.critDamage ?? 1) - 1);
  let now = 0;
  let energy = options.energy?.start ?? 0;
  let energyAt = 0;
  let teamSkillLockUntil = 0;

  const report = (what: string) => {
    unsupported[what] = (unsupported[what] ?? 0) + 1;
  };
  const fail = (message: string) => {
    if (!errors.includes(message)) errors.push(message);
  };

  const makeUnit = (input: UnitInput, side: Unit['side']): Unit => {
    const unit: Unit = {
      input,
      side,
      base: new Map(
        Object.entries(input.stats).map(([id, v]) => [Number(id), v]),
      ),
      buffs: [],
      actives: [],
      generalAttacks: [],
      nextGeneral: 0,
      result: { id: input.id, damage: 0, damageBySkill: {}, castsBySkill: {} },
    };
    for (const skill of input.loadout?.skills ?? []) {
      for (const id of skill.activeSkillIds) {
        const row = tables.activeSkills.get(id);
        if (!row) {
          fail(`ASkill ${id} of skill ${skill.battleSkillId} is missing`);
          continue;
        }
        const state = {
          row,
          skill,
          readyAt: atLevel(row.cd_begin, skill.level),
        };
        if (row.skill_type === GENERAL_ATTACK_SKILL_TYPE)
          unit.generalAttacks.push(state);
        else unit.actives.push(state);
      }
    }
    return unit;
  };

  const units = team.map((input) => makeUnit(input, 'team'));
  const enemy = makeUnit(dummy, 'enemy');

  const rawProp = (unit: Unit, id: number): number => {
    // The training dummy is always at full HP, so damage it takes never changes
    // what HP-based skills deal to it.
    if (unit === enemy && id === PROPS.currentHp)
      return prop(unit, PROPS.maxHp);
    let value = unit.base.get(id) ?? 0;
    for (const instance of unit.buffs) {
      for (const [prop, amount] of instance.mods) {
        if (prop === id) value += amount * instance.stacks;
      }
    }
    return value;
  };

  const prop = (unit: Unit, id: number): number => {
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
    report(`buff fact Buff_${fact}`);
    return 0;
  };

  const scopeUnit = (scope: Scope, name: string): Unit | undefined => {
    if (name === 'S') return scope.actor;
    if (name === 'T') return scope.target;
    if (name === 'C') return scope.caster ?? scope.actor;
    const eventUnit = /^P(\d)$/.exec(name);
    if (eventUnit && scope.event)
      return scope.event.units[Number(eventUnit[1]) - 1];
    return undefined;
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
          return ref.kind === 'prop'
            ? prop(unit, ref.id)
            : buffFact(unit, ref.fact, ref.id);
        }
        case 'name': {
          const param = /^D(\d)$/.exec(ref.name);
          if (param) return scope.event?.params[Number(param[1]) - 1] ?? 0;
          const condition = /^COND_(\d+)$/.exec(ref.name);
          if (condition)
            return checkCondition(Number(condition[1]), scope) ? 1 : 0;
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

  const selectTargets = (selectId: number, scope: Scope): Unit[] => {
    if (selectId <= 0) return [scope.target];
    const row = tables.selectTargets.get(selectId);
    if (!row) {
      fail(`Target selection ${selectId} is missing`);
      return [];
    }
    const side = scope.actor.side;
    const allies = side === 'team' ? units : [enemy];
    const enemies = side === 'team' ? [enemy] : units;
    const limit = (list: Unit[]) =>
      row.select_num > 0 ? list.slice(0, row.select_num) : list;
    switch (row.source) {
      case TARGET_SOURCES.hitTarget:
      case TARGET_SOURCES.castTarget:
        return [scope.target];
      case TARGET_SOURCES.projectile:
        return [];
      case TARGET_SOURCES.self:
        return [scope.actor];
      case TARGET_SOURCES.allies:
        return limit(allies);
      case TARGET_SOURCES.enemies:
        return limit(enemies);
      default:
        report(`target source ${row.source}`);
        return [];
    }
  };

  /** The unit credited with what an action does: a buff's caster, else the actor. */
  const owner = (scope: Scope): Unit => scope.caster ?? scope.actor;

  const recordDamage = (scope: Scope, amount: number) => {
    const result = owner(scope).result;
    const skillId = scope.skill.battleSkillId;
    result.damage += amount;
    result.damageBySkill[skillId] =
      (result.damageBySkill[skillId] ?? 0) + amount;
    hits.push({
      time: now,
      unitId: result.id,
      battleSkillId: skillId,
      damage: amount,
    });
  };

  const changeProp = (action: ActionRow, scope: Scope) => {
    let raw = evaluate(action.action_param, scope);
    // The limit caps the value's size, as in "3% of the target's Max HP, at most
    // 100% of own Attack".
    if (action.action_param_limit.trim() !== '') {
      const limit = Math.abs(evaluate(action.action_param_limit, scope));
      raw = Math.sign(raw) * Math.min(Math.abs(raw), limit);
    }
    const { target } = scope;
    if (action.action_param_id !== PROPS.currentHp) {
      target.base.set(
        action.action_param_id,
        rawProp(target, action.action_param_id) + raw,
      );
      return;
    }
    const fn = action.other_param;
    let change = raw;
    if (fn > 0) {
      if (!DAMAGE_FUNCTIONS.has(fn)) {
        report(`hp change through F_${fn}`);
        return;
      }
      change = runFunction(fn, { ...scope, raw }, 0);
      if (CRIT_FUNCTIONS.has(fn)) change *= critMultiplier;
    }
    if (change < 0 && target.side !== owner(scope).side) {
      recordDamage(scope, -change);
    }
    if (target !== enemy) {
      const hp = rawProp(target, PROPS.currentHp) + change;
      target.base.set(PROPS.currentHp, Math.min(prop(target, PROPS.maxHp), hp));
    }
  };

  const addBuff = (action: ActionRow, scope: Scope) => {
    const buff = tables.buffs.get(action.action_param_id);
    if (!buff) {
      fail(`Buff ${action.action_param_id} is missing`);
      return;
    }
    const { target } = scope;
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
        stacks: 1,
        expiresAt,
        mods: [],
      };
      target.buffs.push(instance);
      // In a buff's formulas `S` and `C` are its caster and `T` the unit holding
      // it: a damage-over-time buff on an enemy scales with `S.P_2`, the caster's
      // Max HP, as its skill text says.
      const caster = owner(scope);
      const buffScope: Scope = { ...scope, caster, actor: caster, target };
      for (const factorId of buff.buff_factor) {
        startBuffFactor(factorId, instance, buffScope);
      }
    }
    if (Number.isFinite(expiresAt)) {
      queue.push(expiresAt, () => {
        const instance = target.buffs.find((b) => b.buff.id === buff.id);
        if (instance && instance.expiresAt <= now) {
          target.buffs = target.buffs.filter((b) => b !== instance);
        }
      });
    }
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
        for (const term of factor.factor_param.split('#')) {
          const [propId, value] = term.split(';');
          if (propId === undefined || value === undefined) {
            fail(`Buff factor ${factorId} has a malformed term "${term}"`);
            continue;
          }
          instance.mods.push([Number(propId), evaluate(value, scope)]);
        }
        return;
      case BUFF_FACTOR_TYPES.timedActions: {
        const runs = Math.max(1, factor.exe_loop_num_max);
        for (let run = 0; run < runs; run += 1) {
          const at = now + factor.exe_begin_time + run * factor.exe_loop_circle;
          queue.push(at, () => {
            if (!scope.target.buffs.includes(instance)) return;
            for (const actionId of factor.action) runAction(actionId, scope);
          });
        }
        return;
      }
      default:
        report(`buff factor type ${factor.factor_type}`);
    }
  };

  const launchProjectile = (action: ActionRow, scope: Scope) => {
    const projectile = tables.projectiles.get(action.action_param_id);
    if (!projectile) {
      fail(`Projectile ${action.action_param_id} is missing`);
      return;
    }
    // Travel time is not modelled: the projectile hits as it is created.
    for (const logicId of [
      ...projectile.logic_create,
      ...projectile.logic_trigger,
    ]) {
      const logic = tables.projectileLogic.get(logicId);
      if (!logic) {
        fail(`Projectile logic ${logicId} is missing`);
        continue;
      }
      queue.push(now + logic.exe_delay, () => {
        for (const target of selectTargets(logic.select_target, scope)) {
          for (const actionId of logic.action)
            runAction(actionId, { ...scope, target });
        }
      });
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
      case ACTION_TYPES.addProp:
        changeProp(action, scope);
        return;
      case ACTION_TYPES.addBuff:
        addBuff(action, scope);
        return;
      case ACTION_TYPES.projectile:
        launchProjectile(action, scope);
        return;
      case ACTION_TYPES.destroyProjectile:
        return;
      default:
        report(`action type ${action.action_type}`);
    }
  };

  const attackSpeed = (unit: Unit): number =>
    (unit.input.loadout?.hero.AtkSpd ?? 1) *
    (1 + prop(unit, PROPS.attackSpeedPercent) / 100);

  const currentEnergy = (): number => {
    if (!options.energy) return Number.POSITIVE_INFINITY;
    energy = Math.min(
      options.energy.max,
      energy + ((now - energyAt) / 1000) * options.energy.perSecond,
    );
    energyAt = now;
    return energy;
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
    if (row.team_cd > 0) teamSkillLockUntil = now + row.team_cd;
    if (options.energy && row.cost_type === ENERGY_COST_TYPE)
      energy -= row.cost;
    const scope: Scope = { actor: unit, target: enemy, skill };
    let offset = 0;
    for (const itemId of row.step_list) {
      const item = tables.activeSkillItems.get(itemId);
      if (!item) {
        fail(`ASkill item ${itemId} is missing`);
        continue;
      }
      for (const factorId of item.askill_factor_id) {
        const factor = tables.activeSkillFactors.get(factorId);
        if (!factor) {
          fail(`ASkill factor ${factorId} is missing`);
          continue;
        }
        const runs = Math.max(1, factor.exe_num_max);
        for (let run = 0; run < runs; run += 1) {
          const at =
            now +
            (offset + factor.delay_time + run * factor.loop_circle_time) *
              scale;
          queue.push(at, () => {
            for (const target of selectTargets(factor.select_target, scope)) {
              for (const actionId of factor.action)
                runAction(actionId, { ...scope, target });
            }
          });
        }
      }
      offset += item.duration;
    }
    return Math.max(1, offset * scale);
  };

  const affordable = (row: ActiveSkillRow): boolean =>
    !options.energy ||
    row.cost_type !== ENERGY_COST_TYPE ||
    currentEnergy() >= row.cost;

  const usable = (unit: Unit, state: ActiveState): boolean =>
    checkConditions(state.row.conditions, {
      actor: unit,
      target: enemy,
      skill: state.skill,
    });

  const think = (unit: Unit) => {
    if (now >= options.durationMs) return;
    const ready = unit.actives
      .filter(
        (state) =>
          state.readyAt <= now &&
          (state.row.team_cd === 0 || teamSkillLockUntil <= now) &&
          affordable(state.row) &&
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
    const busy = cast(unit, state);
    queue.push(now + busy, () => think(unit));
  };

  const startPassive = (
    unit: Unit,
    row: PassiveSkillRow,
    skill: SkillLoadout,
  ) => {
    if (row.trigger_event !== BATTLE_START_TRIGGER) {
      report(`passive trigger ${row.trigger_event}`);
      return;
    }
    const scope: Scope = { actor: unit, target: unit, skill };
    if (!checkConditions(row.conditions, scope)) return;
    for (const factorId of row.pskill_factor) {
      const factor = tables.passiveSkillFactors.get(factorId);
      if (!factor) {
        fail(`PSkill factor ${factorId} is missing`);
        continue;
      }
      queue.push(now + factor.delay_time, () => {
        if (!checkConditions(factor.conditions, scope)) return;
        for (const target of selectTargets(factor.select_target, scope)) {
          for (const actionId of factor.action)
            runAction(actionId, { ...scope, target });
        }
      });
    }
  };

  for (const unit of units) {
    if (!unit.base.has(PROPS.currentHp)) {
      unit.base.set(PROPS.currentHp, prop(unit, PROPS.maxHp));
    }
    for (const skill of unit.input.loadout?.skills ?? []) {
      for (const id of skill.passiveSkillIds) {
        const row = tables.passiveSkills.get(id);
        if (row) startPassive(unit, row, skill);
        else fail(`PSkill ${id} of skill ${skill.battleSkillId} is missing`);
      }
    }
    queue.push(0, () => think(unit));
  }

  for (let event = queue.pop(); event; event = queue.pop()) {
    if (event.time > options.durationMs) break;
    now = event.time;
    event.run();
  }

  const unitResults = units.map((unit) => unit.result);
  return {
    durationMs: options.durationMs,
    totalDamage: unitResults.reduce((sum, unit) => sum + unit.damage, 0),
    units: unitResults,
    hits,
    unsupported,
    errors,
  };
}
