import ListPageHeader from '@/components/layout/ListPageHeader';
import DataFetchError from '@/components/ui/DataFetchError';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import { RegionContext } from '@/contexts/region';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import SimulatorBonusSettings, {
  type RelicChoice,
} from '@/features/simulator/components/SimulatorBonusSettings';
import SimulatorCharacterSelect from '@/features/simulator/components/SimulatorCharacterSelect';
import SimulatorSystemSettings from '@/features/simulator/components/SimulatorSystemSettings';
import SimulatorWyrm from '@/features/simulator/components/SimulatorWyrm';
import SimulatorBattlefield, {
  type BattlefieldUnit,
} from '@/features/simulator/components/SimulatorBattlefield';
import SimulatorSummary, {
  type Baseline,
} from '@/features/simulator/components/SimulatorSummary';
import SimulatorTimeline from '@/features/simulator/components/SimulatorTimeline';
import SimulatorBattleOutcome from '@/features/simulator/components/SimulatorBattleOutcome';
import SimulatorEnemyPicker, {
  type OpponentPick,
} from '@/features/simulator/components/SimulatorEnemyPicker';
import { enemyTeam } from '@/features/simulator/enemies';
import { enemyNames, type BattleOption } from '@/features/simulator/opponents';
import { useEnemyTables } from '@/features/simulator/use-enemy-tables';
import { getWyrmIcon } from '@/assets';
import { FILTER_TOOLBAR_STICKY_TOP } from '@/components/layout/FilterToolbar';
import {
  GRID_SIZE,
  ROW_STRIP_LABELS,
} from '@/features/teams/team-builder-constants';
import { getValidRows } from '@/features/teams/utils/team-builder';
import { loadSavedTeams } from '@/features/teams/saved-teams';
import {
  buildCharacterByIdentityMap,
  buildPreferredCharacterByNameMap,
  resolveCharacterByNameAndQuality,
} from '@/features/characters/utils/character-route';
import {
  decodeSetup,
  encodeSetup,
  SETUP_PARAM,
  teamSetup,
  type SetupSettings,
  type SimulatorSetup,
} from '@/features/simulator/setup-url';
import { useClipboard } from '@mantine/hooks';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_SYSTEM_SETTINGS,
  systemBonuses,
  type SystemSettings,
} from '@/features/simulator/bonus-systems';
import SimulatorResults from '@/features/simulator/components/SimulatorResults';
import { simulate, type SimulationResult } from '@/features/simulator/engine';
import {
  applyBonuses,
  bonusTotals,
  mergeAttrs,
  GEAR_PIECES,
  gearQualities,
  relicProgression,
  setPieces,
  setsAtQuality,
  type GearSettings,
} from '@/features/simulator/gear-relic-bonuses';
import { MAX_SKILL_LEVEL, maxWyrmStar } from '@/features/simulator/loadout';
import {
  DEFAULT_DUMMY_STATS,
  DEFAULT_SHARED_STATS,
  dummyUnit,
  maxStar,
  resolveSpell,
  simulatableSlugs,
  simulatableWyrms,
  STAT_FIELDS,
  summarize,
  TEAM_SIZE,
  teamUnits,
  WYRMSPELL_SLOTS,
  wyrmNames,
  wyrmUnit,
  type UnitNames,
  type WyrmChoice,
  cumulativeDamage,
  type CharacterRow,
  placeMembers,
  averageStats,
  type WyrmSlot,
  type DummyStats,
  type SharedStats,
} from '@/features/simulator/simulator-model';
import {
  classGrades,
  isClassLevelMaxed,
  maxLevelSettings,
  presetStats,
  starChoices,
  type LevelSettings,
} from '@/features/simulator/stat-preset';
import { useBattleTables } from '@/features/simulator/use-battle-tables';
import {
  useGear,
  useGearResonance,
  useGearSets,
  useOracleScrolls,
  useRelics,
  useWyrms,
  useWyrmspells,
} from '@/features/wiki/hooks/use-wiki-data';
import { useGradientAccent } from '@/hooks';
import { useRegionFiltered } from '@/hooks/use-region-filter';
import { parseNumberInput } from '@/utils';
import {
  Accordion,
  Alert,
  Button,
  Container,
  Divider,
  Drawer,
  Grid,
  Group,
  MultiSelect,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

const GRID_COLUMNS = 3;
import {
  IoCheckmark,
  IoFlaskOutline,
  IoLinkOutline,
  IoPeople,
  IoPlay,
  IoSettingsOutline,
  IoSkullOutline,
  IoStatsChartOutline,
} from 'react-icons/io5';

interface Slot {
  slug: string | null;
  star: number | null;
  /** Gear set slugs the character wears. */
  sets: string[];
}

const EMPTY_SLOT: Slot = { slug: null, star: null, sets: [] };

type StatsMode = 'preset' | 'shared';

type OpponentMode = 'dummy' | 'battle';

const NO_OPPONENT: OpponentPick = { kind: 'story', group: null, battle: null };

const GRADE_NAMES = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];

const DEFAULT_DURATION_SECONDS = 60;
const MAX_DURATION_SECONDS = 600;
const DEFAULT_CRIT_DAMAGE = 150;

const DUMMY_FIELDS: [keyof DummyStats, string][] = [
  ['hp', 'Max HP'],
  ['armor', 'Armor'],
  ['magicResist', 'Magic Resist'],
];

function numberValue(value: string | number, fallback: number): number {
  const parsed = parseNumberInput(value);
  return parsed == null || parsed < 0 ? fallback : parsed;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const formatStat = (value: number) => Math.round(value).toLocaleString();

export default function SimulatorPage() {
  const { accent } = useGradientAccent();
  const battle = useBattleTables();
  const { data: allCharacters, loading: charactersLoading } = useCharacters();
  const regionCharacters = useRegionFiltered(allCharacters);
  const wyrmData = useWyrms();
  const spellData = useWyrmspells();
  const [wyrmChoice, setWyrmChoice] = useState<WyrmChoice>(() => ({
    slug: null,
    star: null,
    stats: DEFAULT_SHARED_STATS,
    ownStats: false,
    spells: Array.from({ length: WYRMSPELL_SLOTS }, () => ({
      slug: null,
      quality: null,
      star: null,
    })),
  }));

  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: GRID_SIZE }, () => EMPTY_SLOT),
  );
  const [searchParams, setSearchParams] = useSearchParams();
  /** A setup from the link or a saved team, placed once the data is in. */
  const [pendingSetup, setPendingSetup] = useState<SimulatorSetup | null>(
    () => {
      const text = searchParams.get(SETUP_PARAM);
      if (!text) return null;
      try {
        return decodeSetup(text);
      } catch (error) {
        console.error('Could not read the simulator link:', error);
        return null;
      }
    },
  );
  const [setupNotice, setSetupNotice] = useState<string | null>(() =>
    searchParams.get(SETUP_PARAM) && !pendingSetup
      ? "This link's team couldn't be read, so the simulator starts empty."
      : null,
  );
  const savedTeams = useMemo(() => loadSavedTeams(), []);
  /** The cell or the wyrm whose drawer is open. */
  const [editing, setEditing] = useState<number | 'wyrm' | null>(null);
  const [statsMode, setStatsMode] = useState<StatsMode>('preset');
  const [stats, setStats] = useState<SharedStats>(DEFAULT_SHARED_STATS);
  const [levelChoice, setLevelChoice] = useState<LevelSettings | null>(null);
  const [gearChoice, setGearChoice] = useState<GearSettings | null>(null);
  const [relicChoice, setRelicChoice] = useState<RelicChoice | null>(null);
  const gearData = useGear();
  const setData = useGearSets();
  const resonanceData = useGearResonance();
  const relicData = useRelics();
  const scrollData = useOracleScrolls();
  const scrolls = useRegionFiltered(scrollData.data);
  const bonusSources = [
    wyrmData,
    spellData,
    gearData,
    setData,
    resonanceData,
    relicData,
    scrollData,
  ];
  const bonusError = bonusSources.find((source) => source.error)?.error;
  const [dummy, setDummy] = useState<DummyStats>(DEFAULT_DUMMY_STATS);
  const [opponentMode, setOpponentMode] = useState<OpponentMode>('dummy');
  const [opponent, setOpponent] = useState<OpponentPick>(NO_OPPONENT);
  const [opponentOption, setOpponentOption] = useState<BattleOption | null>(
    null,
  );
  const enemyData = useEnemyTables(opponentMode === 'battle');
  /** Names of the last run's fighters, by unit id. */
  const [fighterNames, setFighterNames] = useState<Map<string, string>>(
    () => new Map(),
  );
  const [skillLevel, setSkillLevel] = useState(MAX_SKILL_LEVEL);
  const [durationSeconds, setDurationSeconds] = useState(
    DEFAULT_DURATION_SECONDS,
  );
  const [critChance, setCritChance] = useState(0);
  const [critDamage, setCritDamage] = useState(DEFAULT_CRIT_DAMAGE);
  const [result, setResult] = useState<SimulationResult | null>(null);
  /** A run kept to compare later runs with. */
  const [pinned, setPinned] = useState<{
    result: SimulationResult;
    rows: CharacterRow[];
  } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const { tables, stats: statTables, systems } = battle;
  const { regionMode } = useContext(RegionContext);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(
    DEFAULT_SYSTEM_SETTINGS,
  );
  const grades = useMemo(
    () => (statTables ? classGrades(statTables) : []),
    [statTables],
  );
  const levelSettings =
    levelChoice ?? (statTables ? maxLevelSettings(statTables) : null);
  const peakLevels = statTables?.peakLevels ?? [];
  const peakEnabled =
    statTables != null &&
    levelSettings != null &&
    isClassLevelMaxed(statTables, levelSettings);

  /** The star a slot runs at: its pick, or the highest star it offers. */
  const slotStar = (slot: Slot): number | null => {
    if (!slot.slug || !tables || !statTables) return null;
    const choices = starChoices(statTables.stars, maxStar(tables, slot.slug));
    const top = choices[choices.length - 1]?.star ?? null;
    return slot.star != null && choices.some((c) => c.star === slot.star)
      ? slot.star
      : top;
  };

  const slotStats = (slot: Slot, star: number): SharedStats => {
    if (!slot.slug || statsMode !== 'preset' || !statTables || !levelSettings) {
      return stats;
    }
    return applyBonuses(
      presetStats(statTables, slot.slug, star, levelSettings),
      slotBonuses(slot.slug, slot.sets),
    );
  };

  const qualities = useMemo(
    () => gearQualities(gearData.data),
    [gearData.data],
  );
  const maxResonanceLevel = Math.max(
    0,
    ...resonanceData.data.map((level) => level.level),
  );
  const { maxCategoryLevel, starLevels } = relicProgression(scrolls);
  const gear: GearSettings = gearChoice ?? {
    quality: qualities[0] ?? null,
    resonanceLevel: maxResonanceLevel,
    extraAttackPercent: 0,
    extraHpPercent: 0,
  };
  const relic: RelicChoice = relicChoice ?? {
    scrolls: scrolls.map((scroll) => scroll.slug),
    categoryLevel: maxCategoryLevel,
    star: 0,
  };
  const setsBySlug = useMemo(
    () => new Map(setData.data.map((set) => [set.slug, set])),
    [setData.data],
  );
  const wearableSets = useMemo(
    () =>
      gear.quality
        ? setsAtQuality(gearData.data, setData.data, gear.quality)
        : [],
    [gearData.data, setData.data, gear.quality],
  );
  const chosenSets = (slugs: readonly string[]) =>
    slugs.flatMap((slug) => {
      const set = setsBySlug.get(slug);
      return set && wearableSets.includes(set) ? [set] : [];
    });

  const characterMap = useMemo(
    () => new Map(allCharacters.map((c) => [c.slug, c])),
    [allCharacters],
  );

  const slotBonuses = (slug: string, sets: readonly string[]) => {
    const character = statTables?.characters.get(slug);
    if (!character) throw new Error(`No stat data for ${slug}`);
    const systemTotals = systems
      ? systemBonuses(
          systems,
          systemSettings,
          {
            slug,
            class: character.class,
            factions: characterMap.get(slug)?.factions ?? [],
          },
          { excludeTwOnly: regionMode === 'global' },
        )
      : new Map<number, number>();
    const gearTotals = bonusTotals(
      {
        gear: gearData.data,
        sets: setData.data,
        resonance: resonanceData.data,
        relics: relicData.data,
      },
      gear,
      {
        scrolls: relic.scrolls,
        categoryLevel: relic.categoryLevel,
        starMultiplier: starLevels[relic.star]?.stat_multiplier ?? 1,
      },
      chosenSets(sets),
      character.class,
    );
    return mergeAttrs(gearTotals, systemTotals);
  };

  const setLevel = (change: Partial<LevelSettings>) => {
    if (!levelSettings) return;
    setLevelChoice({ ...levelSettings, ...change });
  };
  const characters = useMemo(() => {
    if (!tables) return [];
    const slugs = simulatableSlugs(tables);
    return regionCharacters.filter((character) => slugs.has(character.slug));
  }, [tables, regionCharacters]);
  const taken = useMemo(
    () => new Set(slots.flatMap((slot) => (slot.slug ? [slot.slug] : []))),
    [slots],
  );
  const wyrms = useMemo(() => {
    if (!tables) return [];
    const slugs = simulatableWyrms(tables);
    return wyrmData.data.filter((wyrm) => slugs.has(wyrm.slug));
  }, [tables, wyrmData.data]);

  /** The placed characters' stats, or none while any can't be worked out. */
  const teamStats = (): SharedStats[] | null => {
    try {
      return slots.flatMap((slot) => {
        const star = slotStar(slot);
        return slot.slug && star != null ? [slotStats(slot, star)] : [];
      });
    } catch {
      // The run reports the stat problem itself; the estimate just waits.
      return null;
    }
  };
  const estimatedWyrmStats = averageStats(teamStats() ?? []);

  /** The wyrm as it runs: none until one is picked. */
  const wyrmSlot = (): WyrmSlot | null => {
    if (!wyrmChoice.slug || !tables) return null;
    const top = maxWyrmStar(tables, wyrmChoice.slug);
    return {
      slug: wyrmChoice.slug,
      star:
        wyrmChoice.star != null && wyrmChoice.star <= top
          ? wyrmChoice.star
          : top,
      stats:
        wyrmChoice.ownStats || !estimatedWyrmStats
          ? wyrmChoice.stats
          : estimatedWyrmStats,
      spells: wyrmChoice.spells.flatMap((choice) => {
        const picked = resolveSpell(tables, choice);
        return choice.slug && picked ? [{ slug: choice.slug, ...picked }] : [];
      }),
    };
  };

  const [ranWyrm, setRanWyrm] = useState<WyrmSlot | null>(null);
  const onOpponentOption = useCallback(
    (option: BattleOption | null) => setOpponentOption(option),
    [],
  );
  const rows = useMemo(() => {
    if (!result || !tables) return [];
    const others = new Map<string, UnitNames>();
    if (ranWyrm) {
      const wyrm = wyrmData.data.find((w) => w.slug === ranWyrm.slug);
      others.set(
        ranWyrm.slug,
        wyrmNames(
          tables,
          ranWyrm,
          wyrm?.name ?? ranWyrm.slug,
          wyrm?.skills[0]?.name,
          new Map(spellData.data.map((spell) => [spell.slug, spell.name])),
        ),
      );
    }
    return summarize(result, tables, characterMap, others);
  }, [result, tables, characterMap, ranWyrm, wyrmData.data, spellData.data]);

  const setSlot = (index: number, slot: Slot) =>
    setSlots((current) => current.map((s, i) => (i === index ? slot : s)));

  const pickedBattle =
    opponentMode === 'battle' && opponent.group != null
      ? opponent.battle
      : null;
  const run = () => {
    if (!tables) return;
    try {
      const team = slots.flatMap((slot, cell) => {
        const star = slotStar(slot);
        if (!slot.slug || star == null) return [];
        return [{ slug: slot.slug, star, stats: slotStats(slot, star), cell }];
      });
      const wyrm = wyrmSlot();
      let foes: ReturnType<typeof enemyTeam>['side'] | undefined;
      if (opponentMode === 'battle') {
        if (pickedBattle == null || !enemyData.tables) return;
        foes = enemyTeam(tables, enemyData.tables, pickedBattle).side;
      }
      const characterName = (slug: string) => characterMap.get(slug)?.name;
      setFighterNames(
        new Map([
          ...team.map(
            (member) =>
              [member.slug, characterName(member.slug) ?? member.slug] as const,
          ),
          ...(foes
            ? enemyNames(foes.units, opponentOption, characterName)
            : []),
        ]),
      );
      setResult(
        simulate(
          tables,
          teamUnits(tables, team, skillLevel),
          foes ?? dummyUnit(dummy),
          {
            durationMs: durationSeconds * 1000,
            critChance: critChance / 100,
            critDamage: critDamage / 100,
            wyrm: wyrm ? wyrmUnit(tables, wyrm) : undefined,
          },
        ),
      );
      setRanWyrm(wyrm);
      setRunError(null);
    } catch (error) {
      console.error('Simulation failed:', error);
      setResult(null);
      setRanWyrm(null);
      setRunError(error instanceof Error ? error.message : String(error));
    }
  };

  /** The editor for one cell's character: who, their star and gear sets. */
  const slotEditor = (index: number) => {
    const slot = slots[index];
    const row = Math.floor(index / GRID_COLUMNS);
    const rowCharacters = characters.filter((character) =>
      getValidRows(character.character_class).includes(row),
    );
    const star = slotStar(slot);
    const choices =
      slot.slug && tables && statTables
        ? starChoices(statTables.stars, maxStar(tables, slot.slug))
        : [];
    let preview: string | null = null;
    if (slot.slug && star != null && statsMode === 'preset') {
      try {
        const own = slotStats(slot, star);
        preview = `Attack ${formatStat(own.attack)} · HP ${formatStat(own.hp)}`;
      } catch (error) {
        preview = error instanceof Error ? error.message : String(error);
      }
    }
    const worn = chosenSets(slot.sets);
    const piecesUsed = setPieces(worn);
    return (
      <Stack gap="sm">
        <SimulatorCharacterSelect
          label="Character"
          characters={rowCharacters}
          taken={taken}
          value={slot.slug}
          onChange={(slug) => setSlot(index, { ...EMPTY_SLOT, slug })}
        />
        <Select
          label="Star"
          disabled={!slot.slug}
          allowDeselect={false}
          data={choices.map((c) => ({
            value: String(c.star),
            label: c.label,
          }))}
          value={star == null ? null : String(star)}
          onChange={(value) =>
            setSlot(index, {
              ...slot,
              star: value == null ? null : Number(value),
            })
          }
        />
        {statsMode === 'preset' && gear.quality && (
          <MultiSelect
            label="Gear sets"
            placeholder={slot.slug ? 'No set bonus' : undefined}
            disabled={!slot.slug}
            data={wearableSets.map((set) => ({
              value: set.slug,
              label: `${set.name} (${set.set_bonus?.quantity ?? 0})`,
              disabled:
                !worn.includes(set) &&
                piecesUsed + (set.set_bonus?.quantity ?? 0) > GEAR_PIECES,
            }))}
            value={worn.map((set) => set.slug)}
            onChange={(sets) => setSlot(index, { ...slot, sets })}
          />
        )}
        {preview && (
          <Text size="xs" c="dimmed">
            {preview}
          </Text>
        )}
      </Stack>
    );
  };

  const loading =
    battle.loading ||
    charactersLoading ||
    bonusSources.some((source) => source.loading);

  const applySettings = (settings: SetupSettings) => {
    if (settings.statsMode) setStatsMode(settings.statsMode);
    if (settings.stats) setStats(settings.stats);
    if (settings.level) setLevelChoice(settings.level);
    if (settings.gear) setGearChoice(settings.gear);
    if (settings.relic) setRelicChoice(settings.relic);
    if (settings.systems)
      setSystemSettings({ ...DEFAULT_SYSTEM_SETTINGS, ...settings.systems });
    if (settings.dummy) setDummy(settings.dummy);
    if (settings.opponent) {
      setOpponentMode('battle');
      setOpponent(settings.opponent);
    }
    if (settings.skillLevel != null)
      setSkillLevel(clamp(Math.round(settings.skillLevel), 1, MAX_SKILL_LEVEL));
    if (settings.durationSeconds != null)
      setDurationSeconds(
        clamp(settings.durationSeconds, 1, MAX_DURATION_SECONDS),
      );
    if (settings.critChance != null)
      setCritChance(Math.min(100, settings.critChance));
    if (settings.critDamage != null)
      setCritDamage(Math.max(100, settings.critDamage));
  };

  /** The page as a setup, writing only what differs from its defaults. */
  const currentSetup = (): SimulatorSetup => {
    const same = (a: unknown, b: unknown) =>
      JSON.stringify(a) === JSON.stringify(b);
    const systems = Object.fromEntries(
      Object.entries(systemSettings).filter(
        ([key, value]) =>
          !same(value, DEFAULT_SYSTEM_SETTINGS[key as keyof SystemSettings]),
      ),
    );
    const settings: SetupSettings = {
      ...(statsMode !== 'preset' ? { statsMode } : {}),
      ...(!same(stats, DEFAULT_SHARED_STATS) ? { stats } : {}),
      ...(levelChoice ? { level: levelChoice } : {}),
      ...(gearChoice ? { gear: gearChoice } : {}),
      ...(relicChoice ? { relic: relicChoice } : {}),
      ...(Object.keys(systems).length > 0 ? { systems } : {}),
      ...(!same(dummy, DEFAULT_DUMMY_STATS) ? { dummy } : {}),
      ...(pickedBattle != null && opponent.group != null
        ? {
            opponent: {
              kind: opponent.kind,
              group: opponent.group,
              battle: pickedBattle,
            },
          }
        : {}),
      ...(skillLevel !== MAX_SKILL_LEVEL ? { skillLevel } : {}),
      ...(durationSeconds !== DEFAULT_DURATION_SECONDS
        ? { durationSeconds }
        : {}),
      ...(critChance !== 0 ? { critChance } : {}),
      ...(critDamage !== DEFAULT_CRIT_DAMAGE ? { critDamage } : {}),
    };
    const spells = wyrmChoice.spells.map((spell) =>
      spell.slug
        ? {
            slug: spell.slug,
            ...(spell.quality != null ? { quality: spell.quality } : {}),
            ...(spell.star != null ? { star: spell.star } : {}),
          }
        : null,
    );
    return {
      members: slots.flatMap((slot, cell) =>
        slot.slug
          ? [
              {
                slug: slot.slug,
                cell,
                ...(slot.star != null ? { star: slot.star } : {}),
                ...(slot.sets.length > 0 ? { sets: slot.sets } : {}),
              },
            ]
          : [],
      ),
      ...(wyrmChoice.slug ? { wyrm: wyrmChoice.slug } : {}),
      ...(wyrmChoice.slug && wyrmChoice.star != null
        ? { wyrmStar: wyrmChoice.star }
        : {}),
      ...(wyrmChoice.slug && wyrmChoice.ownStats
        ? { wyrmStats: wyrmChoice.stats }
        : {}),
      ...(spells.some(Boolean) ? { spells } : {}),
      ...(Object.keys(settings).length > 0 ? { settings } : {}),
    };
  };
  const setup = currentSetup();
  const encodedSetup =
    setup.members.length > 0 || setup.wyrm || setup.settings
      ? encodeSetup(setup)
      : null;
  const linkedSetup = searchParams.get(SETUP_PARAM);
  useEffect(() => {
    // A link's setup is read once the data is in; writing before then would
    // replace it with the empty page.
    if (pendingSetup != null || encodedSetup === linkedSetup) return;
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params);
        if (encodedSetup) next.set(SETUP_PARAM, encodedSetup);
        else next.delete(SETUP_PARAM);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }, [encodedSetup, linkedSetup, pendingSetup, setSearchParams]);
  const clipboard = useClipboard({ timeout: 2000 });
  const shareLink = () => {
    const url = new URL(window.location.href);
    if (encodedSetup) url.searchParams.set(SETUP_PARAM, encodedSetup);
    else url.searchParams.delete(SETUP_PARAM);
    return url.toString();
  };

  const setupReady =
    pendingSetup != null && !loading && tables != null && characters.length > 0;
  if (setupReady) {
    const setup = pendingSetup;
    setPendingSetup(null);
    const preferred = buildPreferredCharacterByNameMap(characters);
    const byIdentity = buildCharacterByIdentityMap(characters);
    const missing: string[] = [];
    const memberBySlug = new Map<string, SimulatorSetup['members'][number]>();
    const placements = setup.members.flatMap((member) => {
      const character = resolveCharacterByNameAndQuality(
        member.slug,
        member.quality,
        preferred,
        byIdentity,
      );
      if (!character) {
        missing.push(member.slug);
        return [];
      }
      memberBySlug.set(character.slug, member);
      return [
        {
          key: character.slug,
          cell: member.cell,
          validRows: getValidRows(character.character_class),
        },
      ];
    });
    const { cells: placed, dropped } = placeMembers(
      placements,
      GRID_SIZE,
      GRID_COLUMNS,
    );
    setSlots(
      placed.map((slug) => {
        if (!slug) return EMPTY_SLOT;
        const member = memberBySlug.get(slug);
        return { slug, star: member?.star ?? null, sets: member?.sets ?? [] };
      }),
    );
    const wyrmKnown = wyrms.some((wyrm) => wyrm.slug === setup.wyrm);
    if (setup.wyrm && !wyrmKnown) missing.push(setup.wyrm);
    const spellSlugs = new Set(
      [...tables.wyrmspells.values()].flatMap((row) =>
        row.slug ? [row.slug] : [],
      ),
    );
    const spells = wyrmChoice.spells.map((_, index) => {
      const spell = setup.spells?.[index] ?? null;
      if (spell && !spellSlugs.has(spell.slug)) missing.push(spell.slug);
      return spell && spellSlugs.has(spell.slug)
        ? {
            slug: spell.slug,
            quality: spell.quality ?? null,
            star: spell.star ?? null,
          }
        : { slug: null, quality: null, star: null };
    });
    setWyrmChoice((current) => ({
      ...current,
      slug: wyrmKnown ? (setup.wyrm ?? null) : null,
      star: setup.wyrmStar ?? null,
      ownStats: setup.wyrmStats != null,
      stats: setup.wyrmStats ?? current.stats,
      spells,
    }));
    if (setup.settings) applySettings(setup.settings);
    setResult(null);
    const left = [...missing, ...dropped];
    setSetupNotice(
      left.length > 0
        ? `Left out, as the simulator can't run them or has no cell for them: ${left.join(', ')}.`
        : null,
    );
  }

  const cells = slots.map((slot): BattlefieldUnit | null => {
    const star = slotStar(slot);
    const character = slot.slug ? characterMap.get(slot.slug) : undefined;
    if (!slot.slug || star == null) return null;
    let preview: string | undefined;
    if (statsMode === 'preset') {
      try {
        const own = slotStats(slot, star);
        preview = `ATK ${formatStat(own.attack)} · HP ${formatStat(own.hp)}`;
      } catch (error) {
        preview = error instanceof Error ? error.message : String(error);
      }
    }
    const choices =
      tables && statTables
        ? starChoices(statTables.stars, maxStar(tables, slot.slug))
        : [];
    return {
      slug: slot.slug,
      name: character?.name ?? slot.slug,
      quality: character?.quality,
      detail: choices.find((c) => c.star === star)?.label ?? `Star ${star}`,
      preview,
    };
  });
  const pickedWyrm = wyrms.find((wyrm) => wyrm.slug === wyrmChoice.slug);
  const wyrmCell: BattlefieldUnit | null =
    pickedWyrm && tables
      ? {
          slug: pickedWyrm.slug,
          name: pickedWyrm.name,
          detail: `${wyrmSlot()?.star ?? ''}★ · ${wyrmChoice.spells.filter((spell) => spell.slug).length} wyrmspells`,
        }
      : null;
  const editingCell = typeof editing === 'number' ? editing : null;

  const baseline: Baseline | null =
    pinned && pinned.result !== result
      ? {
          dps: pinned.result.totalDamage / (pinned.result.endedAtMs / 1000),
          unitDps: new Map(pinned.rows.map((row) => [row.slug, row.dps])),
        }
      : null;

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="lg">
        <ListPageHeader title="Battle Simulator" />

        <Alert
          variant="light"
          color={accent.primary}
          icon={<IoFlaskOutline />}
          title="Experimental"
        >
          The simulator runs the game&apos;s own skill data: a team of up to six
          characters and a wyrm fights a training dummy that never fights back,
          or the enemies of a story stage, Trial floor, Heart Trial or boss,
          which do. Enemy stats are worked out from the game data and are
          estimates. Stats come from each character&apos;s Class Level,
          aptitude, star, gear, relics and other bonus systems; or give everyone
          the same stats to compare skill kits rather than builds. Some
          mechanics aren&apos;t simulated yet, and those are listed after each
          run. Crit, team energy and several other rules are still being checked
          against real fights, so treat the numbers as estimates.
        </Alert>

        {bonusError && (
          <DataFetchError
            title="Could not load the gear and relic data"
            message={bonusError.message}
            onRetry={() => bonusSources.forEach((source) => source.retry())}
          />
        )}
        {enemyData.error && (
          <DataFetchError
            title="Could not load the enemy data"
            message={enemyData.error.message}
            onRetry={enemyData.retry}
          />
        )}
        {battle.error && (
          <DataFetchError
            title="Could not load the battle data"
            message={battle.error.message}
            onRetry={battle.retry}
          />
        )}

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, lg: 8 }}>
            <Stack gap="lg">
              <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
                <Stack gap="md">
                  <Group justify="space-between" align="baseline">
                    <Title order={2} size="h3">
                      <Group gap="xs">
                        <IoPeople />
                        Your team
                      </Group>
                    </Title>
                    <Group gap="xs">
                      <Text size="sm" c="dimmed">
                        {taken.size}/{TEAM_SIZE} characters
                      </Text>
                      {savedTeams.length > 0 && (
                        <Select
                          size="xs"
                          placeholder="Load a saved team"
                          aria-label="Load a saved team"
                          data={savedTeams.map((team, index) => ({
                            value: String(index),
                            label: team.name || `Team ${index + 1}`,
                          }))}
                          value={null}
                          onChange={(value) => {
                            const team =
                              value == null
                                ? undefined
                                : savedTeams[Number(value)];
                            if (team) setPendingSetup(teamSetup(team));
                          }}
                        />
                      )}
                      <Button
                        size="xs"
                        variant="subtle"
                        color="gray"
                        disabled={taken.size === 0 && !wyrmChoice.slug}
                        onClick={() => {
                          setSlots(slots.map(() => EMPTY_SLOT));
                          setWyrmChoice((current) => ({
                            ...current,
                            slug: null,
                            star: null,
                            spells: current.spells.map(() => ({
                              slug: null,
                              quality: null,
                              star: null,
                            })),
                          }));
                          setSetupNotice(null);
                        }}
                      >
                        Clear
                      </Button>
                    </Group>
                  </Group>
                  {setupNotice && (
                    <Alert
                      variant="light"
                      color="yellow"
                      withCloseButton
                      onClose={() => setSetupNotice(null)}
                    >
                      {setupNotice}
                    </Alert>
                  )}
                  {loading ? (
                    <Skeleton height={440} radius="sm" />
                  ) : (
                    <SimulatorBattlefield
                      cells={cells}
                      wyrm={wyrmCell}
                      wyrmIcon={
                        pickedWyrm ? getWyrmIcon(pickedWyrm.slug) : undefined
                      }
                      full={taken.size >= TEAM_SIZE}
                      accent={accent.primary}
                      onSelect={setEditing}
                    />
                  )}
                </Stack>
              </StaticSurface>

              <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
                <Stack gap="md">
                  <Title order={2} size="h3">
                    <Group gap="xs">
                      <IoSkullOutline />
                      Opponent
                    </Group>
                  </Title>
                  <SegmentedControl
                    value={opponentMode}
                    onChange={(value) => setOpponentMode(value as OpponentMode)}
                    data={[
                      { value: 'dummy', label: 'Training dummy' },
                      { value: 'battle', label: 'Game battle' },
                    ]}
                    style={{ alignSelf: 'flex-start' }}
                  />
                  {opponentMode === 'dummy' ? (
                    <>
                      <Text size="sm" c="dimmed">
                        It never fights back and stays at full HP, so damage
                        based on its HP stays the same all fight.
                      </Text>
                      <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="md">
                        {DUMMY_FIELDS.map(([key, label]) => (
                          <NumberInput
                            key={key}
                            label={label}
                            min={0}
                            thousandSeparator=","
                            value={dummy[key]}
                            onChange={(value) =>
                              setDummy((current) => ({
                                ...current,
                                [key]: numberValue(value, 0),
                              }))
                            }
                          />
                        ))}
                      </SimpleGrid>
                    </>
                  ) : (
                    <>
                      <Text size="sm" c="dimmed">
                        The enemies fight back, and the fight ends when a side
                        falls or time runs out. Your team stands on the grid as
                        placed, facing the enemies&apos; front row.
                      </Text>
                      <SimulatorEnemyPicker
                        value={opponent}
                        onChange={setOpponent}
                        onOption={onOpponentOption}
                      />
                    </>
                  )}
                </Stack>
              </StaticSurface>

              <Accordion variant="separated" radius="md">
                <Accordion.Item value="stats">
                  <Accordion.Control icon={<IoStatsChartOutline />}>
                    <Text fw={600}>Stats &amp; bonuses</Text>
                    <Text size="xs" c="dimmed">
                      {statsMode === 'preset'
                        ? 'From Class Level, star, gear, relics and other bonus systems'
                        : 'The same stats for everyone'}
                    </Text>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
                      <SegmentedControl
                        value={statsMode}
                        onChange={(value) => setStatsMode(value as StatsMode)}
                        data={[
                          {
                            value: 'preset',
                            label: 'From Class Level and star',
                          },
                          { value: 'shared', label: 'Same for everyone' },
                        ]}
                        style={{ alignSelf: 'flex-start' }}
                      />
                      {statsMode === 'preset' ? (
                        <>
                          <Text size="sm" c="dimmed">
                            Every class at this Class Level. Each
                            character&apos;s stats are their class&apos;s stats
                            times their aptitude and star multiplier, plus the
                            gear, relic and other bonuses below. How the game
                            combines these isn&apos;t confirmed, so treat them
                            as approximate.
                          </Text>
                          <SimpleGrid
                            cols={{ base: 2, sm: 3, lg: 5 }}
                            spacing="md"
                          >
                            <Select
                              label="Class Level grade"
                              allowDeselect={false}
                              disabled={!levelSettings}
                              data={grades.map(({ grade }) => ({
                                value: String(grade),
                                label: GRADE_NAMES[grade - 1] ?? String(grade),
                              }))}
                              value={
                                levelSettings
                                  ? String(levelSettings.grade)
                                  : null
                              }
                              onChange={(value) => {
                                const grade = grades.find(
                                  (g) => String(g.grade) === value,
                                );
                                if (!grade || !levelSettings) return;
                                setLevel({
                                  grade: grade.grade,
                                  level: Math.min(
                                    levelSettings.level,
                                    grade.maxLevel,
                                  ),
                                });
                              }}
                            />
                            <NumberInput
                              label="Class Level"
                              disabled={!levelSettings}
                              min={1}
                              max={
                                grades.find(
                                  (g) => g.grade === levelSettings?.grade,
                                )?.maxLevel
                              }
                              value={levelSettings?.level ?? ''}
                              onChange={(value) => {
                                const top =
                                  grades.find(
                                    (g) => g.grade === levelSettings?.grade,
                                  )?.maxLevel ?? 1;
                                setLevel({
                                  level: clamp(numberValue(value, 1), 1, top),
                                });
                              }}
                            />
                            <NumberInput
                              label="Peak level"
                              description="After the last Class Level"
                              disabled={!peakEnabled}
                              min={peakLevels[0]?.level}
                              max={peakLevels[peakLevels.length - 1]?.level}
                              value={
                                peakEnabled
                                  ? (levelSettings?.peakLevel ?? '')
                                  : ''
                              }
                              onChange={(value) =>
                                setLevel({
                                  peakLevel: clamp(
                                    numberValue(value, 0),
                                    peakLevels[0]?.level ?? 0,
                                    peakLevels[peakLevels.length - 1]?.level ??
                                      0,
                                  ),
                                })
                              }
                            />
                          </SimpleGrid>
                          <SimulatorBonusSettings
                            qualities={qualities}
                            maxResonanceLevel={maxResonanceLevel}
                            gear={gear}
                            onGearChange={(change) =>
                              setGearChoice({ ...gear, ...change })
                            }
                            scrolls={scrolls}
                            maxCategoryLevel={maxCategoryLevel}
                            starLevels={starLevels}
                            relic={relic}
                            onRelicChange={(change) =>
                              setRelicChoice({ ...relic, ...change })
                            }
                          />
                          {systems && (
                            <SimulatorSystemSettings
                              systems={systems}
                              settings={systemSettings}
                              onChange={(change) =>
                                setSystemSettings((current) => ({
                                  ...current,
                                  ...change,
                                }))
                              }
                            />
                          )}
                        </>
                      ) : (
                        <>
                          <Text size="sm" c="dimmed">
                            Stats for every character, as shown on their stat
                            screen.
                          </Text>
                          <SimpleGrid
                            cols={{ base: 2, sm: 3, lg: 5 }}
                            spacing="md"
                          >
                            {STAT_FIELDS.map(([key, label]) => (
                              <NumberInput
                                key={key}
                                label={label}
                                min={0}
                                thousandSeparator=","
                                value={stats[key]}
                                onChange={(value) =>
                                  setStats((current) => ({
                                    ...current,
                                    [key]: numberValue(value, 0),
                                  }))
                                }
                              />
                            ))}
                          </SimpleGrid>
                        </>
                      )}
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              </Accordion>
            </Stack>
          </Grid.Col>

          <Grid.Col
            span={{ base: 12, lg: 4 }}
            style={{
              position: 'sticky',
              top: FILTER_TOOLBAR_STICKY_TOP,
            }}
          >
            <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
              <Stack gap="md">
                <Title order={2} size="h3">
                  <Group gap="xs">
                    <IoSettingsOutline />
                    Fight
                  </Group>
                </Title>
                <SimpleGrid cols={2} spacing="sm">
                  <NumberInput
                    label="Skill level"
                    description={`1-${MAX_SKILL_LEVEL}, for every skill`}
                    min={1}
                    max={MAX_SKILL_LEVEL}
                    value={skillLevel}
                    onChange={(value) =>
                      setSkillLevel(
                        Math.min(
                          MAX_SKILL_LEVEL,
                          Math.max(1, numberValue(value, 1)),
                        ),
                      )
                    }
                  />
                  <NumberInput
                    label="Fight length (s)"
                    min={1}
                    max={MAX_DURATION_SECONDS}
                    value={durationSeconds}
                    onChange={(value) =>
                      setDurationSeconds(
                        Math.min(
                          MAX_DURATION_SECONDS,
                          Math.max(
                            1,
                            numberValue(value, DEFAULT_DURATION_SECONDS),
                          ),
                        ),
                      )
                    }
                  />
                  <NumberInput
                    label="Crit chance (%)"
                    description="Applied as average damage"
                    min={0}
                    max={100}
                    value={critChance}
                    onChange={(value) =>
                      setCritChance(Math.min(100, numberValue(value, 0)))
                    }
                  />
                  <NumberInput
                    label="Crit damage (%)"
                    min={100}
                    value={critDamage}
                    onChange={(value) =>
                      setCritDamage(
                        Math.max(100, numberValue(value, DEFAULT_CRIT_DAMAGE)),
                      )
                    }
                  />
                </SimpleGrid>
                <Group>
                  <Button
                    leftSection={<IoPlay />}
                    onClick={run}
                    loading={opponentMode === 'battle' && enemyData.loading}
                    disabled={
                      !tables ||
                      taken.size === 0 ||
                      (opponentMode === 'battle' &&
                        (pickedBattle == null || !enemyData.tables))
                    }
                  >
                    Run simulation
                  </Button>
                  <Button
                    variant="light"
                    leftSection={
                      clipboard.copied ? <IoCheckmark /> : <IoLinkOutline />
                    }
                    onClick={() => clipboard.copy(shareLink())}
                  >
                    {clipboard.copied ? 'Link copied' : 'Copy link'}
                  </Button>
                  {taken.size === 0 && !loading ? (
                    <Text size="sm" c="dimmed">
                      Pick at least one character.
                    </Text>
                  ) : (
                    opponentMode === 'battle' &&
                    pickedBattle == null && (
                      <Text size="sm" c="dimmed">
                        Pick a battle to fight.
                      </Text>
                    )
                  )}
                </Group>
                {result && (
                  <>
                    <Divider />
                    <SimulatorSummary
                      result={result}
                      rows={rows}
                      accent={accent.primary}
                      baseline={baseline}
                      pinned={pinned?.result === result}
                      onPinChange={(pin) =>
                        setPinned(pin ? { result, rows } : null)
                      }
                    />
                  </>
                )}
              </Stack>
            </StaticSurface>
          </Grid.Col>
        </Grid>

        {runError && (
          <Alert variant="light" color="red" title="The simulation failed">
            {runError}
          </Alert>
        )}
        {result && (
          <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
            <Stack gap="sm">
              <Title order={2} size="h3">
                Damage over time
              </Title>
              <SimulatorTimeline
                series={[
                  {
                    label: 'This run',
                    points: cumulativeDamage(result, 1000),
                  },
                  ...(pinned && pinned.result !== result
                    ? [
                        {
                          label: 'Pinned run',
                          points: cumulativeDamage(pinned.result, 1000),
                        },
                      ]
                    : []),
                ]}
              />
              {pinned?.result === result && (
                <Text size="xs" c="dimmed">
                  Pinned. Change the team or settings and run again to see both
                  runs here.
                </Text>
              )}
            </Stack>
          </StaticSurface>
        )}
        {result?.battle && (
          <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
            <SimulatorBattleOutcome
              battle={result.battle}
              names={fighterNames}
              accent={accent.primary}
            />
          </StaticSurface>
        )}
        {result && <SimulatorResults result={result} rows={rows} />}

        <Drawer
          opened={editingCell != null}
          onClose={() => setEditing(null)}
          position="right"
          title={
            editingCell != null
              ? `${ROW_STRIP_LABELS[Math.floor(editingCell / GRID_COLUMNS)]} row, position ${(editingCell % GRID_COLUMNS) + 1}`
              : undefined
          }
        >
          {editingCell != null && (
            <Stack gap="md">
              {slotEditor(editingCell)}
              {slots[editingCell].slug && (
                <Button
                  variant="light"
                  color="red"
                  onClick={() => {
                    setSlot(editingCell, EMPTY_SLOT);
                    setEditing(null);
                  }}
                >
                  Remove from team
                </Button>
              )}
            </Stack>
          )}
        </Drawer>
        <Drawer
          opened={editing === 'wyrm'}
          onClose={() => setEditing(null)}
          position="right"
          size="lg"
          title="Wyrm"
        >
          {tables && (
            <SimulatorWyrm
              tables={tables}
              wyrms={wyrms}
              spells={spellData.data}
              value={wyrmChoice}
              estimatedStats={estimatedWyrmStats}
              onChange={setWyrmChoice}
            />
          )}
        </Drawer>
      </Stack>
    </Container>
  );
}
