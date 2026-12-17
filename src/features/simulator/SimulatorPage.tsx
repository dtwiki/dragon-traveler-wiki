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

export default function SimulatorPage() {
  const { accent } = useGradientAccent();
  const battle = useBattleTables();
  const { data: allCharacters, loading: charactersLoading } = useCharacters();
  const regionCharacters = useRegionFiltered(allCharacters);

  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: TEAM_SIZE }, () => ({ slug: null, star: null })),
  );
  const [stats, setStats] = useState<SharedStats>(DEFAULT_SHARED_STATS);
  const [dummy, setDummy] = useState<DummyStats>(DEFAULT_DUMMY_STATS);
  const [skillLevel, setSkillLevel] = useState(MAX_SKILL_LEVEL);
  const [durationSeconds, setDurationSeconds] = useState(
    DEFAULT_DURATION_SECONDS,
  );
  const [critChance, setCritChance] = useState(0);
  const [critDamage, setCritDamage] = useState(150);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const { tables } = battle;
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
        if (!slot.slug) return [];
        const top = maxStar(tables, slot.slug);
        const star = Math.min(top, Math.max(1, slot.star ?? top));
        return [{ slug: slot.slug, star }];
      });
      setResult(
        simulate(
          tables,
          teamUnits(tables, team, stats, skillLevel),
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
          five fights a training dummy that never fights back. Everyone gets the
          same stats below, so results compare skill kits rather than builds.
          Some mechanics aren&apos;t simulated yet, and those are listed after
          each run. Crit, team energy and several other rules are still being
          checked against real fights, so treat the numbers as estimates.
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
                  const top =
                    slot.slug && tables ? maxStar(tables, slot.slug) : null;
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
                      <NumberInput
                        label="Star"
                        description={
                          top ? `Skills change up to star ${top}` : undefined
                        }
                        disabled={!slot.slug}
                        min={1}
                        max={top ?? 1}
                        value={slot.star ?? top ?? ''}
                        onChange={(value) =>
                          setSlot(index, {
                            ...slot,
                            star: parseNumberInput(value),
                          })
                        }
                      />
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
