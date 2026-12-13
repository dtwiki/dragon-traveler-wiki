import { useGradientAccent } from '@/hooks';
import { Box, Button, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import type { ScriptChoice, ScriptLine } from '../types';
import { PLAYER_NAME, withPlayerName } from '../utils';

function ChoiceBlock({ choices }: { choices: ScriptChoice[] }) {
  const { accent } = useGradientAccent();
  const [selected, setSelected] = useState(0);

  return (
    <Stack gap="xs" my="xs">
      <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
        Choose a reply
      </Text>
      {choices.map((choice, index) => {
        const isSelected = index === selected;
        const branch = choice.lines ?? [];
        return (
          <Stack key={index} gap="xs">
            <Button
              variant={isSelected ? 'light' : 'default'}
              color={accent.primary}
              justify="flex-start"
              h="auto"
              py={6}
              onClick={() => setSelected(index)}
              aria-pressed={isSelected}
              styles={{
                label: {
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  height: 'auto',
                  lineHeight: 1.4,
                },
              }}
            >
              {withPlayerName(choice.text)}
            </Button>
            {isSelected && branch.length > 0 && (
              <Box
                ml="md"
                pl="md"
                style={{
                  borderLeft: `2px solid var(--mantine-color-${accent.primary}-filled)`,
                }}
              >
                <ScriptView lines={branch} />
              </Box>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}

function LineView({ line }: { line: ScriptLine }) {
  const { accent } = useGradientAccent();
  if (line.choices) return <ChoiceBlock choices={line.choices} />;
  const text = withPlayerName(line.text ?? '');
  if (!line.speaker && !line.player) {
    return (
      <Text size="sm" c="dimmed" fs="italic" style={{ whiteSpace: 'pre-line' }}>
        {text}
      </Text>
    );
  }
  return (
    <div>
      <Text
        size="xs"
        fw={700}
        c={line.player ? 'dimmed' : accent.primary}
        tt="uppercase"
      >
        {line.player ? PLAYER_NAME : line.speaker}
      </Text>
      <Text size="sm" style={{ whiteSpace: 'pre-line' }}>
        {text}
      </Text>
    </div>
  );
}

/** A script's lines in order; each choice shows one reply's branch at a time. */
export default function ScriptView({ lines }: { lines: ScriptLine[] }) {
  return (
    <Stack gap="sm">
      {lines.map((line, index) => (
        <LineView key={index} line={line} />
      ))}
    </Stack>
  );
}
