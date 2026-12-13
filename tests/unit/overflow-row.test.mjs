import assert from 'node:assert/strict';
import test from 'node:test';
import { getOverflowRowLimit } from '../../src/utils/overflow-row.ts';

test('an OverflowRow shows every item that fits', () => {
  // Five 56px items with 4px gaps need 296px.
  assert.equal(getOverflowRowLimit(296, 5, 56, 4), 5);
});

test('an OverflowRow keeps the last slot for the +N chip', () => {
  // 296px fits five slots: four items and the chip for the other two.
  assert.equal(getOverflowRowLimit(296, 6, 56, 4), 4);
});

test('an OverflowRow never shows more than maxVisible', () => {
  assert.equal(getOverflowRowLimit(1000, 8, 56, 4, 6), 6);
});

test('an OverflowRow narrower than one item shows only the chip', () => {
  assert.equal(getOverflowRowLimit(20, 3, 56, 4), 0);
  assert.equal(getOverflowRowLimit(20, 1, 56, 4), 1);
});
