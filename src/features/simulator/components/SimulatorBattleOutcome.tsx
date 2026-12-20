import type {
  FighterResult,
  SimulationResult,
} from '@/features/simulator/engine';
import { Group, Progress, SimpleGrid, Stack, Text, Title } from '@mantine/core';

interface SimulatorBattleOutcomeProps {
  battle: NonNullable<SimulationResult['battle']>;
  /** Display names by unit id. */
  names: ReadonlyMap<string, string>;
  accent: string;
}

const formatNumber = (value: number) => Math.round(value).toLocaleString();

function Side({
  title,
  fighters,
  names,
  accent,
}: {
  title: string;
  fighters: FighterResult[];
  names: ReadonlyMap<string, string>;
  accent: string;
}) {
  const standing = fighters.filter((fighter) => fighter.alive).length;
  return (
    <Stack gap="xs">
      <Group justify="space-between" align="baseline">
        <Text fw={600}>{title}</Text>
        <Text size="sm" c="dimmed">
          {standing}/{fighters.length} standing
        </Text>
      </Group>
      {fighters.map((fighter) => {
        const name = names.get(fighter.id) ?? fighter.id;
        const share = fighter.maxHp > 0 ? fighter.hp / fighter.maxHp : 0;
        return (
          <Stack key={fighter.id} gap={2}>
            <Group justify="space-between" wrap="nowrap" gap="xs">
              <Text
                size="sm"
                lineClamp={1}
                c={fighter.alive ? undefined : 'dimmed'}
              >
                {name}
              </Text>
              <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                {fighter.alive
                  ? `${formatNumber(fighter.hp)} / ${formatNumber(fighter.maxHp)} HP`
                  : 'Fallen'}
              </Text>
            </Group>
            <Progress
              value={share * 100}
              color={accent}
              size="sm"
              aria-label={`${name}: ${fighter.alive ? `${Math.round(share * 100)}% HP` : 'fallen'}`}
            />
          </Stack>
        );
      })}
    </Stack>
  );
}

/** Who still stands as the fight ends, on each side. */
export default function SimulatorBattleOutcome({
  battle,
  names,
  accent,
}: SimulatorBattleOutcomeProps) {
  const side = (which: FighterResult['side']) =>
    battle.fighters.filter((fighter) => fighter.side === which);
  return (
    <Stack gap="sm">
      <Title order={2} size="h3">
        Fighters
      </Title>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
        <Side
          title="Your team"
          fighters={side('team')}
          names={names}
          accent={accent}
        />
        <Side
          title="Enemies"
          fighters={side('enemy')}
          names={names}
          accent={accent}
        />
      </SimpleGrid>
    </Stack>
  );
}
