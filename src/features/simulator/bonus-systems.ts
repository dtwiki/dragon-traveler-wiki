import { addAttr, mergeAttrs, type AttrTotals } from './gear-relic-bonuses.ts';

interface AttrValue {
  attr: number;
  value: number;
}

interface Collected {
  /** False for TW-only entries. */
  is_global?: boolean;
}

export interface CodexStep {
  step: number;
  stars: number;
  divinity: number;
  stats: { faction: string; attrs: AttrValue[] }[];
}

export interface SkinStats {
  character_slug: string;
  attrs: AttrValue[];
}

export interface WyrmStarPowerLevel {
  total_stars: number;
  attrs: AttrValue[];
}

export interface WyrmspellQuality {
  quality: string;
  stars: { stars: number; character_attrs: AttrValue[] }[];
}

export interface NoblePhantasmStar {
  stars: number;
  max_level: number;
  stat_multiplier: number;
}

export interface NoblePhantasm {
  slug: string;
  character_slug: string | null;
  stats?: { attr: number; base: number; growth: number }[];
}

export interface GoldenAlliance extends Collected {
  slug: string;
  effects: { level: number; attrs?: AttrValue[] }[];
}

export interface Subclass {
  slug: string;
  class: string;
  max_level: number;
  class_bonus: { attr: number; value: number; per_level: number }[];
}

export interface HowlkinPassive {
  attr: number;
  value: number;
  mode: 'all' | 'pvp' | 'non_pvp';
  classes?: string[];
  per_progress?: unknown;
}

export interface Howlkin extends Collected {
  slug: string;
  quality: string;
  passives?: HowlkinPassive[];
}

export interface HowlkinStars {
  quality: string;
  stars: { star: number; passive_bonus: number }[];
}

export interface TalentTree {
  slug: string;
  nodes: {
    kind: string;
    max_level: number;
    stats?: { attr: number; values: number[] }[];
  }[];
}

export interface DragonCrownTrack {
  slug: string;
  /** The faction a track raises; absent on the core, which raises everyone. */
  faction_slug?: string | null;
  levels: { level: number; stats: AttrValue[] }[];
}

export interface StellarTier {
  slug: string;
  name: string;
  tier: number;
  ranks: {
    rank: number;
    stats: AttrValue[];
    upgrades: { levels: number; stats: AttrValue[] }[];
  }[];
}

export interface AffectionBonus {
  level: number;
  stats: AttrValue[];
}

export interface BonusSystems {
  codex: CodexStep[];
  skins: SkinStats[];
  wyrmStarPower: WyrmStarPowerLevel[];
  wyrmspells: WyrmspellQuality[];
  noblePhantasmStars: NoblePhantasmStar[];
  noblePhantasms: NoblePhantasm[];
  goldenAlliances: GoldenAlliance[];
  subclasses: Subclass[];
  howlkins: Howlkin[];
  howlkinStars: HowlkinStars[];
  talentTrees: TalentTree[];
  dragonCrown: DragonCrownTrack[];
  stellarPower: StellarTier[];
  affection: AffectionBonus[];
}

/**
 * The files each system comes from. Numbers are the same in every language,
 * so the localized files are read in English.
 */
export const BONUS_SYSTEM_FILES: Record<keyof BonusSystems, string> = {
  codex: 'data/global/codex-stars.json',
  skins: 'data/global/skin-stats.json',
  wyrmStarPower: 'data/global/wyrm-star-power.json',
  wyrmspells: 'data/global/wyrmspell-stars.json',
  noblePhantasmStars: 'data/global/noble-phantasm-stars.json',
  noblePhantasms: 'data/enUS/noble-phantasm.json',
  goldenAlliances: 'data/enUS/golden-alliances.json',
  subclasses: 'data/enUS/subclasses.json',
  howlkins: 'data/enUS/howlkins.json',
  howlkinStars: 'data/enUS/howlkin-stars.json',
  talentTrees: 'data/enUS/talent-trees.json',
  dragonCrown: 'data/enUS/dragon-crown.json',
  stellarPower: 'data/enUS/stellar-power.json',
  affection: 'data/enUS/affection-bonuses.json',
};

/** Files holding one entry whose `levels` are the system's rows. */
const LEVELLED_FILES = new Set<keyof BonusSystems>([
  'codex',
  'wyrmStarPower',
  'noblePhantasmStars',
]);

export async function loadBonusSystems(
  fetchJson: (path: string) => Promise<unknown>,
): Promise<BonusSystems> {
  const keys = Object.keys(BONUS_SYSTEM_FILES) as (keyof BonusSystems)[];
  const loaded = await Promise.all(
    keys.map(async (key) => {
      const path = BONUS_SYSTEM_FILES[key];
      const data = await fetchJson(path);
      if (
        !Array.isArray(data) ||
        !data.every((row) => typeof row === 'object' && row !== null)
      ) {
        throw new Error(`${path} is not a list of objects`);
      }
      if (!LEVELLED_FILES.has(key)) return [key, data] as const;
      const levels = (data as { levels?: unknown }[]).flatMap(
        (entry) => entry.levels,
      );
      if (levels.some((level) => typeof level !== 'object' || level === null)) {
        throw new Error(`${path} has an entry without levels`);
      }
      return [key, levels] as const;
    }),
  );
  return Object.fromEntries(loaded) as unknown as BonusSystems;
}

export interface SystemSettings {
  /** Luminaries in the Luminary Codex from each faction, and their step. */
  codexPerFaction: number;
  codexStep: number;
  /** Count every skin a character has. */
  skins: boolean;
  /** Star of each character's own Noble Phantasm; null for none. */
  noblePhantasmStar: number | null;
  noblePhantasmLevel: number;
  /** Level of every subclass, for the class bonuses. */
  subclassLevel: number;
  /** Level of every stat node of the class's talent tree. */
  talentLevel: number;
  crownCoreLevel: number;
  crownFactionLevel: number;
  /** Total stars across every Wyrm. */
  wyrmStars: number;
  /** `${tier slug}:${rank}` of the highest Stellar Power rank; null for none. */
  stellarRank: string | null;
  /** Level of every Golden Alliance; null for none. */
  allianceLevel: number | null;
  /** Star of every howlkin; null for none. */
  howlkinStar: number | null;
  wyrmspellCount: number;
  wyrmspellQuality: string | null;
  wyrmspellStar: number;
  affectionLevel: number;
}

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  codexPerFaction: 0,
  codexStep: 1,
  skins: false,
  noblePhantasmStar: null,
  noblePhantasmLevel: 1,
  subclassLevel: 0,
  talentLevel: 0,
  crownCoreLevel: 0,
  crownFactionLevel: 0,
  wyrmStars: 0,
  stellarRank: null,
  allianceLevel: null,
  howlkinStar: null,
  wyrmspellCount: 0,
  wyrmspellQuality: null,
  wyrmspellStar: 1,
  affectionLevel: 0,
};

export interface CharacterInfo {
  slug: string;
  class: string;
  factions: readonly string[];
}

function totalsOf(attrs: readonly AttrValue[], times = 1): AttrTotals {
  const totals: AttrTotals = new Map();
  for (const { attr, value } of attrs) addAttr(totals, attr, value * times);
  return totals;
}

/** The last row at or below a threshold: running totals reached so far. */
function reached<T>(rows: readonly T[], value: (row: T) => number, at: number) {
  let found: T | undefined;
  for (const row of rows) {
    if (value(row) <= at && (!found || value(row) >= value(found))) {
      found = row;
    }
  }
  return found;
}

/**
 * Each Luminary in the Codex gives every Luminary its faction's stats at its
 * step, so the bonus is the same for everyone.
 */
function codexBonus(systems: BonusSystems, settings: SystemSettings) {
  if (settings.codexPerFaction <= 0) return new Map();
  const step = systems.codex.find((row) => row.step === settings.codexStep);
  return mergeAttrs(
    ...(step?.stats ?? []).map((faction) =>
      totalsOf(faction.attrs, settings.codexPerFaction),
    ),
  );
}

function noblePhantasmBonus(
  systems: BonusSystems,
  settings: SystemSettings,
  character: CharacterInfo,
): AttrTotals {
  if (settings.noblePhantasmStar === null) return new Map();
  const star = systems.noblePhantasmStars.find(
    (row) => row.stars === settings.noblePhantasmStar,
  );
  const phantasm = systems.noblePhantasms.find(
    (row) => row.character_slug === character.slug,
  );
  if (!star || !phantasm) return new Map();
  const level = Math.min(settings.noblePhantasmLevel, star.max_level);
  const totals: AttrTotals = new Map();
  for (const stat of phantasm.stats ?? []) {
    addAttr(
      totals,
      stat.attr,
      (stat.base + stat.growth * (level - 1)) * star.stat_multiplier,
    );
  }
  return totals;
}

function subclassBonus(
  systems: BonusSystems,
  settings: SystemSettings,
  character: CharacterInfo,
): AttrTotals {
  const totals: AttrTotals = new Map();
  if (settings.subclassLevel <= 0) return totals;
  for (const subclass of systems.subclasses) {
    if (subclass.class !== character.class) continue;
    const level = Math.min(settings.subclassLevel, subclass.max_level);
    for (const bonus of subclass.class_bonus) {
      addAttr(totals, bonus.attr, bonus.value + bonus.per_level * (level - 1));
    }
  }
  return totals;
}

function talentBonus(
  systems: BonusSystems,
  settings: SystemSettings,
  character: CharacterInfo,
): AttrTotals {
  const totals: AttrTotals = new Map();
  if (settings.talentLevel <= 0) return totals;
  const tree = systems.talentTrees.find((row) => row.slug === character.class);
  for (const node of tree?.nodes ?? []) {
    if (node.kind !== 'stat') continue;
    const level = Math.min(settings.talentLevel, node.max_level);
    for (const stat of node.stats ?? []) {
      addAttr(totals, stat.attr, stat.values[level - 1] ?? 0);
    }
  }
  return totals;
}

function dragonCrownBonus(
  systems: BonusSystems,
  settings: SystemSettings,
  character: CharacterInfo,
): AttrTotals {
  return mergeAttrs(
    ...systems.dragonCrown.flatMap((track) => {
      const level = track.faction_slug
        ? character.factions.includes(track.faction_slug)
          ? settings.crownFactionLevel
          : 0
        : settings.crownCoreLevel;
      const row = track.levels.find((entry) => entry.level === level);
      return row ? [totalsOf(row.stats)] : [];
    }),
  );
}

function stellarBonus(
  systems: BonusSystems,
  settings: SystemSettings,
): AttrTotals {
  if (!settings.stellarRank) return new Map();
  const [tierSlug, rankText] = settings.stellarRank.split(':');
  const rank = systems.stellarPower
    .find((tier) => tier.slug === tierSlug)
    ?.ranks.find((row) => String(row.rank) === rankText);
  if (!rank) return new Map();
  return mergeAttrs(
    totalsOf(rank.stats),
    ...rank.upgrades.map((track) => totalsOf(track.stats, track.levels)),
  );
}

/** A Golden Alliance's effects are thresholds; every one reached adds up. */
function allianceBonus(
  alliances: readonly GoldenAlliance[],
  settings: SystemSettings,
): AttrTotals {
  if (settings.allianceLevel === null) return new Map();
  const level = settings.allianceLevel;
  return mergeAttrs(
    ...alliances.flatMap((alliance) =>
      alliance.effects
        .filter((effect) => effect.level <= level)
        .map((effect) => totalsOf(effect.attrs ?? [])),
    ),
  );
}

/**
 * Every howlkin's passives count for every Luminary, raised by its star.
 * PvP-only passives and those that grow with other progress (`per_progress`)
 * are left out.
 */
function howlkinBonus(
  systems: BonusSystems,
  howlkins: readonly Howlkin[],
  settings: SystemSettings,
  character: CharacterInfo,
): AttrTotals {
  const totals: AttrTotals = new Map();
  const star = settings.howlkinStar;
  if (star === null) return totals;
  const starTables = new Map(
    systems.howlkinStars.map((table) => [table.quality, table.stars]),
  );
  for (const howlkin of howlkins) {
    const stars = starTables.get(howlkin.quality) ?? [];
    const top = stars[stars.length - 1]?.star ?? 1;
    const bonus =
      stars.find((row) => row.star === Math.min(star, top))?.passive_bonus ?? 0;
    for (const passive of howlkin.passives ?? []) {
      if (passive.mode === 'pvp' || passive.per_progress) continue;
      if (passive.classes && !passive.classes.includes(character.class)) {
        continue;
      }
      addAttr(totals, passive.attr, passive.value * (1 + bonus));
    }
  }
  return totals;
}

function wyrmspellBonus(
  systems: BonusSystems,
  settings: SystemSettings,
): AttrTotals {
  if (settings.wyrmspellCount <= 0 || !settings.wyrmspellQuality) {
    return new Map();
  }
  const star = systems.wyrmspells
    .find((row) => row.quality === settings.wyrmspellQuality)
    ?.stars.find((row) => row.stars === settings.wyrmspellStar);
  return totalsOf(star?.character_attrs ?? [], settings.wyrmspellCount);
}

/** Every bonus system's attributes for one character. */
export function systemBonuses(
  systems: BonusSystems,
  settings: SystemSettings,
  character: CharacterInfo,
  options: { excludeTwOnly: boolean },
): AttrTotals {
  const counted = <T extends Collected>(items: readonly T[]) =>
    options.excludeTwOnly
      ? items.filter((item) => item.is_global !== false)
      : items;
  const skins = settings.skins
    ? systems.skins
        .filter((skin) => skin.character_slug === character.slug)
        .map((skin) => totalsOf(skin.attrs))
    : [];
  const starPower = reached(
    systems.wyrmStarPower,
    (row) => row.total_stars,
    settings.wyrmStars,
  );
  const affection = systems.affection.find(
    (row) => row.level === settings.affectionLevel,
  );
  return mergeAttrs(
    codexBonus(systems, settings),
    ...skins,
    noblePhantasmBonus(systems, settings, character),
    subclassBonus(systems, settings, character),
    talentBonus(systems, settings, character),
    dragonCrownBonus(systems, settings, character),
    totalsOf(starPower?.attrs ?? []),
    stellarBonus(systems, settings),
    allianceBonus(counted(systems.goldenAlliances), settings),
    howlkinBonus(systems, counted(systems.howlkins), settings, character),
    wyrmspellBonus(systems, settings),
    totalsOf(affection?.stats ?? []),
  );
}
