import {
  useComputedColorScheme,
  Group,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { useElementSize } from '@mantine/hooks';
import { useState } from 'react';

/** One line on the chart: a run's damage so far, a point per second. */
export interface TimelineSeries {
  label: string;
  points: readonly number[];
}

interface SimulatorTimelineProps {
  /** The run, then the pinned run to compare it with. */
  series: readonly TimelineSeries[];
}

/**
 * Categorical slots 1 and 2 of the reference palette, stepped per mode. They
 * pass the colour checks on the page's card surfaces; the light orange sits
 * just under 3:1, so the lines carry end labels and the data has a table.
 */
const SERIES_COLORS = {
  light: ['#257de0', '#f47230'],
  dark: ['#338ced', '#e76624'],
};

const HEIGHT = 240;
const MARGIN = { top: 12, bottom: 28, left: 56 };
/** Below this width the end labels drop the run's name: the legend has it. */
const NARROW = 560;
const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 2,
});
const full = (value: number) => Math.round(value).toLocaleString();

/**
 * About `count` round tick values from 0 to at least `max`, at least
 * `minStep` apart.
 */
function ticks(max: number, count: number, minStep = 0): number[] {
  if (max <= 0) return [0];
  const raw = Math.max(max / count, minStep);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? raw;
  const values: number[] = [];
  for (let v = 0; v <= max + step * 0.001; v += step) values.push(v);
  if (values[values.length - 1] < max) values.push(values.length * step);
  return values;
}

export default function SimulatorTimeline({ series }: SimulatorTimelineProps) {
  const { ref, width } = useElementSize();
  const scheme = useComputedColorScheme('dark');
  const colors = SERIES_COLORS[scheme];
  const [hover, setHover] = useState<number | null>(null);

  const seconds = Math.max(...series.map((s) => s.points.length - 1), 1);
  const yTicks = ticks(Math.max(...series.flatMap((s) => s.points), 1), 4);
  const yMax = yTicks[yTicks.length - 1] || 1;
  // Points are whole seconds apart, so a short battle's axis ticks each second.
  const xTicks = ticks(seconds, Math.max(2, Math.floor(width / 110)), 1);
  const narrow = width < NARROW;
  const plotWidth = Math.max(0, width - MARGIN.left - (narrow ? 56 : 120));
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (second: number) => MARGIN.left + (second / seconds) * plotWidth;
  const y = (value: number) =>
    MARGIN.top + plotHeight - (value / yMax) * plotHeight;
  const path = (points: readonly number[]) =>
    points
      .map((value, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(value)}`)
      .join('');
  // End labels sit at each line's last value, pushed apart when they'd touch.
  const ends = series
    .map((s, i) => ({ i, y: y(s.points[s.points.length - 1] ?? 0) }))
    .sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) {
    if (ends[k].y - ends[k - 1].y < 16) ends[k].y = ends[k - 1].y + 16;
  }
  const endY = new Map(ends.map((end) => [end.i, end.y]));

  const onPointer = (event: React.PointerEvent<SVGRectElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const second = Math.round(
      ((event.clientX - box.left) / Math.max(1, box.width)) * seconds,
    );
    setHover(Math.min(seconds, Math.max(0, second)));
  };
  const tableSeconds = Array.from(
    { length: Math.floor(seconds / 5) + 1 },
    (_, i) => i * 5,
  );
  if (tableSeconds[tableSeconds.length - 1] !== seconds)
    tableSeconds.push(seconds);

  return (
    <Stack gap="xs">
      {series.length > 1 && (
        <Group gap="md">
          {series.map((s, i) => (
            <Group key={s.label} gap={6}>
              <svg width={14} height={4} aria-hidden>
                <rect width={14} height={4} rx={2} fill={colors[i]} />
              </svg>
              <Text size="xs">{s.label}</Text>
            </Group>
          ))}
        </Group>
      )}
      <div ref={ref} style={{ position: 'relative', width: '100%' }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={`Damage so far over ${seconds} seconds: ${series
              .map(
                (s) => `${s.label} ${full(s.points[s.points.length - 1] ?? 0)}`,
              )
              .join(', ')}`}
          >
            {yTicks.map((value) => (
              <g key={value}>
                <line
                  x1={MARGIN.left}
                  x2={MARGIN.left + plotWidth}
                  y1={y(value)}
                  y2={y(value)}
                  stroke="var(--mantine-color-default-border)"
                  strokeWidth={1}
                />
                <text
                  x={MARGIN.left - 8}
                  y={y(value)}
                  dy="0.32em"
                  textAnchor="end"
                  fontSize={11}
                  fill="var(--mantine-color-dimmed)"
                >
                  {compact.format(value)}
                </text>
              </g>
            ))}
            {xTicks
              .filter((second) => second <= seconds)
              .map((second) => (
                <text
                  key={second}
                  x={x(second)}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                  fontSize={11}
                  fill="var(--mantine-color-dimmed)"
                >
                  {second}s
                </text>
              ))}
            {series.map((s, i) => (
              <path
                key={s.label}
                d={path(s.points)}
                fill="none"
                stroke={colors[i]}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {series.map((s, i) => (
              <text
                key={s.label}
                x={x(s.points.length - 1) + 8}
                y={endY.get(i)}
                dy="0.32em"
                fontSize={11}
                fill="var(--mantine-color-text)"
              >
                {narrow ? '' : `${s.label} `}
                {compact.format(s.points[s.points.length - 1] ?? 0)}
              </text>
            ))}
            {hover != null && (
              <g pointerEvents="none">
                <line
                  x1={x(hover)}
                  x2={x(hover)}
                  y1={MARGIN.top}
                  y2={MARGIN.top + plotHeight}
                  stroke="var(--mantine-color-dimmed)"
                  strokeWidth={1}
                />
                {series.map((s, i) =>
                  hover < s.points.length ? (
                    <circle
                      key={s.label}
                      cx={x(hover)}
                      cy={y(s.points[hover])}
                      r={4}
                      fill={colors[i]}
                      stroke="var(--mantine-color-body)"
                      strokeWidth={2}
                    />
                  ) : null,
                )}
              </g>
            )}
            <rect
              x={MARGIN.left}
              y={MARGIN.top}
              width={plotWidth}
              height={plotHeight}
              fill="transparent"
              onPointerMove={onPointer}
              onPointerDown={onPointer}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
        )}
        {hover != null && (
          <div
            role="status"
            style={{
              position: 'absolute',
              top: 4,
              left: Math.min(x(hover) + 12, Math.max(0, width - 200)),
              pointerEvents: 'none',
              background: 'var(--mantine-color-body)',
              border: '1px solid var(--mantine-color-default-border)',
              borderRadius: 'var(--mantine-radius-sm)',
              padding: '4px 8px',
            }}
          >
            <Text size="xs" fw={600}>
              {hover}s
            </Text>
            {series.map((s, i) =>
              hover < s.points.length ? (
                <Group key={s.label} gap={6} wrap="nowrap">
                  <svg width={8} height={8} aria-hidden>
                    <circle cx={4} cy={4} r={4} fill={colors[i]} />
                  </svg>
                  <Text size="xs">
                    {s.label}: {full(s.points[hover])}
                  </Text>
                </Group>
              ) : null,
            )}
          </div>
        )}
      </div>
      <details>
        <summary>
          <Text component="span" size="xs" c="dimmed">
            Show as a table
          </Text>
        </summary>
        <Table.ScrollContainer minWidth={300}>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Time</Table.Th>
                {series.map((s) => (
                  <Table.Th key={s.label} ta="right">
                    {s.label}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {tableSeconds.map((second) => (
                <Table.Tr key={second}>
                  <Table.Td>{second}s</Table.Td>
                  {series.map((s) => (
                    <Table.Td key={s.label} ta="right">
                      {second < s.points.length ? full(s.points[second]) : '–'}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </details>
    </Stack>
  );
}
