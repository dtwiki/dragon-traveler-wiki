import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_GRID_COLS, PAGE_SIZES } from '../../src/constants/ui.ts';

test('every layout offers its default page size, in ascending order', () => {
  for (const [layout, { DEFAULT, OPTIONS }] of Object.entries(PAGE_SIZES)) {
    assert.ok(OPTIONS.includes(DEFAULT), `${layout} default ${DEFAULT}`);
    assert.deepEqual(
      [...OPTIONS].sort((a, b) => a - b),
      [...OPTIONS],
    );
  }
});

test('grid pages end on a full row at every character grid width', () => {
  for (const cols of Object.values(CHARACTER_GRID_COLS)) {
    for (const size of PAGE_SIZES.GRID.OPTIONS) {
      assert.equal(size % cols, 0, `${size} items in ${cols} columns`);
    }
  }
});
