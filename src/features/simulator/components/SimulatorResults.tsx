import StatCard from '@/components/ui/StatCard';
import { StaticSurface } from '@/components/ui/Surface';
import {
  Alert,
  List,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { Fragment } from 'react';
import {
  IoFlash,
  IoInformationCircleOutline,
  IoTime,
  IoWarningOutline,
} from 'react-icons/io5';
import type { SimulationResult } from '@/features/simulator/engine';
import {
  describeOutOfScope,
  describeUnsupported,
  type CharacterRow,
} from '@/features/simulator/simulator-model';

interface SimulatorResultsProps {
  result: SimulationResult;
  rows: CharacterRow[];
  accent: string;
}

const formatNumber = (value: number) => Math.round(value).toLocaleString();
const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

export default function SimulatorResults({
  result,
  rows,
  accent,
}: SimulatorResultsProps) {
  const seconds = result.durationMs / 1000;
  const unsupported = describeUnsupported(result.unsupported);
  const outOfScope = describeOutOfScope(result.outOfScope);

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <StatCard
          icon={<IoFlash />}
          title="Total damage"
          value={formatNumber(result.totalDamage)}
          color={accent}
        />
        <StatCard
          icon={<IoFlash />}
          title="Damage per second"
          value={formatNumber(seconds > 0 ? result.totalDamage / seconds : 0)}
          color={accent}
        />
        <StatCard
          icon={<IoTime />}
          title="Fight length"
          value={`${seconds.toLocaleString()} s`}
          color={accent}
        />
      </SimpleGrid>

      <StaticSurface p={{ base: 'sm', sm: 'lg' }}>
        <Stack gap="sm">
          <Title order={2} size="h3">
            Damage by character
          </Title>
          <Table.ScrollContainer minWidth={560}>
            <Table striped>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Character / skill</Table.Th>
                  <Table.Th ta="right">Casts</Table.Th>
                  <Table.Th ta="right">Damage</Table.Th>
                  <Table.Th ta="right">DPS</Table.Th>
                  <Table.Th ta="right">Share</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {rows.map((row) => (
                  <Fragment key={row.slug}>
                    <Table.Tr>
                      <Table.Td fw={600}>{row.name}</Table.Td>
                      <Table.Td />
                      <Table.Td ta="right" fw={600}>
                        {formatNumber(row.damage)}
                      </Table.Td>
                      <Table.Td ta="right">{formatNumber(row.dps)}</Table.Td>
                      <Table.Td ta="right">{formatPercent(row.share)}</Table.Td>
                    </Table.Tr>
                    {row.skills.map((skill) => (
                      <Table.Tr key={`${row.slug}-${skill.battleSkillId}`}>
                        <Table.Td pl="xl">
                          <Text size="sm" c="dimmed">
                            {skill.label}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="right">
                          <Text size="sm" c="dimmed">
                            {skill.casts || '–'}
                          </Text>
                        </Table.Td>
                        <Table.Td ta="right">
                          <Text size="sm" c="dimmed">
                            {formatNumber(skill.damage)}
                          </Text>
                        </Table.Td>
                        <Table.Td />
                        <Table.Td />
                      </Table.Tr>
                    ))}
                  </Fragment>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Stack>
      </StaticSurface>

      {unsupported.length > 0 && (
        <Alert
          variant="light"
          color="yellow"
          icon={<IoWarningOutline />}
          title="Not simulated yet"
        >
          <Text size="sm" mb="xs">
            These mechanics came up in this fight but the simulator can't run
            them yet, so damage that depends on them is missing.
          </Text>
          <List size="sm">
            {unsupported.map(({ label, count }) => (
              <List.Item key={label}>
                {label} ({count.toLocaleString()}×)
              </List.Item>
            ))}
          </List>
        </Alert>
      )}
      {outOfScope.length > 0 && (
        <Alert
          variant="light"
          color="gray"
          icon={<IoInformationCircleOutline />}
          title="Not simulated by design"
        >
          <Text size="sm" mb="xs">
            These effects came up in this fight but never happen against the
            training dummy, so they add nothing.
          </Text>
          <List size="sm">
            {outOfScope.map(({ label, count }) => (
              <List.Item key={label}>
                {label} ({count.toLocaleString()}×)
              </List.Item>
            ))}
          </List>
        </Alert>
      )}
      {result.errors.length > 0 && (
        <Alert
          variant="light"
          color="red"
          icon={<IoWarningOutline />}
          title="Problems in the game data"
        >
          <List size="sm">
            {result.errors.map((error) => (
              <List.Item key={error}>{error}</List.Item>
            ))}
          </List>
        </Alert>
      )}
    </Stack>
  );
}
