import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatEnemyLevel,
  monsterIcon,
} from '../../src/features/wiki/battles/utils.ts';

test('formatEnemyLevel shows post levels and later post grades', () => {
  assert.equal(formatEnemyLevel({ position: 1, power: 1 }), '—');
  assert.equal(formatEnemyLevel({ position: 1, power: 1, level: 45 }), '45');
  assert.equal(
    formatEnemyLevel({ position: 1, power: 1, level: 100, post_level: 30 }),
    '100+30',
  );
  assert.equal(
    formatEnemyLevel({
      position: 1,
      power: 1,
      level: 100,
      post_grade: 2,
      post_level: 30,
    }),
    '100+30',
  );
  assert.equal(
    formatEnemyLevel({
      position: 1,
      power: 1,
      level: 100,
      post_grade: 4,
      post_level: 30,
    }),
    '100+30 (G4)',
  );
});

test('monsterIcon is only for monsters with a portrait', () => {
  assert.equal(
    monsterIcon({
      position: 1,
      power: 1,
      name: 'Goblin Greatshield',
      icon: 'icon_hero_91301',
    }),
    'icon_hero_91301',
  );
  assert.equal(
    monsterIcon({ position: 1, power: 1, name: 'Titanborn' }),
    undefined,
  );
  assert.equal(
    monsterIcon({
      position: 1,
      power: 1,
      character_slug: 'athena_ssr',
      icon: 'icon_hero_1701',
    }),
    undefined,
  );
});
