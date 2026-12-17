import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import type { Character } from '@/features/characters/types';
import { Group, Select, Stack, Text } from '@mantine/core';
import { useMemo } from 'react';

interface SimulatorCharacterSelectProps {
  label: string;
  characters: Character[];
  /** Slugs picked in other slots, which this one can't pick again. */
  taken: ReadonlySet<string>;
  value: string | null;
  onChange: (slug: string | null) => void;
}

export default function SimulatorCharacterSelect({
  label,
  characters,
  taken,
  value,
  onChange,
}: SimulatorCharacterSelectProps) {
  const bySlug = useMemo(
    () => new Map(characters.map((character) => [character.slug, character])),
    [characters],
  );
  const data = useMemo(
    () =>
      characters
        // Same-named characters exist at several qualities, so the quality
        // tells them apart in the list.
        .map((c) => ({
          value: c.slug,
          label: `${c.name} (${c.quality})`,
          disabled: taken.has(c.slug) && c.slug !== value,
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [characters, taken, value],
  );
  const selected = value ? bySlug.get(value) : undefined;

  return (
    <Select
      label={label}
      placeholder="Empty slot"
      data={data}
      value={value}
      onChange={onChange}
      searchable
      clearable
      nothingFoundMessage="No matching characters"
      leftSection={
        selected ? (
          <CharacterPortrait
            name={selected.name}
            assetKey={selected.slug}
            size={22}
            quality={selected.quality}
            borderWidth={1}
          />
        ) : undefined
      }
      renderOption={({ option }) => {
        const character = bySlug.get(option.value);
        if (!character) return option.label;
        return (
          <Group gap="sm" wrap="nowrap">
            <CharacterPortrait
              name={character.name}
              assetKey={character.slug}
              size={28}
              quality={character.quality}
              borderWidth={2}
            />
            <Stack gap={0}>
              <Text size="sm">{character.name}</Text>
              <Text size="xs" c="dimmed">
                {character.quality}
              </Text>
            </Stack>
          </Group>
        );
      }}
    />
  );
}
