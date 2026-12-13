import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getScrollEdges,
  getStickyHeaderShift,
  NO_HIDDEN_EDGES,
  sameScrollEdges,
} from '../../src/utils/data-table.ts';

test('getScrollEdges reports no hidden edge when the table fits', () => {
  assert.deepEqual(getScrollEdges(0, 400, 400), NO_HIDDEN_EDGES);
});

test('getScrollEdges hides the end before scrolling and the start after', () => {
  assert.deepEqual(getScrollEdges(0, 800, 400), {
    hiddenStart: false,
    hiddenEnd: true,
  });
  assert.deepEqual(getScrollEdges(200, 800, 400), {
    hiddenStart: true,
    hiddenEnd: true,
  });
  assert.deepEqual(getScrollEdges(400, 800, 400), {
    hiddenStart: true,
    hiddenEnd: false,
  });
});

test('getScrollEdges ignores subpixel leftovers at either end', () => {
  assert.deepEqual(getScrollEdges(0.5, 400.5, 400), {
    hiddenStart: false,
    hiddenEnd: false,
  });
});

test('getScrollEdges treats negative right-to-left offsets as scrolled', () => {
  assert.deepEqual(getScrollEdges(-400, 800, 400), {
    hiddenStart: true,
    hiddenEnd: false,
  });
});

test('sameScrollEdges compares both edges', () => {
  assert.equal(sameScrollEdges(NO_HIDDEN_EDGES, { ...NO_HIDDEN_EDGES }), true);
  assert.equal(
    sameScrollEdges(NO_HIDDEN_EDGES, { hiddenStart: false, hiddenEnd: true }),
    false,
  );
});

test('getStickyHeaderShift keeps the header in place below the sticky top', () => {
  const size = { tableHeight: 1000, headerHeight: 40, stickyTop: 60 };
  assert.equal(getStickyHeaderShift({ ...size, tableTop: 300 }), 0);
  assert.equal(getStickyHeaderShift({ ...size, tableTop: 60 }), 0);
});

test('getStickyHeaderShift follows the sticky top once the table scrolls past it', () => {
  const size = { tableHeight: 1000, headerHeight: 40, stickyTop: 60 };
  assert.equal(getStickyHeaderShift({ ...size, tableTop: -140 }), 200);
});

test('getStickyHeaderShift stops at the bottom of the table', () => {
  const size = { tableHeight: 1000, headerHeight: 40, stickyTop: 60 };
  assert.equal(getStickyHeaderShift({ ...size, tableTop: -2000 }), 960);
  assert.equal(
    getStickyHeaderShift({
      tableTop: -100,
      tableHeight: 30,
      headerHeight: 40,
      stickyTop: 60,
    }),
    0,
  );
});
