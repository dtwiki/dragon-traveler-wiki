import ListPageHeader from '@/components/layout/ListPageHeader';
import DataFetchError from '@/components/ui/DataFetchError';
import { StaticSurface } from '@/components/ui/Surface';
import { PAGE_WIDTH } from '@/constants/ui';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import SimulatorCharacterSelect from '@/features/simulator/components/SimulatorCharacterSelect';
import SimulatorResults from '@/features/simulator/components/SimulatorResults';
import { simulate, type SimulationResult } from '@/features/simulator/engine';
import { MAX_SKILL_LEVEL } from '@/features/simulator/loadout';
import {
  DEFAULT_DUMMY_STATS,
  DEFAULT_SHARED_STATS,
  dummyUnit,
  maxStar,
  simulatableSlugs,
  summarize,
  TEAM_SIZE,
  teamUnits,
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
import { useGradientAccent } from '@/hooks';
import { useRegionFiltered } from '@/hooks/use-region-filter';
import { parseNumberInput } from '@/utils';
import {
  Alert,
  Button,
  Container,
  Group,
  NumberInput,
  SegmentedControl,
  Select,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useMemo, useState } from 'react';
import {
  IoFlaskOutline,
  IoPeople,
  IoPlay,
  IoSettingsOutline,
} from 'react-icons/io5';

interface Slot {
  slug: string | null;
  star: number | null;
}

type StatsMode = 'preset' | 'shared';

const GRADE_NAMES = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'];

const DEFAULT_DURATION_SECONDS = 60;
const MAX_DURATION_SECONDS = 600;

const STAT_FIELDS: [keyof SharedStats, string][] = [
  ['attack', 'Attack'],
  ['hp', 'Max HP'],
  ['armor', 'Armor'],
  ['magicResist', 'Magic Resist'],
  ['penetration', 'Penetration'],
];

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

  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: TEAM_SIZE }, () => ({ slug: null, star: null })),
  );
  const [statsMode, setStatsMode] = useState<StatsMode>('preset');
  const [stats, setStats] = useState<SharedStats>(DEFAULT_SHARED_STATS);
  const [levelChoice, setLevelChoice] = useState<LevelSettings | null>(null);
  const [dummy, setDummy] = useState<DummyStats>(DEFAULT_DUMMY_STATS);
  const [skillLevel, setSkillLevel] = useState(MAX_SKILL_LEVEL);
  const [durationSeconds, setDurationSeconds] = useState(
    DEFAULT_DURATION_SECONDS,
  );
  const [critChance, setCritChance] = useState(0);
  const [critDamage, setCritDamage] = useState(150);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const { tables, stats: statTables } = battle;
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

  const slotStats = (slug: string, star: number): SharedStats =>
    statsMode === 'preset' && statTables && levelSettings
      ? presetStats(statTables, slug, star, levelSettings)
      : stats;

  const setLevel = (change: Partial<LevelSettings>) => {
    if (!levelSettings) return;
    setLevelChoice({ ...levelSettings, ...change });
  };
  const characters = useMemo(() => {
    if (!tables) return [];
    const slugs = simulatableSlugs(tables);
    return regionCharacters.filter((character) => slugs.has(character.slug));
  }, [tables, regionCharacters]);
  const characterMap = useMemo(
    () => new Map(allCharacters.map((c) => [c.slug, c])),
    [allCharacters],
  );
  const taken = useMemo(
    () => new Set(slots.flatMap((slot) => (slot.slug ? [slot.slug] : []))),
    [slots],
  );
  const rows = useMemo(
    () => (result && tables ? summarize(result, tables, characterMap) : []),
    [result, tables, characterMap],
  );

  const setSlot = (index: number, slot: Slot) =>
    setSlots((current) => current.map((s, i) => (i === index ? slot : s)));

  const run = () => {
    if (!tables) return;
    try {
      const team = slots.flatMap((slot) => {
        const star = slotStar(slot);
        if (!slot.slug || star == null) return [];
        return [{ slug: slot.slug, star, stats: slotStats(slot.slug, star) }];
      });
      setResult(
        simulate(
          tables,
          teamUnits(tables, team, skillLevel),
          dummyUnit(dummy),
          {
            durationMs: durationSeconds * 1000,
            critChance: critChance / 100,
            critDamage: critDamage / 100,
          },
        ),
      );
      setRunError(null);
    } catch (error) {
      console.error('Simulation failed:', error);
      setResult(null);
      setRunError(error instanceof Error ? error.message : String(error));
    }
  };

  const loading = battle.loading || charactersLoading;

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
          The simulator runs the game&apos;s own skill data: a team of up to
          five fights a training dummy that never fights back. Stats come from
          each character&apos;s Class Level, aptitude and star, without gear or
          other bonuses; or give everyone the same stats to compare skill kits
          rather than builds. Some mechanics aren&apos;t simulated yet, and
          those are listed after each run. Crit, team energy and several other
          rules are still being checked against real fights, so treat the
          numbers as estimates.
        </Alert>

        {battle.error && (
          <DataFetchError
            title="Could not load the battle data"
            message={battle.error.message}
            onRetry={battle.retry}
          />
        )}

        <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
          <Stack gap="md">
            <Title order={2} size="h3">
              <Group gap="xs">
                <IoPeople />
                Team
              </Group>
            </Title>
            {loading ? (
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 5 }} spacing="md">
                {slots.map((_, index) => (
                  <Skeleton key={index} height={120} radius="sm" />
                ))}
              </SimpleGrid>
            ) : (
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 5 }} spacing="md">
                {slots.map((slot, index) => {
                  const star = slotStar(slot);
                  const choices =
                    slot.slug && tables && statTables
                      ? starChoices(
                          statTables.stars,
                          maxStar(tables, slot.slug),
                        )
                      : [];
                  let preview: string | null = null;
                  if (slot.slug && star != null && statsMode === 'preset') {
                    try {
                      const own = slotStats(slot.slug, star);
                      preview = `Attack ${formatStat(own.attack)} · HP ${formatStat(own.hp)}`;
                    } catch (error) {
                      preview =
                        error instanceof Error ? error.message : String(error);
                    }
                  }
                  return (
                    <Stack key={index} gap="xs">
                      <SimulatorCharacterSelect
                        label={`Slot ${index + 1}`}
                        characters={characters}
                        taken={taken}
                        value={slot.slug}
                        onChange={(slug) =>
                          setSlot(index, { slug, star: null })
                        }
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
                      {preview && (
                        <Text size="xs" c="dimmed">
                          {preview}
                        </Text>
                      )}
                    </Stack>
                  );
                })}
              </SimpleGrid>
            )}
          </Stack>
        </StaticSurface>

        <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
          <Stack gap="md">
            <Title order={2} size="h3">
              <Group gap="xs">
                <IoSettingsOutline />
                Settings
              </Group>
            </Title>
            <SegmentedControl
              value={statsMode}
              onChange={(value) => setStatsMode(value as StatsMode)}
              data={[
                { value: 'preset', label: 'From Class Level and star' },
                { value: 'shared', label: 'Same for everyone' },
              ]}
              style={{ alignSelf: 'flex-start' }}
            />
            {statsMode === 'preset' ? (
              <>
                <Text size="sm" c="dimmed">
                  Every class at this Class Level. Each character&apos;s stats
                  are their class&apos;s stats times their aptitude and star
                  multiplier, without gear, relics or other bonuses. How the
                  game combines these isn&apos;t confirmed yet, so treat them as
                  approximate.
                </Text>
                <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="md">
                  <Select
                    label="Class Level grade"
                    allowDeselect={false}
                    disabled={!levelSettings}
                    data={grades.map(({ grade }) => ({
                      value: String(grade),
                      label: GRADE_NAMES[grade - 1] ?? String(grade),
                    }))}
                    value={levelSettings ? String(levelSettings.grade) : null}
                    onChange={(value) => {
                      const grade = grades.find(
                        (g) => String(g.grade) === value,
                      );
                      if (!grade || !levelSettings) return;
                      setLevel({
                        grade: grade.grade,
                        level: Math.min(levelSettings.level, grade.maxLevel),
                      });
                    }}
                  />
                  <NumberInput
                    label="Class Level"
                    disabled={!levelSettings}
                    min={1}
                    max={
                      grades.find((g) => g.grade === levelSettings?.grade)
                        ?.maxLevel
                    }
                    value={levelSettings?.level ?? ''}
                    onChange={(value) => {
                      const top =
                        grades.find((g) => g.grade === levelSettings?.grade)
                          ?.maxLevel ?? 1;
                      setLevel({ level: clamp(numberValue(value, 1), 1, top) });
                    }}
                  />
                  <NumberInput
                    label="Peak level"
                    description="After the last Class Level"
                    disabled={!peakEnabled}
                    min={peakLevels[0]?.level}
                    max={peakLevels[peakLevels.length - 1]?.level}
                    value={peakEnabled ? (levelSettings?.peakLevel ?? '') : ''}
                    onChange={(value) =>
                      setLevel({
                        peakLevel: clamp(
                          numberValue(value, 0),
                          peakLevels[0]?.level ?? 0,
                          peakLevels[peakLevels.length - 1]?.level ?? 0,
                        ),
                      })
                    }
                  />
                </SimpleGrid>
              </>
            ) : (
              <>
                <Text size="sm" c="dimmed">
                  Stats for every character, as shown on their stat screen.
                </Text>
                <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="md">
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
            <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="md">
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
                      Math.max(1, numberValue(value, DEFAULT_DURATION_SECONDS)),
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
                  setCritDamage(Math.max(100, numberValue(value, 150)))
                }
              />
            </SimpleGrid>
            <Text size="sm" c="dimmed">
              Training dummy. It stays at full HP, so damage based on its HP
              stays the same all fight.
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
            <Group>
              <Button
                leftSection={<IoPlay />}
                onClick={run}
                disabled={!tables || taken.size === 0}
              >
                Run simulation
              </Button>
              {taken.size === 0 && !loading && (
                <Text size="sm" c="dimmed">
                  Pick at least one character.
                </Text>
              )}
            </Group>
          </Stack>
        </StaticSurface>

        {runError && (
          <Alert variant="light" color="red" title="The simulation failed">
            {runError}
          </Alert>
        )}
        {result && (
          <SimulatorResults
            result={result}
            rows={rows}
            accent={accent.primary}
          />
        )}
      </Stack>
    </Container>
  );
}
