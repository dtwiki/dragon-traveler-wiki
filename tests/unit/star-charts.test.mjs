import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countLockedSlots,
  formatStarChartStat,
  resolveStarChartSlot,
  ringSlotPosition,
} from '../../src/features/wiki/wyrmspells/utils.ts';

test('formatStarChartStat marks percentage stats', () => {
  assert.equal(
    formatStarChartStat({ stat: 'ATK', value: 4.5, percent: true }),
    'ATK +4.5%',
  );
  assert.equal(
    formatStarChartStat({ stat: 'HP', value: 120, percent: false }),
    'HP +120',
  );
});

test('ringSlotPosition starts at the top and runs clockwise', () => {
  assert.deepEqual(ringSlotPosition(1, 12), { left: 50, top: 10 });
  assert.deepEqual(ringSlotPosition(4, 12), { left: 90, top: 50 });
  assert.deepEqual(ringSlotPosition(7, 12), { left: 50, top: 90 });
  assert.deepEqual(ringSlotPosition(10, 12), { left: 10, top: 50 });
});

test('resolveStarChartSlot tells locked slots from unresolved wyrmspells', () => {
  const spell = { slug: 'fireball', name: 'Fireball' };
  const spells = new Map([[spell.slug, spell]]);
  assert.deepEqual(resolveStarChartSlot(null, spells), { kind: 'locked' });
  assert.deepEqual(resolveStarChartSlot(undefined, spells), { kind: 'locked' });
  assert.deepEqual(resolveStarChartSlot('fireball', spells), {
    kind: 'spell',
    spell,
  });
  assert.deepEqual(resolveStarChartSlot('renamed_spell', spells), {
    kind: 'unresolved',
    slug: 'renamed_spell',
  });
});

test('countLockedSlots counts only slots without a wyrmspell', () => {
  const chart = {
    fringe_wyrmspells: [
      { position: 1, wyrmspell_slug: 'fireball' },
      { position: 2, wyrmspell_slug: 'renamed_spell' },
      { position: 3, wyrmspell_slug: null },
      { position: 4 },
    ],
  };
  assert.equal(countLockedSlots(chart), 2);
});
