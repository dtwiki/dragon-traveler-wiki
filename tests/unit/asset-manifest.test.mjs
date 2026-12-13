import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assetAvailability,
  assetManifestPath,
} from '../../src/utils/asset-manifest.ts';

const BASE = 'https://assets.example.org/';
const entry = { sha256: 'a'.repeat(64), size: 1, type: 'image/png' };
const loaded = {
  assets: { 'boss/portrait/titanborn.png': entry },
  loading: false,
  error: null,
};

test('assetManifestPath strips the asset base, query and hash', () => {
  assert.equal(
    assetManifestPath(`${BASE}boss/portrait/titanborn.png?v=abc#x`, BASE),
    'boss/portrait/titanborn.png',
  );
  assert.equal(
    assetManifestPath('/assets/lore/dates/a%20b.png', '/assets/'),
    'lore/dates/a b.png',
  );
});

test('assetManifestPath ignores URLs outside the asset base', () => {
  assert.equal(assetManifestPath('/logo.png', BASE), undefined);
  assert.equal(assetManifestPath('data:image/png;base64,AA', BASE), undefined);
  assert.equal(assetManifestPath(`${BASE}x.png`, ''), undefined);
});

test('assetAvailability checks published assets against the manifest', () => {
  assert.equal(
    assetAvailability('boss/portrait/titanborn.png', loaded),
    'available',
  );
  assert.equal(
    assetAvailability('boss/portrait/coming_soon_105.png', loaded),
    'missing',
  );
  assert.equal(assetAvailability('constructor', loaded), 'missing');
});

test('assetAvailability waits for the manifest before any request', () => {
  assert.equal(
    assetAvailability('boss/portrait/titanborn.png', {
      assets: {},
      loading: true,
      error: null,
    }),
    'pending',
  );
});

test('assetAvailability lets non-assets and an unreadable manifest load', () => {
  assert.equal(assetAvailability(undefined, loaded), 'available');
  assert.equal(
    assetAvailability('boss/portrait/coming_soon_105.png', {
      assets: {},
      loading: false,
      error: new Error('HTTP 404'),
    }),
    'available',
  );
});
