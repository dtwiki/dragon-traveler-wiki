# Battle simulator

An engine that runs the game's own skill data. Rules come from the battle
tables and from watching fights. Where the data doesn't say how something works,
the engine follows an assumption listed below. Anything it can't run yet is
counted in the result rather than guessed. This first version runs a team
against a training dummy that never acts.

## Modules

| File                    | Role                                                                                                                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tables.ts`             | Types for the battle tables in `data/global/battle/` (exported by the data repository's `dtdata mine battle-data`), loading them and indexing them by id.                                      |
| `formula.ts`            | The tables' expression language: parse once, evaluate many times.                                                                                                                              |
| `loadout.ts`            | A character's battle skills at a star, with a level for each skill type.                                                                                                                       |
| `engine.ts`             | `simulate()`: a timeline of events in milliseconds.                                                                                                                                            |
| `stat-preset.ts`        | Characters' stats from the stat files in `data/global/` (`class-stats`, `class-peak-levels`, `character-stats`, `star-levels`), and the star names the page offers.                            |
| `gear-relic-bonuses.ts` | Gear, set, Gear Resonance and relic bonuses (from `gear`, `gear-sets`, `gear-resonance`, `relic` and `oracle-scrolls`) and how they raise a character's stats.                                 |
| `bonus-systems.ts`      | The other bonus systems: Luminary Codex, skins, Noble Phantasms, subclasses, talent trees, Dragon Crown, Wyrm Star Power, Stellar Power, Golden Alliances, howlkins, Wyrmspells and affection. |
| `simulator-model.ts`    | What the page feeds the engine (team, stats, dummy) and how it shows results.                                                                                                                  |
| `use-battle-tables.ts`  | Loads the battle tables and the stat files for the page.                                                                                                                                       |

## The data, as the engine reads it

- **Skills.** A character's `heroes.json` row (found by wiki `slug`) lists its
  general attacks. Its skill group (`HeroSkill`) picks `heroes-skill.json` rows,
  one per star, with its other skills. Each is a `battle-skill.json` row whose
  `Skill_Type` is 0 general attack, 1 talent, 2 Overdrive, 3 Ultimate Skill,
  4 Secret Skill or 5 Special Skill.
- **Active skills** (`a-skill.json`) cast their `step_list` items in order. Each
  item lasts `duration` ms and runs factors after `delay_time`, repeating
  `exe_num_max` times every `loop_circle_time`. Cooldowns are per skill level:
  first `cd_begin`, then `cd_duration` after each cast. `conditions` must hold to
  cast; they pick between general attack variants, for example.
- **Actions** (`universal-action.json`) do the work. Type 2 changes property
  `action_param_id` by the formula `action_param`, capped in size by
  `action_param_limit`. On current HP (property 1), `other_param` names the shared
  function the value goes through: 1 physical, 2 magic, 3 true damage, 7-9 their
  Overdrive versions. Type 28 adds to a property; type 5 adds a buff; type 7
  launches a projectile.
- **Damage** is the game's own pipeline in `universal-function.json`. Defense,
  penetration, armor and magic resist ignore, damage bonuses, attributes and
  star power are all formulas there, with `$FUNC$` standing for the skill's raw
  value.
- **Buffs** (`buff.json`) last `life_circle` ms; 0 means they last until the
  fight ends. `overlay_type` 2 stacks up to `overlay_num_max`; other overlay types
  refresh. Factor type 2 adds `prop;value#prop;value` to properties while active.
  Factor type 1 runs actions after `exe_begin_time`, repeating every
  `exe_loop_circle`. In a buff's formulas `S` and `C` are its caster and `T` its
  holder: buffs on enemies deal damage that scales with `S.P_2`, the caster's
  Max HP, as their skill text says.
- **Conditions** (`universal-condition.json`) are referenced by id in lists like
  `150&&118`. Type 2 is a formula over the units, buffs (`Buff_N_<id>` is a
  buff's stacks, `Buff_T_<tag>` counts buffs with a `buff_tag`) and event data
  (`D1`-`D3`, units `P1`-`P3`). Type 1 is a random chance. Types 3 and 4 are range
  checks.
- **Targets** (`universal-select-target.json`) by `source`: 1 the projectile's
  hit target, 2 the projectile itself, 3 self, 5 the cast target, 8 allies,
  10 enemies.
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
  `P_121` for attack, and so on).
- Attack speed (`AtkSpd`, raised by `P_151` percent) shortens general attacks
  only.
- Skills cast as soon as they are off cooldown and their conditions hold,
  highest `priority` first. `team_cd` keeps the team from starting another such
  skill for that many ms.
- Team energy for Overdrives (`cost_type` 12) is an option. Without it,
  Overdrives cast whenever their cooldown allows.
- Crit is an expected-value multiplier from the options. The data has crit
  properties but no formula turning them into a chance.
- Projectiles hit as they are created; travel time isn't modelled.
- Passives with `trigger_event` 30 run once when the fight starts. Other
  triggers aren't known yet.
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

## Results

`simulate()` returns total and per-character damage, damage and casts by skill,
and every hit. It also returns:

- `unsupported`: what the engine met but can't run yet (action types, passive
  triggers, buff factor types, target sources), with how often. A character
  whose damage depends on those is under-counted.
- `errors`: broken references or formulas in the data. One skill formula in the
  current data has an unbalanced parenthesis.
