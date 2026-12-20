# Battle simulator

An engine that runs the game's own skill data. Rules come from the battle
tables and from watching fights. Where the data doesn't say how something works,
the engine follows an assumption listed below. Anything it can't run yet is
counted in the result rather than guessed. It runs a team of up to six
characters and a wyrm, with the units they summon, against a training dummy
that never acts, or against an enemy team that fights back: a story stage, a
Trial floor, a Heart Trial or a boss, by its game battle.

## Modules

| File                    | Role                                                                                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tables.ts`             | Types for the battle tables in `data/global/battle/` (exported by the data repository's `dtdata mine battle-data`), loading them and indexing them by id.                                                                                                              |
| `formula.ts`            | The tables' expression language: parse once, evaluate many times.                                                                                                                                                                                                      |
| `loadout.ts`            | A character's battle skills at a star, with a level for each skill type; a wyrm's at its star, with its wyrmspells.                                                                                                                                                    |
| `engine.ts`             | `simulate()`: a timeline of events in milliseconds.                                                                                                                                                                                                                    |
| `stat-preset.ts`        | Characters' stats from the stat files in `data/global/` (`class-stats`, `class-peak-levels`, `character-stats`, `star-levels`), and the star names the page offers.                                                                                                    |
| `gear-relic-bonuses.ts` | Gear, set, Gear Resonance and relic bonuses (from `gear`, `gear-sets`, `gear-resonance`, `relic` and `oracle-scrolls`) and how they raise a character's stats.                                                                                                         |
| `bonus-systems.ts`      | The other bonus systems: Luminary Codex, skins, Noble Phantasms, subclasses, talent trees, Dragon Crown, Wyrm Star Power, Stellar Power, Golden Alliances, howlkins, Wyrmspells and affection.                                                                         |
| `enemies.ts`            | An enemy team from a game battle (`battle_id`): its monsters' stats and skills from the enemy tables (`copy`, `copy-enemy`, `monsters`, `hero-level`, `post-level`, `heroes-star`, `equipments`, `monster-skill`, `monster-myths`), loaded apart since they are large. |
| `opponents.ts`          | The game battles the page offers, from the lineup files (`main-story`, `trial-battles`, `heart-trial-battles`, `bosses`) by their `battle_id`, and names for an enemy team's units.                                                                                    |
| `simulator-model.ts`    | What the page feeds the engine (team, stats, dummy) and how it shows results.                                                                                                                                                                                          |
| `setup-url.ts`          | The whole setup as a link (`?s=`, base64url JSON): team, cells, stars, sets, wyrm, wyrmspells and every setting that differs from the defaults. The page keeps it in the URL as it changes; "Simulate this team" and "Copy link" use it.                               |
| `use-battle-tables.ts`  | Loads the battle tables and the stat files for the page.                                                                                                                                                                                                               |
| `use-enemy-tables.ts`   | Loads the enemy tables once the page fights a game battle.                                                                                                                                                                                                             |

## The data, as the engine reads it

- **Skills.** A character's `heroes.json` row (found by wiki `slug`) lists its
  general attacks. Its skill group (`HeroSkill`) picks `heroes-skill.json` rows,
  one per star, with its other skills. Each is a `battle-skill.json` row whose
  `Skill_Type` is 0 general attack, 1 talent, 2 Overdrive, 3 Ultimate Skill,
  4 Secret Skill or 5 Special Skill.
- **Active skills** (`a-skill.json`) cast their `step_list` items in order. An
  item runs only if its `conditions` hold as it begins, which branches a skill
  on what earlier steps or skills left ("For every 5 stacks of [Deathrattle],
  fires an additional 10 arrows"); one that doesn't is skipped. Each
  item lasts `duration` ms and runs factors after `delay_time`, repeating
  `exe_num_max` times every `loop_circle_time`; a factor with `exe_time` 2 runs
  as its item ends instead (a drain "over 6s" removes its debuffs then). A
  skill is cast at the dummy, but an Overdrive is cast at the ally auto battle
  aims it at (`ultra-skill.json` `auto_select_info`: Xuanwu's "Can select 1
  melee ally" is the ally with the highest Attack), and a support Overdrive
  (`skilleffect_type` 2) aimed otherwise at an ally ("Select an allied
  Luminary"). Cooldowns are per skill level:
  first `cd_begin`, then `cd_duration` after each cast. `conditions` must hold to
  cast; they pick between general attack variants, for example.
- **Actions** (`universal-action.json`) do the work. Type 2 changes property
  `action_param_id` by the formula `action_param`, capped in size by
  `action_param_limit`. On current HP (property 1), `other_param` names the shared
  function the value goes through: 1 physical, 2 magic, 3 true damage, 7-9 their
  Overdrive versions, 4 healing and 6 HP taken outright ("true damage equal to
  24% of the target's Max HP"). Heals don't count as damage. Type 5 adds a buff, type 6 removes one and type 30 takes
  `other_param` stacks off one; type 7 launches a projectile and type 8 ends
  the one it acts on ("the [Fissure] explodes"). Type 28 raises a
  property for the HP change being worked out only: just passives that fire
  before an HP change use it (with Prop 996, "added to the action's result").
  A skill's `cost_action` runs as it's cast, such as spending Awakening stacks
  ("consumes 3 stacks of [Awakening]" is type 30 with `other_param` 3).
  Type 16 moves a unit (`UniversalMove`: dashes, charges, knockbacks), type 4
  puts it in a state such as launched (`UniversalAttackState`), types 22, 23,
  34 and 47 knock back, launch, move the caster or pull units together; none
  moves anything here, since positions and poses aren't modelled, but types 16
  and 4 fire passive trigger 37 with the move's `move_type`. Type 15 puts a
  unit in a control state ([Taunt], "cannot move", "immune to control") and
  type 46 restarts its attack as it enters a new form; neither changes
  anything, since the dummy never acts and attack variants are picked at every
  cast. Types 17 and 33 make a unit attack whom a selection picks ("all
  Mummies on the field charge at the designated target", "immediately changes
  target"), and type 25, which has no parameters and runs as a forced target
  ends ("continuously attacks the target for the next 12s"), is read as
  releasing it; none changes anything, since the team only has the dummy to
  attack. Types 40 and 3 change a
  property by its value as it is ("sacrifices 10% of current HP" is
  `S.P_1*(-0.1)`; its `other_param` 6 isn't a function, as F_6 would make the
  loss 0; type 3 is "Increases Overdrive Damage by 25%"). A changed property
  keeps the share buffs give it until they end. Type 43 grants `action_param_id` (at least 1) different buffs picked
  by weight from `buff_weight#buff_weight` ("gains 1 random [Blessing Buff]").
  Type 27 dispels up to `other_param2` (0 all) buffs of the `gain_debuff`
  classes in `action_param` whose `dispel_power` (0 can't be dispelled) its
  strength `other_param` reaches, ending them as dispelled (`D5` 3). Type 26
  removes every buff with `buff_tag` `action_param_id` from the target (101 is
  shields: "removes all of the target's shields"), type 31 up to `other_param`
  of them, oldest first, and type 36 extends buff `action_param_id` on it by
  `action_param` ms ("extends the duration of [Withering Thorn] by 2s"). Type 44,
  in a buff, steals `action_param` of property `action_param_id`: its holder
  loses it and its caster gains it while the buff lasts ("Steals 20% Attack
  ... from a single target for 8s"). Type 11
  takes `action_param` seconds off the cooldown of the target's skills of
  `skill_type` `action_param_id`, or of that `ASkill` for larger ids, or that
  percent of what's left when `other_param` is 1 ("resets the cooldown");
  type 12 adds to it ("delays the Overdrive cooldown by 2s"). Type 13 swaps
  how an Overdrive is aimed for a while (`action_param` `<UltraSkill>#...`);
  every aim it swaps in is at an enemy, a spot or the caster, which land on the
  dummy, so it does nothing here.
  Type 20 gives the target a battle skill's passives for the rest of the
  fight ([Temporal Roar] gives its allies "the next basic attack ... can
  trigger {punishment}"); as with a buff that grants a skill, their effects
  count for whoever gave it, under the skill that did.
  Type 19 transforms a unit (`universal-transformation.json`, as into
  [Bloodferno Form]) for `duration` ms, ending the form it is in first: each
  `skill_add` pair `<new>-<replaced>` swaps a battle skill in, at the level and
  under the name of the one it replaces, and the unit's own skills in
  `skill_hangup` are suspended until the form ends. `modify_prop_id` stats go up
  by `modify_prop_value` as they are: the one form with any, [Spider Form], has
  `modify_prop_percent` 1 on two percentage stats, whose 100 and 10 are the
  text's "+100% Attack Speed" and "10% Magic Defense ignored". A form with
  nothing in it only ends the one the unit is in (Arachne's return to [Human
  Form]). Type 9 summons a unit
  (below) and type 35 defeats the target ("Execute foes
  whose HP falls below 10%", a Mummy that self-destructs).
- **Summons** (`minion.json`, the `action_param_id` of a type 9 action) fight
  as units of their summoner's side, with their own `skills` at the level of
  the skill that summoned them. They start with `buff_ids` (such as tag 37, which
  "allied summon" conditions check), act after `birth_duration` ms and leave
  after `live_duration` ms (0 stays). A summoner keeps up to `limit_num` of each:
  past it, `replace_type` 2 replaces the oldest, others summon nothing. Their
  stats are their summoner's ("100% of other stats"), but for each
  `inherit_props` row of `minion-attr.json`: a `prop` at its share
  (`inherit_prop_percents`, by level) of the summoner's current value, so
  "inherits 80% of Attack" is `1001` at `0.8`. Fixed `attr` stats are added.
  Their damage counts for their summoner, under the skill that summoned them.
- **Damage** is the game's own pipeline in `universal-function.json`. Defense,
  penetration, armor and magic resist ignore, damage bonuses, attributes and
  star power are all formulas there, with `$FUNC$` standing for the skill's raw
  value.
- **Buffs** (`buff.json`) last `life_circle` ms; 0 means they last until the
  fight ends. `overlay_type` 2 stacks up to `overlay_num_max`; other overlay types
  refresh. At full stacks a buff turns into `jump_full_target_buffid` ("When
  possessing 6 stacks ... consumes them and applies the corresponding buff"),
  and as its time runs out into `jump_over_target_buffid` ("then after 5s,
  restores HP"). `Buff_R_<id>` is a buff's running total, of what its
  `record_id` names: 4 the HP its holder has lost, 5 the healing it has
  received, 1 the distance it has moved ("The farther the total distance moved
  this battle"), which stays 0 since where units stand isn't modelled. Factor types 2 and 17 (the stat buffs and debuffs) add
  `prop;value#prop;value` to properties while active. Factor type 1 runs actions
  after `exe_begin_time`, repeating every `exe_loop_circle`. Type 12 is a
  shield of `formula;function` (F_5 adds the shield bonuses `P_722` and
  `P_723`): shields add up in `P_26`, take HP loss first, and a buff whose
  shield runs out ends as broken (`D5` 2). Type 16 names a `buff-trigger.json`
  row: `prop_id` changes by `formula`, worked out whenever it's read, with `S`
  the holder ("+20% Attack while in [Wild]" is `S.Buff_T_103`) and not times
  the stacks (the one stacking buff with one counts its stacks itself); type 13
  does the same with `prop;formula` written out. Type 15 keeps buffs with the
  `buff_tag`s listed off its holder ("immune to control"), and type 21 those of
  the `gain_debuff` classes listed ([Buff Block]). Type 11 makes its holder
  attack whom a selection picks ([Taunt]: 3, the caster), type 19 possesses its
  holder ("possesses the allied Luminary"), and type 20 seals the holder's
  skills of the `Skill_Type`s listed; none changes anything on the dummy, which
  never acts and is the only unit to attack (a seal on the team is listed as
  not simulated). Type 18 redirects damage the holder takes, which the dummy
  never deals, so it is listed as not simulated by design. Type 5 is an aura
  (`buff-halo.json`) around its holder: the units its `collide_target_filter`
  keeps run its `logic_in` rows (`buff-halo-logic.json`, actions on a target
  selection) as it starts and `logic_out` as it ends. Type 8 grants a
  `BattleSkill`'s passives while it lasts; their damage counts for the buff's
  caster under the skill that granted it ("grants an ally a light orb ... the
  orb fires"). In a
  buff's other formulas `S` and `C` are its caster and `T` its holder: buffs on
  enemies deal damage that scales with `S.P_2`, the caster's Max HP, as their
  skill text says.
- **Conditions** (`universal-condition.json`) are referenced by id in lists like
  `150&&118`. Type 2 is a formula over the units, buffs (`Buff_N_<id>` is a
  buff's stacks, `Buff_T_<tag>` counts buffs with a `buff_tag`, and
  `Buff_P_<prop>` or `P_<prop>` counts buffs by `gain_debuff` as Prop names
  them: 10001 buffs (2, 5), 10002 debuffs (3, 6, 7, 8), 10003 the rest, and
  10004-10010 one class each, 2-8; each buff counts once) and event data
  (`D1`-`D7`, units `P1`-`P3`). Type 1 is a random chance. Types 3 and 4 are
  range checks. `R` is the caster, like `C` ("heals for 6% of the caster's Max
  HP" is `R.P_2`). A bare unit name such as `P2==S` compares units, and
  `P2.IFF_S` is how they relate: 1 the same unit, 2 allies, 4 enemies.
  `PB_<prop>` is a property before buffs ("+30% of base move speed").
  `CampHad_T_<faction>` is whether a unit has a faction (`heroes.json`
  `JobDepartment`, 101-106) and `CampSameNum_S_T` how many two units share;
  summons and the dummy have none. Prop 39 is a Luminary's range type
  (`JobRangeType`: 1 melee, 2 ranged), as "if the target is melee" reads it;
  summons and the dummy have none either. `RNum_S_<selection>` is how many
  units a selection picks for a unit ("When no enemy is afflicted with
  [Cocoon]" is `RNum_S_66102307<1`). `T.Prj_T_<tag>` is 0 for a unit, which
  has no projectile tags: barriers that intercept enemy projectiles test the
  units they touch too, and the dummy fires none.
- **Projectiles** (`projectile.json`) stay on the field from launch, after
  `prj_delay_duration`, until `prj_duration` runs out (0 or less: until
  something ends them). Their `logic_create` and `logic_trigger` rows
  (`projectile-logic.json`) run as they're launched, and their `logic_in` rows
  on each unit their `collide_target_filter` lets in; `logic_out` runs on those
  units and `logic_destroy` as they end. A row runs after `exe_delay`, then
  every `exe_loop_circle` up to `exe_loop_num_max` times (-1 while the
  projectile lasts, as "Every 3s, the [Fissure] deals"), reaching a unit at
  most `exe_single_num_max` times.
- **Targets** (`universal-select-target.json`) by `source`: 1 the projectile's
  hit target, 2 the projectile itself, 3 self, 4 the unit's current target
  ("deals magic damage to the current target"; against the dummy, the dummy
  for the team), 5 the cast target, 8 allies,
  10 enemies, 11 everyone ("[Global Effect] increases all characters' Damage
  Bonus"), 18 the opposing team as a whole, where its Overdrive Points are and
  its centre ("generates a [Frost Vortex] at the center of the enemy team"; the
  unit's current target), 20 projectiles on the field, oldest first, which a filter's
  `T.Prj_T_<tag>` picks by `prj_tags` ("all [Fissures] explode"). Actions on a
  projectile act where it is: launching another from it, ending it or
  summoning there. A selection's `filter` (`universal-filter.json`) then keeps the
  candidates on the sides in `iff`, seen from the selecting unit (1 self, 2
  other allies, 4 enemies: "grants [Fervor] to 1 other random ally Luminary" is
  `2`), of the kinds in `type_id` (1 Luminary, 2 Wyrm, 4 summon: "allied
  Luminaries and Wyrms" is `1,2`) and meeting `prop_func`, a condition on the
  candidate `T`. Bounces "to other enemies" use it to skip units already hit,
  so against one dummy they find no one; buffs for summons skip their caster.
  A selection with `sort_type` 1 ranks what's left by `weight_func`, highest
  first, from the terms `P` (`weight_prop` `<prop>:<min>,<max>,<weight at
min>,<weight at max>`, NAN the lowest and highest among the candidates: "the
  ally with the lowest HP" is `3:NAN,NAN,100,1`), `B` (`weight_buff`, the same
  over a buff's stacks), `T` (`weight_type`, `<unit kind>:<weight>;...`), `D`
  (`weight_distance`: `l:<min>,<max>,<weight at min>,<weight at max>` over the
  straight-line distance, or `x:...;y:...` across and along the field, added)
  and `L` (`weight_locate`, `<class>:<weight>;...` by the candidate's class,
  `Post`). A buff's timed actions (factor type 1) act on its factor's
  `select_target`, 0 the holder (3, self, is the buff's caster).
- **Whom units attack.** In a battle each unit attacks the enemy its hero's
  `default_target_select` picks (selection 24 for summons and wyrms), and
  keeps it while it stands. Most heroes use 24, `P-D*L`: distance weighs 0 to
  1000 over 20 units of the field and HP 10 to 0, so the nearest enemy is
  taken, and of equally near ones the lowest on HP; `L` makes some classes
  count as farther (class 3 at 1.5). A [Taunt] (buff factor type 11) makes its
  holder attack whom its selection picks while it lasts, and actions 17 and 33
  turn a unit on whom theirs picks.
- **Enemies** come from the battle a lineup or boss names (`battle_id`, a
  `copy.json` row). Its wave (`copy-enemy.json`; every published battle has
  one) holds monsters at positions 1-9, read as grid cells 0-8 (1-3 hold only
  melee units, so they are the front row), and a wyrm in `role_id_10`
  (`monster-myths.json`). A monster is a `heroes.json` hero (`HeroId`) at a
  level: its Class Level (`HeroPostLevelId`, a `post-level.json` row) or else
  `HeroSelfLevelId` (`hero-level.json`), whose `PostAttr` holds each class's
  base attributes. Its star (`StarId`) gives `StarMag`.
  Its skills are its hero's at that star; each list of its `MonsterSkill` row
  (`monster-skill.json`) that isn't empty replaces the hero's, at the levels it
  gives, and `AddSkill` adds more. A boss's `SkillStrategy` names its rotation
  (`a-skill-strategy.json`): `ASkillList[i]` (of battle skill
  `BattleSkillList[i]`) is cast `SkillISelectStrategyTime[i]` ms into each
  `SkillStrategyPeriod`, and the rotation's clock stops while an entry whose
  `StrategyTimePauseFlag` is 1 is cast. A boss follows its rotation and casts
  nothing else. Damage-check bosses have HP attribute 321 of about 9 billion and
  passives that raise their Attack and defences as the HP they've lost grows.
- **Passive triggers** (`p-skill.json` `trigger_event`) aren't named in the
  data. Their meanings come from the skill text of the passives that use them
  and from the event values their conditions read:

  | Trigger  | When                                                                                                                                                                                                        | Event values                                                                                                                                                                                                                                                                                                                                                                                                                           |
  | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | 1, 4, 30 | the fight starts ("Starts with 3 Overdrive Points", "At the start of battle"), or a summon appears for its own passives                                                                                     | none                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  | 3        | a unit is defeated ("When an allied Luminary dies", "Destroying a Dwarf Turret")                                                                                                                            | `P1` the unit; Luminaries are `P1.P_34==1`                                                                                                                                                                                                                                                                                                                                                                                             |
  | 33       | a summon appears ("whenever an allied summon is generated")                                                                                                                                                 | `P1` the summon, `P2` its summoner (`P2==S` for your own summons)                                                                                                                                                                                                                                                                                                                                                                      |
  | 34       | a unit leaves the fight ("After a Mummy is defeated", "For each allied summon that dies")                                                                                                                   | `P1` the unit                                                                                                                                                                                                                                                                                                                                                                                                                          |
  | 24       | `timer` ms into the fight ("10s after the battle begins")                                                                                                                                                   | none                                                                                                                                                                                                                                                                                                                                                                                                                                   |
  | 6, 9     | before a unit deals (6) or takes (9) an HP change                                                                                                                                                           | as below, with `D1` the target's HP                                                                                                                                                                                                                                                                                                                                                                                                    |
  | 7, 8     | after a unit deals an HP change                                                                                                                                                                             | `D1` the change (7: "heals 40% of the damage" is `D1*(-0.4)`) or the target's HP before it (8: damage is `D1-P3.P_1`); `D2` the shared function (4 healing, so `D2!=4` is damage); `D3` flags (2 landed, 4 crit); `D4` the source: 9 a skill, 10 a buff ("DoT damage cannot trigger" is `D4!=10`), 11 a passive, 12 a projectile; `D5` the source's id; `D6` the skill's `skill_type`; `P1` the unit, `P2` the dealer, `P3` the target |
  | 10, 11   | a unit is attacked (10, dodged hits too: "each time damage is dodged" is `D3%4<2`) or takes an HP change (11, "when taking damage from a basic attack", "When HP first drops below 30%" with `P1.P_3<=0.3`) | as for 7, with `D1` the change; `P1` the unit, `P3` the dealer ("steals the attacker's Attack")                                                                                                                                                                                                                                                                                                                                        |
  | 16, 17   | a skill's cast starts (16, "Whenever casting a skill") or ends (17, "After unleashing an Overdrive")                                                                                                        | `D2` the active skill, `D3` its `skill_type` (1 and 4 general attacks, 2 skills, 3 Overdrive)                                                                                                                                                                                                                                                                                                                                          |
  | 20, 21   | a step of an active skill begins (20, "Before dealing damage with a skill") or ends (21, "cooldown resets if the target is defeated", read from a mark the step leaves)                                     | `D2` the active skill, `D3` its `skill_type`, `D4` the step                                                                                                                                                                                                                                                                                                                                                                            |
  | 29       | a unit takes a target ("When continuously attacking the same target"); against one dummy, once as it enters the fight                                                                                       | `P1` the unit, `P2` its target                                                                                                                                                                                                                                                                                                                                                                                                         |
  | 28       | in a battle, a unit switches targets ("Resets when changing targets"), before 29 fires for the new one                                                                                                      | `P1` the unit, `P2` its new target                                                                                                                                                                                                                                                                                                                                                                                                     |
  | 27       | in a battle, a unit's HP is brought to 0 ("When receiving fatal damage", "Upon death"); it falls unless the passives that run bring its HP back                                                             | as for 11                                                                                                                                                                                                                                                                                                                                                                                                                              |
  | 35       | stacks of a buff are spent by action 30 ("When an allied Luminary consumes [Awakening]", "detonated by Overdrive")                                                                                          | `D1` the buff, `D2` its tag (104 Awakening), `D3` how many, `P1` its holder                                                                                                                                                                                                                                                                                                                                                            |
  | 36       | a summon enters the field with its starting buffs ("allied elite summons gain [Hellfire] for 6s upon entering the field")                                                                                   | `P1` the summon, `P2` its summoner                                                                                                                                                                                                                                                                                                                                                                                                     |
  | 37       | a unit is forcibly moved (action 16's `UniversalMove`, or action 4's state's `move_action_id`): "When enemy units ... are forcibly displaced (Drag, Knockback, Launch)"                                     | `D1` the move's `move_type` (7, 9, 10 drag, knockback, launch), `P1` the unit, `P2` who moved it                                                                                                                                                                                                                                                                                                                                       |
  | 25, 26   | a unit gains (25) or loses (26) a buff                                                                                                                                                                      | `D1` the buff, `D2` its `buff_tag` (104 Awakening, 106 Deathrattle), `D4` its `gain_debuff` (3 and 6 debuffs), `D5` why it ended (2 broken, 3 dispelled); `P1` the holder, `P2` the caster                                                                                                                                                                                                                                             |
  | 23       | a property of a unit changes ("Gains Rage when HP decreases", "When HP first falls below 30%")                                                                                                              | `D1` the change, `D2` the property (1 HP, 47 Rage); `P1` the unit, `P2` who changed it                                                                                                                                                                                                                                                                                                                                                 |

  `trigger_limit_relation` says whom the event must be about, seen from the
  passive's holder (1 self, 2 ally, 4 enemy), and
  `trigger_limit_entity_detail_type` what kind of unit (5 Luminary, 6 Wyrm,
  8 summon). A unit's kind is also its `P_34`: 1 Luminary, 2 wyrm, 4 summon. A passive also has a chance (`probability`), cooldowns (`cd_time`,
  first `cd_time_begin`, in ms) and a use limit (`exe_num_max`, -1 for none).
  In a passive's factors, a target selection with `source` 1 picks event unit
  `P<select_target_point>`.

- **Wyrms.** A wyrm's `myths.json` row (by wiki `slug`) lists its general
  attack, and its `MythSkill` picks `myths-skill.json` rows, one per star, each
  with its `Skill_Type` 6 battle skill (`TalentSkill`): passives and its
  Overdrive. A wyrm's skills are at the level of its star counted across its
  phases (1-18): a Growth Phase wyrm's formulas read `(Lv-7)` and a Final Phase
  wyrm's `(Lv-13)`, from the 7th and 13th stars. It is unit kind 2 (`P_34`, the
  `type_id` its filters read).
- **Wyrm Energy** is the wyrm's property 8, up to property 9, which is 5 ("maximum
  5 points"). Its Overdrive's `cost_type` 8 spends `cost` of it as it's cast;
  "consumes all" Overdrives spend the rest through actions on property 8. Its
  opening passive gives 2. `a-skill-factor.json` row 1 gives allied wyrms 1
  (filter 31 picks unit kind 2); no skill names it, and it runs each time an
  allied Luminary casts an Overdrive.
- **Wyrmspells** (`myth-magic.json`) have a battle skill per quality, `Skill[q -
1]` for quality id `q` (1 C, 2 N, 3 R, 4 SR, 5 SSR, 6 SSR+, 7 SSR EX, 8 UR,
  9 UR+). Its star (`myth-magic-star.json`, 1-36) gives its skill level, 1-6;
  a spell reaches the stars whose `Quality` is at most its own. Slot `n` of
  `myth-skill-slot.json` takes spells whose `Type` is its `MagicType`. The
  wyrm holds their skills, so their damage counts as its own.
- **Skill levels.** The game's skill text lists nine levels for each skill, so
  `MAX_SKILL_LEVEL` is 9. Class Level (`post-level.json`) and stars
  (`heroes-star.json`) unlock `[slot, level]` pairs, but how those add up to a
  skill's level isn't in the data, so levels are an input.

## Assumptions to check against the game

These are the engine's choices where the data is silent. Each one should be
confirmed or corrected with recordings of real fights.

- Current stats in battle are `main * (1 + percent / 100) + extra`. The main
  stats are the pre-battle "main attribute" properties (`P_1001` attack,
  `P_1002` HP, `P_1003` armor, `P_1004` magic resist, `P_1005` penetration).
  Percent and extra are the in-battle skill properties buffs change (`P_120` and
  `P_121` for attack, and so on). `P_3` is current HP over Max HP (0-1), which
  checks such as "below 50% HP" read.
- Attack speed (`AtkSpd`, raised by `P_151` percent) shortens general attacks
  only.
- Skills cast as soon as they are off cooldown and their conditions hold,
  highest `priority` first. `team_cd` keeps the team from starting another such
  skill for that many ms.
- The wyrm's stats default to the team's average, a guess: no table holds a
  wyrm's Attack or HP. Its star, level and tier rows only raise the team, and
  enemy wyrms (`MonsterMyths.AttrCorrection`, -30% to -58% on the personal
  percentages 102/302/402/502) scale a base that isn't in the data either, so
  the game works it out in code. The page can take the numbers from the
  wyrm's stat screen instead.
- Units act in the order they stand: the grid's front row first, left to
  right, then the wyrm. Who goes first settles ties, such as which skill
  starts when `team_cd` frees several at once, and can move a team's total by a
  few percent; the game's own order isn't known.
- Team energy for Overdrives (`cost_type` 12) is an option. Without it,
  Overdrives cast whenever their cooldown allows. In a battle each side has its
  own energy, on the same settings, and its own `team_cd` lock.
- Crit is an expected-value multiplier from the options. The data has crit
  properties but no formula turning them into a chance.
- Projectiles hit as they are created; travel time isn't modelled. Where they
  are isn't either, so a projectile's area covers every unit its collide filter
  lets in, as an aura does, from launch until it ends.
- A cap on how many of a projectile can exist ("Up to 8 [Fissures]") isn't in
  the data and isn't applied.
- Passives run on the triggers above; others are listed as not simulated.
  Against the dummy, trigger 27, taking fatal damage ("When receiving fatal
  damage", "Upon death"), never happens and is listed as not simulated by
  design, as is trigger 28, switching targets ("Resets when changing
  targets"): the team only has the one dummy to attack. There only the dummy
  and units hurting themselves take damage, every hit lands, and the dummy
  stays at full HP, so passives on being hurt or dodging, or on HP
  thresholds, rarely fire. Start passives fire for their holder
  (their `P1`) whatever their relation limits, which name whom their effects reach. Every
  unit but a summon counts as a Luminary.
- Against the dummy only summons are defeated: the dummy and the team never
  fall, so effects that defeat them are listed as not simulated by design. A
  Luminary brought to 0 HP (such as by "Dies after attacking") is listed the
  same way and fights on at 0 HP. In a battle any unit falls at 0 HP, after
  trigger 27, or when a type 35 action hits it. A summon also leaves when its
  time runs out or a newer one replaces it; each fires triggers 3 then 34, with
  no defeating unit (`P2`). A fallen Luminary's summons stay.
- Summons don't take their summoner's buffs: `buff.json` has an
  `inherit_type`, but no skill text shows which value carries a buff over.
  `Minion.prop_inherit_type` isn't used either, since texts of both values say
  "100% of all other stats". Where a summon appears isn't modelled.
- A target filter whose condition uses something the engine can't read yet
  (as `RNum_`, or projectile tags checked on a unit) keeps the candidate, and the reference is listed
  as not simulated. Filters' `FilterMainType`, `empty_type` and `immune_flag`
  aren't used: the skill text doesn't show what they change.
- A passive's crit-only effects follow a rolled crit flag, so they fire about as
  often as crits land, while damage stays the expected value.
- A buff that runs out or is spent passes 0 as the reason it ended; the data only
  shows 2 (broken) and 3 (dispelled).
- A support Overdrive the game doesn't aim at allies is cast at the allied
  Luminary with the lowest share of its HP, as most support texts pick it.
  Other support skills keep the dummy as their target, since one (Siren's
  chord) fires at it what hits enemies, and aim with their own selections.
  Overdrives aimed at an enemy or a spot (around the caster, at the target)
  land on the dummy.
- Where units stand isn't modelled, so the distance (`D`) and line-up place
  (`L`) terms of a selection's weights count the same for every candidate.
- A buff ends after everything else due the moment it runs out: skills mark a
  choice with a buff that lasts exactly as long as the steps before the one
  that checks it (Xuanwu's 200 ms "melee ally chosen" marker, then two 100 ms
  steps).
- An aura covers every unit its filter lets in for as long as it lasts, since
  where units stand isn't modelled; units arriving later aren't added.
- A dispel takes buffs in the order they were gained.
- Shields only meet HP the team takes from itself, so they mostly stay full:
  skills that scale with them ("150% of own current shield value") are at
  their best. A shield buff that's granted again keeps what's left of its
  shield.
- Effects that link two enemies, such as Himiko's Bind, act on the dummy alone:
  the game's target weighting only prefers other units, so both ends of the link
  land on it and each hit sets the link off on the dummy itself.
- A character's stats before gear are their class's Class Level stats plus the
  Peak level bonus, times their aptitude and star multiplier (`StarMag`). The
  game's `AttrFormula` names the attributes behind each stat (base, star
  multiplier, aptitude, flat and percent bonuses) but combines them in code.
  Gear, relics and the other bonus systems aren't included yet.
- Bonuses add flat stats (`x03`, `x11` and `x12` attributes, such as 103 for
  Attack; the game names `x12` "Max Attack" and so on but describes it as the
  stat itself) to the stat, then raise it by every percent bonus (`x02`, `x05`
  and `x10`) summed: `(stat + flat) * (1 + percent / 100)`. `AttrFormula` lists
  these attributes, not how they combine. Set bonuses to other attributes
  (crit, block, energy and so on) aren't applied, and neither are effects only
  in a set's description.
- Every piece of a gear quality and slot has the same stats, so gear is one
  quality for all six pieces. A set's bonus counts once when the character
  wears its `quantity` of pieces; gear lines and gems roll at random, so their
  ATK% and HP% totals are inputs.
- Relics in every oracle scroll room count for every character: each chosen
  room holds its nine exclusive relics at one category level and star, worth
  `(base + per_level * (level - 1)) * star multiplier`, with class bonuses only
  for that class.
- The other bonus systems, each off until set:
  - Every Luminary in the Luminary Codex gives every Luminary its faction's
    stats at its step; the page takes how many Luminaries each faction has
    there, all at one step.
  - Howlkin passives and Golden Alliances count for every Luminary, all of
    them at one star or level. Howlkin passives scale by their star's
    `passive_bonus`; PvP-only passives and those that grow with other progress
    (`per_progress`) are left out. Every Golden Alliance threshold reached adds
    its effect. TW-only howlkins and alliances count only when the region does.
  - Wyrm Star Power, Dragon Crown, Stellar Power and affection rows are running
    totals, so the row reached is the bonus. Dragon Crown faction tracks count
    for each of the character's factions; a Stellar Power rank counts with its
    stat tracks maxed.
  - Subclasses give their class bonus to the whole class (each subclass at one
    level); the bonus of the subclass a character takes isn't included.
    Talent trees give their stat nodes' totals at one level.
  - A character's own Noble Phantasm gives `(base + growth * (level - 1))`
    times its star's multiplier, and their skins' bonuses count when chosen.
  - Each Wyrmspell gives every Luminary its quality and star's Max Attack and
    Max HP.
  - Oaths are left out: the data doesn't say whose stats an Oath's advancement
    raises. Wyrm levels, artifacts and runestones raise Artifact Power
    (921-924), which scales artifacts rather than Luminary stats.
- Battle star numbers are `HeroesStar` ids, so the star tiers' levels count up
  from 5 Star (5) to the Rainbow Star (19), and Divinity 1 is 20, the highest
  star with its own skill rows. Divinity levels keep the Rainbow Star's
  multiplier.
- The dummy stands within every range check and is always at full HP, so HP-based
  damage stays the same for the whole fight.
- In a battle:
  - A side's grid faces the other's, front rows 4 units apart, rows and columns
    2 apart, columns lined up. The game places formations in code; this keeps
    the order of distances, so units take the facing front row first. Units
    don't move, every unit stands within every range check, and summons stand
    where their summoner does.
  - A wyrm isn't on the field, so no unit takes it as its target; effects that
    pick wyrms by their filter still reach it.
  - A battle ends as the last Luminary of a side falls (summons and wyrms
    don't count), and otherwise runs to time. Damage counts in full, past the
    HP a target has left.
  - Control states (stun, launch, knockdown: actions 4 and 15), redirected
    damage and sealed skills aren't run: units keep acting through them, which
    the result lists as not simulated.
  - Enemy stats are estimates. A monster's main stat is its level's base
    attribute times its aptitude and `StarMag`, raised by its percent
    attributes (`x02`, `x10`) and then its flat ones (`x03` from gear, `x11`,
    `x12`), as for characters; penetration has its base and aptitude only.
    For monsters with no gear or corrections this matches their power
    (`FightScore`) to about 0.3%; most monsters also carry Artifact Power
    (921-924), which raises their power by a rule not in the data. Their other
    attributes, such as the in-battle percent and flat ones (`x20`, `x21`),
    are properties as they are. A correction below -100% leaves the stat at 0.
  - A monster's own skills are at the highest level its level row gives any
    skill slot (`SkillLevel`), since which slot is which skill isn't in the
    data; `MonsterSkill` lists give their own levels. `PostSkill` isn't used.
  - An enemy wyrm's stats are the average of its team's main stats, raised by
    its corrections (`-30%` to `-58%` on Attack, HP and defences), as the
    player's wyrm defaults to the team's average. It has its own skills at its
    `MythStar` and no wyrmspells.

## Results

`simulate()` returns the team's total and per-character damage, damage and
casts by skill, and every hit. Against an enemy team it also returns `battle`:
the outcome (win, loss or timeout), each Luminary's HP as the fight ended
(`endedAtMs`), and the enemies' damage. It also returns:

- `unsupported`: what the engine met but can't run yet (action types, passive
  triggers, buff factor types, target sources), with how often. A character
  whose damage depends on those is under-counted.
- `outOfScope`: what the engine met that never happens in this fight by design
  (fatal damage, a Luminary's defeat), with how often. The page lists it as
  "Not simulated by design".
- `errors`: broken references or formulas in the data. One skill formula in the
  current data has an unbalanced parenthesis.

The page charts the team's damage so far, a point per second, from `hits`
(`cumulativeDamage`). Pinning a run keeps it on the chart, and the summary shows
each later run's change against it. Runs compare by DPS, not total damage, so a
longer fight doesn't read as a stronger team. The pinned run lives only in the
page's state and is gone on reload.

The setup lives in the page's URL (`?s=`), so a reload or a shared link brings
back the same team and settings and gives the same numbers. Only what differs
from the page's defaults is written. A link's settings are checked field by
field when read: a group with a wrong field (a level, gear, relics, stats or
the dummy) is left out, and the page keeps its default. Bonus-system settings
are kept field by field, so links made before a setting existed still open.
