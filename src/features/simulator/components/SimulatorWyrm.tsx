import { getWyrmIcon } from '@/assets';
import type { Wyrm } from '@/features/wiki/wyrms/types';
import type { Wyrmspell } from '@/features/wiki/wyrmspells/types';
import { maxWyrmStar } from '@/features/simulator/loadout';
import {
  resolveSpell,
  spellQualities,
  type SpellChoice,
  STAT_FIELDS,
  WYRMSPELL_QUALITIES,
  wyrmspellsForSlot,
  wyrmspellStars,
  type SharedStats,
  type WyrmChoice,
} from '@/features/simulator/simulator-model';
import type { BattleTables } from '@/features/simulator/tables';
import { parseNumberInput } from '@/utils';
import {
  Avatar,
  NumberInput,
  Select,
  Group,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Title,
} from '@mantine/core';
import { useMemo } from 'react';

interface SimulatorWyrmProps {
  tables: BattleTables;
  wyrms: Wyrm[];
  spells: Wyrmspell[];
  value: WyrmChoice;
  /** The stats it runs with unless it has its own. */
  estimatedStats: SharedStats | null;
  onChange: (value: WyrmChoice) => void;
}

const formatStat = (value: number) => Math.round(value).toLocaleString();

function numberValue(value: string | number, fallback: number): number {
  const parsed = parseNumberInput(value);
  return parsed == null || parsed < 0 ? fallback : parsed;
}

export default function SimulatorWyrm({
  tables,
  wyrms,
  spells,
  value,
  estimatedStats,
  onChange,
}: SimulatorWyrmProps) {
  const spellNames = useMemo(
    () => new Map(spells.map((spell) => [spell.slug, spell.name])),
    [spells],
  );
  const selected = wyrms.find((wyrm) => wyrm.slug === value.slug);
  const topStar = value.slug ? maxWyrmStar(tables, value.slug) : 1;
  const star =
    value.star != null && value.star <= topStar ? value.star : topStar;
  const setSpell = (index: number, spell: SpellChoice) =>
    onChange({
      ...value,
      spells: value.spells.map((s, i) => (i === index ? spell : s)),
    });

  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <Select
          label="Wyrm"
          placeholder="No wyrm"
          data={wyrms
            .map((wyrm) => ({
              value: wyrm.slug,
              label: `${wyrm.name} (${wyrm.phase})`,
            }))
            .sort((a, b) => a.label.localeCompare(b.label))}
          value={value.slug}
          onChange={(slug) => onChange({ ...value, slug, star: null })}
          searchable
          clearable
          nothingFoundMessage="No matching wyrms"
          leftSection={
            selected ? (
              <Avatar
                src={getWyrmIcon(selected.slug)}
                alt={selected.name}
                size={22}
              />
            ) : undefined
          }
        />
        <Select
          label="Star"
          description="Counted across its phases, as its skill level"
          disabled={!value.slug}
          allowDeselect={false}
          data={Array.from({ length: topStar }, (_, i) => String(i + 1))}
          value={value.slug ? String(star) : null}
          onChange={(next) =>
            onChange({ ...value, star: next == null ? null : Number(next) })
          }
        />
      </SimpleGrid>
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Text size="sm" fw={500}>
            Wyrm stats
          </Text>
          <Switch
            label="Enter its own stats"
            disabled={!value.slug}
            checked={value.ownStats}
            onChange={(event) =>
              onChange({ ...value, ownStats: event.currentTarget.checked })
            }
          />
        </Group>
        {value.ownStats ? (
          <>
            <Text size="xs" c="dimmed">
              As the wyrm's stat screen shows them.
            </Text>
            <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="md">
              {STAT_FIELDS.map(([key, label]) => (
                <NumberInput
                  key={key}
                  label={label}
                  disabled={!value.slug}
                  min={0}
                  thousandSeparator=","
                  value={value.stats[key]}
                  onChange={(next) =>
                    onChange({
                      ...value,
                      stats: { ...value.stats, [key]: numberValue(next, 0) },
                    })
                  }
                />
              ))}
            </SimpleGrid>
          </>
        ) : (
          <Text size="xs" c="dimmed">
            {estimatedStats
              ? `A guess: the team's average, Attack ${formatStat(estimatedStats.attack)} and HP ${formatStat(estimatedStats.hp)}. `
              : "A guess: the team's average, once the team has a character. "}
            The game data has no wyrm Attack or HP, so turn this on to use the
            numbers from the wyrm's stat screen instead.
          </Text>
        )}
      </Stack>
      <Title order={3} size="h5">
        Wyrmspells
      </Title>
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
        {value.spells.map((choice, index) => {
          const slotId = index + 1;
          const resolved = resolveSpell(tables, choice);
          const qualities = choice.slug
            ? spellQualities(tables, choice.slug)
            : [];
          const stars = resolved
            ? wyrmspellStars(tables, resolved.quality)
            : [];
          const unlock = tables.wyrmspellSlots.get(slotId)?.SlotUnlockLevel;
          return (
            <Stack key={slotId} gap="xs">
              <Select
                label={`Slot ${slotId}`}
                description={
                  unlock ? `Opens at wyrm level ${unlock}` : undefined
                }
                placeholder="Empty slot"
                disabled={!value.slug}
                data={wyrmspellsForSlot(tables, slotId)
                  .flatMap((row) =>
                    row.slug
                      ? [
                          {
                            value: row.slug,
                            label: spellNames.get(row.slug) ?? row.slug,
                          },
                        ]
                      : [],
                  )
                  .sort((a, b) => a.label.localeCompare(b.label))}
                value={choice.slug}
                onChange={(slug) =>
                  setSpell(index, { slug, quality: null, star: null })
                }
                searchable
                clearable
              />
              <SimpleGrid cols={2} spacing="xs">
                <Select
                  label="Quality"
                  disabled={!choice.slug}
                  allowDeselect={false}
                  data={qualities.map((q) => ({
                    value: String(q),
                    label: WYRMSPELL_QUALITIES[q] ?? String(q),
                  }))}
                  value={resolved ? String(resolved.quality) : null}
                  onChange={(next) =>
                    setSpell(index, {
                      ...choice,
                      quality: next == null ? null : Number(next),
                      star: null,
                    })
                  }
                />
                <Select
                  label="Star"
                  disabled={!choice.slug}
                  allowDeselect={false}
                  data={stars.map(String)}
                  value={resolved ? String(resolved.star) : null}
                  onChange={(next) =>
                    setSpell(index, {
                      ...choice,
                      star: next == null ? null : Number(next),
                    })
                  }
                />
              </SimpleGrid>
            </Stack>
          );
        })}
      </SimpleGrid>
    </Stack>
  );
}
