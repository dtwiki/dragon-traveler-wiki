import DataFetchError from '@/components/ui/DataFetchError';
import {
  battleLabel,
  bossGroups,
  heartTrialGroups,
  OPPONENT_KINDS,
  storyGroups,
  trialGroups,
  type BattleGroup,
  type BattleOption,
  type OpponentKind,
} from '@/features/simulator/opponents';
import {
  useBosses,
  useHeartTrialBattles,
  useMainStory,
  useTrialBattles,
} from '@/features/wiki/hooks/use-wiki-data';
import { Select, SegmentedControl, SimpleGrid, Skeleton } from '@mantine/core';
import { useEffect, useMemo, type ReactNode } from 'react';

/** A battle being picked: its kind, then its group and battle once chosen. */
export interface OpponentPick {
  kind: OpponentKind;
  group: string | null;
  battle: number | null;
}

interface SimulatorEnemyPickerProps {
  value: OpponentPick;
  onChange: (value: OpponentPick) => void;
  /** The picked battle as listed, once its lineup file is in. */
  onOption: (option: BattleOption | null) => void;
}

interface GroupPickerProps extends SimulatorEnemyPickerProps {
  groups: BattleGroup[];
  loading: boolean;
  error: Error | null;
  retry: () => void;
  groupLabel: string;
}

const GROUP_LABELS: Record<OpponentKind, string> = {
  story: 'Chapter',
  trials: 'Trial',
  heart: 'Character',
  bosses: 'Boss',
};

function GroupPicker({
  groups,
  loading,
  error,
  retry,
  groupLabel,
  value,
  onChange,
  onOption,
}: GroupPickerProps) {
  const group = groups.find((entry) => entry.slug === value.group);
  const option =
    group?.battles.find((entry) => entry.battleId === value.battle) ?? null;
  useEffect(() => onOption(option), [option, onOption]);
  if (error) {
    return (
      <DataFetchError
        title="Could not load the battles"
        message={error.message}
        onRetry={retry}
      />
    );
  }
  if (loading) return <Skeleton height={60} radius="sm" />;
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
      <Select
        label={groupLabel}
        placeholder={`Pick a ${groupLabel.toLowerCase()}`}
        searchable
        data={groups.map((entry) => ({
          value: entry.slug,
          label: entry.label,
        }))}
        value={group?.slug ?? null}
        onChange={(slug) => {
          const next = groups.find((entry) => entry.slug === slug);
          onChange({
            ...value,
            group: next?.slug ?? null,
            battle: next?.battles[0]?.battleId ?? null,
          });
        }}
      />
      <Select
        label="Battle"
        placeholder={group ? 'Pick a battle' : undefined}
        searchable
        disabled={!group}
        allowDeselect={false}
        limit={200}
        data={(group?.battles ?? []).map((option) => ({
          value: String(option.battleId),
          label: battleLabel(option),
        }))}
        value={option ? String(option.battleId) : null}
        onChange={(battle) =>
          onChange({
            ...value,
            battle: battle == null ? null : Number(battle),
          })
        }
      />
    </SimpleGrid>
  );
}

type PickerProps = SimulatorEnemyPickerProps & { groupLabel: string };

function StoryPicker(props: PickerProps) {
  const { data, loading, error, retry } = useMainStory();
  const groups = useMemo(() => storyGroups(data), [data]);
  return <GroupPicker {...props} {...{ groups, loading, error, retry }} />;
}

function TrialPicker(props: PickerProps) {
  const { data, loading, error, retry } = useTrialBattles();
  const groups = useMemo(() => trialGroups(data), [data]);
  return <GroupPicker {...props} {...{ groups, loading, error, retry }} />;
}

function HeartTrialPicker(props: PickerProps) {
  const { data, loading, error, retry } = useHeartTrialBattles();
  const groups = useMemo(() => heartTrialGroups(data), [data]);
  return <GroupPicker {...props} {...{ groups, loading, error, retry }} />;
}

function BossPicker(props: PickerProps) {
  const { data, loading, error, retry } = useBosses();
  const groups = useMemo(() => bossGroups(data), [data]);
  return <GroupPicker {...props} {...{ groups, loading, error, retry }} />;
}

const PICKERS: Record<OpponentKind, (props: PickerProps) => ReactNode> = {
  story: StoryPicker,
  trials: TrialPicker,
  heart: HeartTrialPicker,
  bosses: BossPicker,
};

/**
 * A game battle to fight: its kind, then a chapter, Trial, character or boss,
 * then one of its battles. Each kind's lineup file loads when it is shown.
 */
export default function SimulatorEnemyPicker({
  value,
  onChange,
  onOption,
}: SimulatorEnemyPickerProps) {
  const Picker = PICKERS[value.kind];
  return (
    <>
      <SegmentedControl
        size="xs"
        value={value.kind}
        onChange={(kind) =>
          onChange({ kind: kind as OpponentKind, group: null, battle: null })
        }
        data={OPPONENT_KINDS}
        style={{ alignSelf: 'flex-start' }}
      />
      <Picker
        value={value}
        onChange={onChange}
        onOption={onOption}
        groupLabel={GROUP_LABELS[value.kind]}
      />
    </>
  );
}
