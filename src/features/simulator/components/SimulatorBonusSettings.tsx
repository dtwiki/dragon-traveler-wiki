import type { GearSettings } from '@/features/simulator/gear-relic-bonuses';
import type {
  OracleScroll,
  OracleScrollStarLevel,
} from '@/features/wiki/relics/types';
import { parseNumberInput } from '@/utils';
import {
  MultiSelect,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';

export interface RelicChoice {
  scrolls: string[];
  categoryLevel: number;
  /** Index into the star levels. */
  star: number;
}

interface SimulatorBonusSettingsProps {
  qualities: string[];
  maxResonanceLevel: number;
  gear: GearSettings;
  onGearChange: (change: Partial<GearSettings>) => void;
  scrolls: OracleScroll[];
  maxCategoryLevel: number;
  starLevels: OracleScrollStarLevel[];
  relic: RelicChoice;
  onRelicChange: (change: Partial<RelicChoice>) => void;
}

const NO_GEAR = 'none';

function bounded(value: string | number, min: number, max: number): number {
  const parsed = parseNumberInput(value) ?? min;
  return Math.min(max, Math.max(min, parsed));
}

function starLabel(level: OracleScrollStarLevel): string {
  return `${level.stars}${level.red ? ' red' : ''} ★ (×${level.stat_multiplier})`;
}

export default function SimulatorBonusSettings({
  qualities,
  maxResonanceLevel,
  gear,
  onGearChange,
  scrolls,
  maxCategoryLevel,
  starLevels,
  relic,
  onRelicChange,
}: SimulatorBonusSettingsProps) {
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        Gear for every character: six pieces of one quality, plus the sets
        picked under each character. Gear lines and gems roll at random, so
        enter their totals. Only set bonuses to Attack, HP, defenses,
        penetration and attack speed count; others, such as crit, block or
        energy, aren&apos;t simulated yet.
      </Text>
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="md">
        <Select
          label="Gear quality"
          allowDeselect={false}
          data={[
            ...qualities.map((quality) => ({ value: quality, label: quality })),
            { value: NO_GEAR, label: 'No gear' },
          ]}
          value={gear.quality ?? NO_GEAR}
          onChange={(value) =>
            onGearChange({ quality: value === NO_GEAR ? null : value })
          }
        />
        <NumberInput
          label="Gear Resonance level"
          min={0}
          max={maxResonanceLevel}
          value={gear.resonanceLevel}
          onChange={(value) =>
            onGearChange({
              resonanceLevel: bounded(value, 0, maxResonanceLevel),
            })
          }
        />
        <NumberInput
          label="Gear lines and gems: ATK %"
          min={0}
          value={gear.extraAttackPercent}
          onChange={(value) =>
            onGearChange({ extraAttackPercent: bounded(value, 0, Infinity) })
          }
        />
        <NumberInput
          label="Gear lines and gems: HP %"
          min={0}
          value={gear.extraHpPercent}
          onChange={(value) =>
            onGearChange({ extraHpPercent: bounded(value, 0, Infinity) })
          }
        />
      </SimpleGrid>
      <Text size="sm" c="dimmed">
        Relics: every room listed holds its nine exclusive relics, and all of
        them count for every character, plus class bonuses for that class.
      </Text>
      <MultiSelect
        label="Oracle scroll rooms"
        data={scrolls.map((scroll) => ({
          value: scroll.slug,
          label: scroll.name,
        }))}
        value={relic.scrolls}
        onChange={(value) => onRelicChange({ scrolls: value })}
        clearable
      />
      <SimpleGrid cols={{ base: 2, sm: 3, lg: 5 }} spacing="md">
        <NumberInput
          label="Relic category level"
          description="The same for every category"
          min={1}
          max={maxCategoryLevel}
          value={relic.categoryLevel}
          onChange={(value) =>
            onRelicChange({
              categoryLevel: bounded(value, 1, maxCategoryLevel),
            })
          }
        />
        <Select
          label="Exclusive relic star"
          description="The same for every relic"
          allowDeselect={false}
          data={starLevels.map((level, index) => ({
            value: String(index),
            label: starLabel(level),
          }))}
          value={String(relic.star)}
          onChange={(value) => onRelicChange({ star: Number(value ?? 0) })}
        />
      </SimpleGrid>
    </Stack>
  );
}
