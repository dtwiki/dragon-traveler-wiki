import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveTabParam,
  setDefaultOmittingSearchParam,
} from '../../src/utils/search-param-tabs.ts';

test('route-backed tabs reject invalid values and omit their default', () => {
  assert.equal(
    resolveTabParam('usage', 'catalog', ['catalog', 'usage']),
    'usage',
  );
  assert.equal(
    resolveTabParam('unknown', 'catalog', ['catalog', 'usage']),
    'catalog',
  );
  assert.equal(
    resolveTabParam(null, 'catalog', ['catalog', 'usage']),
    'catalog',
  );

  const current = new URLSearchParams('tab=usage&class=mage');
  assert.equal(
    setDefaultOmittingSearchParam(
      current,
      'tab',
      'catalog',
      'catalog',
    ).toString(),
    'class=mage',
  );
  assert.equal(current.toString(), 'tab=usage&class=mage');
});
