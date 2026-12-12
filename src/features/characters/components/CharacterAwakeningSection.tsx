import DataFetchError from '@/components/ui/DataFetchError';
import ResourceBadge from '@/components/ui/ResourceBadge';
import CollapsibleSectionCard from '@/components/ui/CollapsibleSectionCard';
import type { AwakeningQuest } from '@/features/wiki/awakening/types';
import { formatWait } from '@/features/wiki/awakening/utils';
import { useAwakeningQuests } from '@/features/wiki/hooks/use-wiki-data';
import { useGradientAccent } from '@/hooks';
import { Badge, Group, Stack, Table, Text, Title } from '@mantine/core';
import { useMemo, type ReactNode } from 'react';

function QuestRow({ label, quest }: { label: string; quest: AwakeningQuest }) {
  return (
    <Table.Tr>
      <Table.Td>
        <Badge variant="light" color="grape">
          {label}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Stack gap={0}>
          <Text size="sm" fw={600}>
            {quest.name}
          </Text>
          <Text size="sm" c="dimmed">
            {quest.requirement}
          </Text>
        </Stack>
      </Table.Td>
      <Table.Td>{quest.target.toLocaleString()}</Table.Td>
    </Table.Tr>
  );
}

function SectionShell({ children }: { children: ReactNode }) {
  const { accent } = useGradientAccent();
  return (
    <CollapsibleSectionCard
      id="awakening-section"
      color={accent.primary}
      header={
        <Stack gap={2}>
          <Title order={2} size="h3">
            Divine Awakening
          </Title>
          <Text size="sm" c="dimmed">
            Awakening quests, revival countdown, and rewards.
          </Text>
        </Stack>
      }
    >
      {children}
    </CollapsibleSectionCard>
  );
}

export default function CharacterAwakeningSection({
  characterSlug,
}: {
  characterSlug: string;
}) {
  const { data: awakenings, error, retry } = useAwakeningQuests();
  const awakening = useMemo(
    () => awakenings.find((entry) => entry.slug === characterSlug),
    [awakenings, characterSlug],
  );

  if (error) {
    return (
      <SectionShell>
        <DataFetchError
          title="Could not load awakening quests"
          message={error.message}
          onRetry={retry}
        />
      </SectionShell>
    );
  }
  if (!awakening) return null;
  return (
    <SectionShell>
      <Stack gap="md">
        <Table.ScrollContainer minWidth={420}>
          <Table verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th w={120}>Step</Table.Th>
                <Table.Th>Quest</Table.Th>
                <Table.Th w={100}>Target</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {awakening.prerequisite && (
                <QuestRow label="Prerequisite" quest={awakening.prerequisite} />
              )}
              {awakening.quests.map((quest, index) => (
                <QuestRow
                  key={`${quest.name}-${index}`}
                  label={`Quest ${index + 1}`}
                  quest={quest}
                />
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group gap="xl" align="flex-start">
          <Stack gap={4}>
            <Text size="sm" fw={600}>
              Revival countdown
            </Text>
            <Text size="sm">{formatWait(awakening.wait_minutes)}</Text>
          </Stack>
          {awakening.rewards.length > 0 && (
            <Stack gap={4}>
              <Text size="sm" fw={600}>
                Rewards
              </Text>
              <Group gap="xs">
                {awakening.rewards.map((reward) => (
                  <ResourceBadge
                    key={reward.resource_slug}
                    slug={reward.resource_slug}
                    quantity={reward.quantity}
                  />
                ))}
              </Group>
            </Stack>
          )}
        </Group>
      </Stack>
    </SectionShell>
  );
}
