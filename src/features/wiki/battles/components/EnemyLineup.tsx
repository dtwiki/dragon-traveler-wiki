import { getMonsterIcon, type MonsterIconFolder } from '@/assets';
import { NO_WRAP } from '@/constants/styles';
import { IMAGE_SIZE } from '@/constants/ui';
import CharacterPortrait from '@/features/characters/components/CharacterPortrait';
import type { Character } from '@/features/characters/types';
import { getCharacterRoutePath } from '@/features/characters/utils/character-route';
import type { BattleEnemy } from '@/features/wiki/battles/types';
import { formatEnemyLevel, monsterIcon } from '@/features/wiki/battles/utils';
import { Avatar, Group, Stack, Text, Tooltip } from '@mantine/core';

function EnemyPortrait({
  enemy,
  character,
  monsterIconFolder,
}: {
  enemy: BattleEnemy;
  character?: Character;
  monsterIconFolder?: MonsterIconFolder;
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
          src={
            icon && monsterIconFolder
              ? getMonsterIcon(monsterIconFolder, icon)
              : null
          }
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
export default function EnemyLineup({
  enemies,
  characterByIdentity,
  monsterIconFolder,
}: {
  enemies: BattleEnemy[];
  characterByIdentity: Map<string, Character>;
  /** Asset folder of the battle file the enemies come from, if it has monsters. */
  monsterIconFolder?: MonsterIconFolder;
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
          <Text size="xs" c="dimmed" style={NO_WRAP}>
            Lv. {formatEnemyLevel(enemy)}
          </Text>
        </Stack>
      ))}
    </Group>
  );
}
