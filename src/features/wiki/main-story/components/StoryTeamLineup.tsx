import { getMonsterIcon, type MonsterIconFolder } from '@/assets';
import { IMAGE_SIZE } from '@/constants/ui';
import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import type { Character } from '@/features/characters/types';
import { getCharacterRoutePath } from '@/features/characters/utils/character-route';
import type { StoryEnemy } from '@/features/wiki/main-story/types';
import {
  formatStoryEnemyLevel,
  monsterIcon,
} from '@/features/wiki/main-story/utils';
import { Avatar, Group, Stack, Text, Tooltip } from '@mantine/core';

function EnemyPortrait({
  enemy,
  character,
  monsterIconFolder,
}: {
  enemy: StoryEnemy;
  character?: Character;
  monsterIconFolder: MonsterIconFolder;
}) {
  const slug = enemy.character_slug;
  const name = character?.name ?? enemy.name ?? slug ?? '?';
  const tooltip = `${name} · Power ${enemy.power.toLocaleString()}`;
  if (!slug) {
    const icon = monsterIcon(enemy);
    // Avatar falls back to the initials when the image is missing or fails.
    return (
      <Tooltip label={tooltip} withArrow>
        <Avatar
          src={icon ? getMonsterIcon(monsterIconFolder, icon) : null}
          alt={name}
          name={name}
          color="initials"
          size={IMAGE_SIZE.PORTRAIT_SM}
          radius="50%"
          imageProps={{ loading: 'lazy' }}
          style={{ border: '2px solid var(--mantine-color-gray-5)' }}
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
  monsterIconFolder,
}: {
  enemies: StoryEnemy[];
  characterByIdentity: Map<string, Character>;
  /** Asset folder of the battle file the enemies come from. */
  monsterIconFolder: MonsterIconFolder;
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
            monsterIconFolder={monsterIconFolder}
          />
          <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
            Lv. {formatStoryEnemyLevel(enemy)}
          </Text>
        </Stack>
      ))}
    </Group>
  );
}
