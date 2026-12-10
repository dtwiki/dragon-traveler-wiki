import { IMAGE_SIZE } from '@/constants/ui';
import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import type { Character } from '@/features/characters/types';
import { getCharacterRoutePath } from '@/features/characters/utils/character-route';
import type { StoryEnemy } from '@/features/wiki/main-story/types';
import { formatStoryEnemyLevel } from '@/features/wiki/main-story/utils';
import { Avatar, Group, Stack, Text, Tooltip } from '@mantine/core';

function EnemyPortrait({
  enemy,
  character,
}: {
  enemy: StoryEnemy;
  character?: Character;
}) {
  const slug = enemy.character_slug;
  const name = character?.name ?? enemy.name ?? slug ?? '?';
  const tooltip = `${name} · Power ${enemy.power.toLocaleString()}`;
  if (!slug) {
    return (
      <Tooltip label={tooltip} withArrow>
        <Avatar
          name={name}
          color="initials"
          size={IMAGE_SIZE.PORTRAIT_SM}
          radius="md"
          aria-label={name}
        />
      </Tooltip>
    );
  }
  return (
    <CharacterPortrait
      name={name}
      size={IMAGE_SIZE.PORTRAIT_SM}
      quality={character?.quality}
      assetKey={slug}
      routePath={
        character ? getCharacterRoutePath(character) : `/characters/${slug}`
      }
      link
      tooltip={tooltip}
      loading="lazy"
    />
  );
}

/** One team's enemies, each with its level under its portrait. */
export default function StoryTeamLineup({
  enemies,
  characterByIdentity,
}: {
  enemies: StoryEnemy[];
  characterByIdentity: Map<string, Character>;
}) {
  return (
    <Group gap="xs" wrap="wrap">
      {enemies.map((enemy) => (
        <Stack key={enemy.position} gap={0} align="center">
          <EnemyPortrait
            enemy={enemy}
            character={
              enemy.character_slug
                ? characterByIdentity.get(enemy.character_slug)
                : undefined
            }
          />
          <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
            Lv. {formatStoryEnemyLevel(enemy)}
          </Text>
        </Stack>
      ))}
    </Group>
  );
}
