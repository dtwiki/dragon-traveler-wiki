import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import { StaticSurface } from '@/components/ui/Surface';
import {
  ROW_CLASS_HINTS,
  ROW_COLORS,
  ROW_STRIP_LABELS,
} from '@/features/teams/team-builder-constants';
import type { Quality } from '@/types/quality';
import {
  Avatar,
  Box,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import type { ReactNode } from 'react';
import { IoAdd, IoFlameOutline } from 'react-icons/io5';

/** What a filled cell shows. */
export interface BattlefieldUnit {
  slug: string;
  name: string;
  quality?: Quality;
  /** Its star, as the page names it. */
  detail: string;
  /** Its stats or a problem with them. */
  preview?: string;
}

interface SimulatorBattlefieldProps {
  /** Nine cells, front row first, left to right. */
  cells: readonly (BattlefieldUnit | null)[];
  wyrm: BattlefieldUnit | null;
  wyrmIcon?: string;
  /** Six are placed: empty cells can't take another. */
  full: boolean;
  accent: string;
  onSelect: (cell: number | 'wyrm') => void;
}

const COLUMNS = 3;

function Cell({
  label,
  filled,
  disabled,
  accent,
  onClick,
  children,
}: {
  label: string;
  filled: boolean;
  disabled?: boolean;
  accent: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      style={{ display: 'block', width: '100%', height: '100%' }}
    >
      <StaticSurface
        p="xs"
        style={{
          height: '100%',
          minHeight: 132,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderStyle: filled ? undefined : 'dashed',
          borderTop: filled
            ? `3px solid var(--mantine-color-${accent}-5)`
            : undefined,
          opacity: disabled ? 0.35 : 1,
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        {children}
      </StaticSurface>
    </UnstyledButton>
  );
}

function UnitFace({
  unit,
  portrait,
}: {
  unit: BattlefieldUnit;
  portrait: ReactNode;
}) {
  return (
    <Stack gap={4} align="center">
      {portrait}
      <Text fw={700} size="sm" ta="center" lineClamp={1}>
        {unit.name}
      </Text>
      <Text size="xs" c="dimmed" ta="center">
        {unit.detail}
      </Text>
      {unit.preview && (
        <Text size="xs" c="dimmed" ta="center" lineClamp={2}>
          {unit.preview}
        </Text>
      )}
    </Stack>
  );
}

function EmptyFace({ label }: { label: string }) {
  return (
    <Stack gap={4} align="center">
      <IoAdd size={22} />
      <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
        {label}
      </Text>
    </Stack>
  );
}

export default function SimulatorBattlefield({
  cells,
  wyrm,
  wyrmIcon,
  full,
  accent,
  onSelect,
}: SimulatorBattlefieldProps) {
  const rows = ROW_STRIP_LABELS.map((_, row) =>
    cells.slice(row * COLUMNS, row * COLUMNS + COLUMNS),
  );
  return (
    <Group align="stretch" gap="md" wrap="wrap">
      <Stack gap="xs" style={{ flex: '1 1 420px' }}>
        {rows.map((row, rowIndex) => (
          <Group key={rowIndex} gap="xs" align="stretch" wrap="nowrap">
            <Tooltip
              label={ROW_CLASS_HINTS[rowIndex]}
              withArrow
              position="right"
            >
              <Box
                style={{
                  width: 24,
                  flexShrink: 0,
                  borderRadius: 'var(--mantine-radius-sm)',
                  background: `var(--mantine-color-${ROW_COLORS[rowIndex]}-5)`,
                  color: 'var(--mantine-color-white)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  writingMode: 'vertical-rl',
                  transform: 'rotate(180deg)',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  userSelect: 'none',
                }}
              >
                {ROW_STRIP_LABELS[rowIndex]}
              </Box>
            </Tooltip>
            <SimpleGrid cols={COLUMNS} spacing="xs" style={{ flex: 1 }}>
              {row.map((unit, column) => {
                const index = rowIndex * COLUMNS + column;
                const where = `${ROW_STRIP_LABELS[rowIndex]} row, position ${column + 1}`;
                return (
                  <Cell
                    key={index}
                    label={
                      unit
                        ? `Edit ${unit.name} (${where})`
                        : `Add a character (${where})`
                    }
                    filled={unit != null}
                    disabled={!unit && full}
                    accent={accent}
                    onClick={() => onSelect(index)}
                  >
                    {unit ? (
                      <UnitFace
                        unit={unit}
                        portrait={
                          <CharacterPortrait
                            name={unit.name}
                            assetKey={unit.slug}
                            size={56}
                            quality={unit.quality}
                            borderWidth={2}
                          />
                        }
                      />
                    ) : (
                      <EmptyFace label={full ? 'Team full' : 'Add'} />
                    )}
                  </Cell>
                );
              })}
            </SimpleGrid>
          </Group>
        ))}
      </Stack>
      <Stack gap="xs" style={{ flex: '0 1 160px', minWidth: 140 }}>
        <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
          Wyrm
        </Text>
        <Box style={{ flex: 1 }}>
          <Cell
            label={wyrm ? `Edit ${wyrm.name}` : 'Add a wyrm'}
            filled={wyrm != null}
            accent={accent}
            onClick={() => onSelect('wyrm')}
          >
            {wyrm ? (
              <UnitFace
                unit={wyrm}
                portrait={
                  <Avatar src={wyrmIcon} alt={wyrm.name} size={56}>
                    <IoFlameOutline />
                  </Avatar>
                }
              />
            ) : (
              <EmptyFace label="Add wyrm" />
            )}
          </Cell>
        </Box>
      </Stack>
    </Group>
  );
}
