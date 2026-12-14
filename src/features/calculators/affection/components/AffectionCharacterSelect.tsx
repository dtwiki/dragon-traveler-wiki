import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import type { Character } from '@/features/characters/types';
import FactionTag from '@/components/ui/FactionTag';
import { Group, Select, Stack, Text } from '@mantine/core';
import { useMemo } from 'react';

interface AffectionCharacterSelectProps {
  characters: Character[];
  value: Character | null;
  onChange: (character: Character | null) => void;
}

function CharacterOption({ character }: { character: Character }) {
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
}

export default function AffectionCharacterSelect({
  characters,
  value,
  onChange,
}: AffectionCharacterSelectProps) {
  const bySlug = useMemo(
    () => new Map(characters.map((character) => [character.slug, character])),
    [characters],
  );
  const data = useMemo(
    () =>
      characters
        // Same-named characters exist at several qualities, so the quality
        // tells them apart in the list.
        .map((c) => ({ value: c.slug, label: `${c.name} (${c.quality})` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [characters],
  );

  return (
    <Select
      label="Character (optional)"
      description={
        value ? (
          <Group gap={6} component="span">
            Favourite gifts from
            {value.factions.map((faction) => (
              <FactionTag key={faction} faction={faction} size="xs" />
            ))}
          </Group>
        ) : (
          'Marks the gifts their factions favour'
        )
      }
      placeholder="Any character"
      data={data}
      value={value?.slug ?? null}
      onChange={(slug) => onChange(slug ? (bySlug.get(slug) ?? null) : null)}
      searchable
      clearable
      nothingFoundMessage="No matching characters"
      leftSection={
        value ? (
          <CharacterPortrait
            name={value.name}
            assetKey={value.slug}
            size={22}
            quality={value.quality}
            borderWidth={1}
          />
        ) : undefined
      }
      renderOption={({ option }) => {
        const character = bySlug.get(option.value);
        return character ? (
          <CharacterOption character={character} />
        ) : (
          option.label
        );
      }}
    />
  );
}
