import type {
  BonusSystems,
  SystemSettings,
} from '@/features/simulator/bonus-systems';
import { parseNumberInput } from '@/utils';
import {
  Accordion,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
} from '@mantine/core';

interface SimulatorSystemSettingsProps {
  systems: BonusSystems;
  settings: SystemSettings;
  onChange: (change: Partial<SystemSettings>) => void;
}

const NONE = 'none';

function bounded(value: string | number, min: number, max: number): number {
  const parsed = parseNumberInput(value) ?? min;
  return Math.min(max, Math.max(min, parsed));
}

const maxOf = (values: number[]) => Math.max(0, ...values);

function optional(value: number | null): string {
  return value === null ? NONE : String(value);
}

function fromOptional(value: string | null): number | null {
  return value === null || value === NONE ? null : Number(value);
}

export default function SimulatorSystemSettings({
  systems,
  settings,
  onChange,
}: SimulatorSystemSettingsProps) {
  const phantasmStar = systems.noblePhantasmStars.find(
    (row) => row.stars === settings.noblePhantasmStar,
  );
  const wyrmspell = systems.wyrmspells.find(
    (row) => row.quality === settings.wyrmspellQuality,
  );
  const coreLevels = systems.dragonCrown.find((track) => !track.faction_slug);
  const factionLevels = systems.dragonCrown.find((track) => track.faction_slug);
  const number = (
    key: keyof SystemSettings,
    label: string,
    max: number,
    min = 0,
    description?: string,
  ) => (
    <NumberInput
      label={label}
      description={description}
      min={min}
      max={max}
      value={settings[key] as number}
      onChange={(value) => onChange({ [key]: bounded(value, min, max) })}
    />
  );

  return (
    <Accordion variant="contained">
      <Accordion.Item value="systems">
        <Accordion.Control>More bonus systems</Accordion.Control>
        <Accordion.Panel>
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              Each starts off. Codex, howlkin, Golden Alliance, Wyrm, Stellar
              Power, Wyrmspell and affection bonuses count for every character;
              the rest depend on the character&apos;s class, factions or own
              Noble Phantasm and skins. Bonus damage, crit and similar bonuses
              aren&apos;t simulated yet, and Oaths aren&apos;t included because
              the data doesn&apos;t say who their stats raise.
            </Text>
            <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="md">
              {number('codexPerFaction', 'Codex: Luminaries per faction', 1000)}
              <Select
                label="Codex step"
                description="Of every Luminary in the Codex"
                allowDeselect={false}
                data={systems.codex.map((row) => ({
                  value: String(row.step),
                  label: `Step ${row.step}: star ${row.stars}${
                    row.divinity ? `, Divinity ${row.divinity}` : ''
                  }`,
                }))}
                value={String(settings.codexStep)}
                onChange={(value) => onChange({ codexStep: Number(value) })}
              />
              <Select
                label="Own Noble Phantasm star"
                allowDeselect={false}
                data={[
                  { value: NONE, label: 'None' },
                  ...systems.noblePhantasmStars.map((row) => ({
                    value: String(row.stars),
                    label: `${row.stars} ★ (×${row.stat_multiplier})`,
                  })),
                ]}
                value={optional(settings.noblePhantasmStar)}
                onChange={(value) =>
                  onChange({ noblePhantasmStar: fromOptional(value) })
                }
              />
              {number(
                'noblePhantasmLevel',
                'Noble Phantasm level',
                phantasmStar?.max_level ?? 1,
                1,
              )}
              {number(
                'subclassLevel',
                'Subclass level',
                maxOf(systems.subclasses.map((row) => row.max_level)),
                0,
                'Every subclass of the class',
              )}
              {number(
                'talentLevel',
                'Talent tree stat nodes',
                maxOf(
                  systems.talentTrees.flatMap((tree) =>
                    tree.nodes.map((node) => node.max_level),
                  ),
                ),
                0,
                'Level of every stat node',
              )}
              {number(
                'crownCoreLevel',
                'Dragon Crown core level',
                maxOf(coreLevels?.levels.map((row) => row.level) ?? []),
              )}
              {number(
                'crownFactionLevel',
                'Dragon Crown faction level',
                maxOf(factionLevels?.levels.map((row) => row.level) ?? []),
                0,
                "The character's factions",
              )}
              {number(
                'wyrmStars',
                'Wyrm stars in total',
                maxOf(systems.wyrmStarPower.map((row) => row.total_stars)),
                0,
                'For Wyrm Star Power',
              )}
              <Select
                label="Stellar Power rank"
                description="Its stat tracks maxed"
                allowDeselect={false}
                data={[
                  { value: NONE, label: 'None' },
                  ...systems.stellarPower.flatMap((tier) =>
                    tier.ranks.map((rank) => ({
                      value: `${tier.slug}:${rank.rank}`,
                      label: `${tier.name}, rank ${rank.rank}`,
                    })),
                  ),
                ]}
                value={settings.stellarRank ?? NONE}
                onChange={(value) =>
                  onChange({
                    stellarRank:
                      value === null || value === NONE ? null : value,
                  })
                }
              />
              <Select
                label="Golden Alliance level"
                description="Every alliance"
                allowDeselect={false}
                data={[
                  { value: NONE, label: 'None' },
                  ...[
                    ...new Set(
                      systems.goldenAlliances.flatMap((alliance) =>
                        alliance.effects.map((effect) => effect.level),
                      ),
                    ),
                  ]
                    .sort((a, b) => a - b)
                    .map((level) => ({
                      value: String(level),
                      label: `Level ${level}`,
                    })),
                ]}
                value={optional(settings.allianceLevel)}
                onChange={(value) =>
                  onChange({ allianceLevel: fromOptional(value) })
                }
              />
              <Select
                label="Howlkin star"
                description="Every howlkin, up to its top star"
                allowDeselect={false}
                data={[
                  { value: NONE, label: 'None' },
                  ...Array.from(
                    {
                      length: maxOf(
                        systems.howlkinStars.flatMap((table) =>
                          table.stars.map((row) => row.star),
                        ),
                      ),
                    },
                    (_, index) => ({
                      value: String(index + 1),
                      label: `${index + 1} ★`,
                    }),
                  ),
                ]}
                value={optional(settings.howlkinStar)}
                onChange={(value) =>
                  onChange({ howlkinStar: fromOptional(value) })
                }
              />
              {number('wyrmspellCount', 'Wyrmspells', 100, 0, 'How many')}
              <Select
                label="Wyrmspell quality"
                allowDeselect={false}
                data={[
                  { value: NONE, label: 'None' },
                  ...systems.wyrmspells.map((row) => ({
                    value: row.quality,
                    label: row.quality,
                  })),
                ]}
                value={settings.wyrmspellQuality ?? NONE}
                onChange={(value) =>
                  onChange({
                    wyrmspellQuality:
                      value === null || value === NONE ? null : value,
                  })
                }
              />
              {number(
                'wyrmspellStar',
                'Wyrmspell star',
                maxOf(wyrmspell?.stars.map((row) => row.stars) ?? [1]),
                1,
              )}
              {number(
                'affectionLevel',
                'Total affection level',
                maxOf(systems.affection.map((row) => row.level)),
              )}
            </SimpleGrid>
            <Switch
              label="Each character's skin bonuses"
              checked={settings.skins}
              onChange={(event) =>
                onChange({ skins: event.currentTarget.checked })
              }
            />
          </Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
