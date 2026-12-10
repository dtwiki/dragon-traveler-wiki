import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const sourceRoot = fileURLToPath(new URL('../../src', import.meta.url));
const dataHistoryPath = path.join(
  sourceRoot,
  'pages',
  'changelog',
  'DataHistoryTab.tsx',
);
const EXCLUDED_FILES = new Set(['changelog', 'lore-scripts']);

async function findHookFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return findHookFiles(entryPath);
      return path.basename(directory) === 'hooks' && entry.name.endsWith('.ts')
        ? [entryPath]
        : [];
    }),
  );
  return files.flat();
}

async function loadDataHistoryLists() {
  const source = await readFile(dataHistoryPath, 'utf8');
  const dataFiles = [...source.matchAll(/\{ file: '([a-z-]+)'/g)].map(
    (match) => match[1],
  );
  const slugBlock = source.match(
    /SLUG_KEYED_FILES = new Set\(\[([\s\S]*?)\]\)/,
  );
  assert.ok(slugBlock, 'SLUG_KEYED_FILES not found');
  const slugKeyed = [...slugBlock[1].matchAll(/'([a-z-]+)'/g)].map(
    (match) => match[1],
  );
  return { dataFiles, slugKeyed };
}

test('data history lists every data file loaded by a hook', async () => {
  const hookFiles = await findHookFiles(path.join(sourceRoot, 'features'));
  const loaded = new Set();
  for (const file of hookFiles) {
    const source = await readFile(file, 'utf8');
    for (const match of source.matchAll(/'([a-z-]+)\.json'/g)) {
      loaded.add(match[1]);
    }
  }
  assert.ok(loaded.size > 0, 'no data hooks found');

  const { dataFiles } = await loadDataHistoryLists();
  const listed = new Set(dataFiles);
  const missing = [...loaded].filter(
    (file) => !listed.has(file) && !EXCLUDED_FILES.has(file),
  );
  assert.deepEqual(missing, []);
});

test('slug-keyed data history files are all listed', async () => {
  const { dataFiles, slugKeyed } = await loadDataHistoryLists();
  const listed = new Set(dataFiles);
  assert.deepEqual(
    slugKeyed.filter((file) => !listed.has(file)),
    [],
  );
});
