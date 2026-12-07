import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countScriptLines,
  matchesLoreSearch,
  scriptSources,
  withPlayerName,
} from '../../src/features/wiki/lore/utils.ts';

test('withPlayerName fills every {0} placeholder', () => {
  assert.equal(
    withPlayerName('Dear {0}, hello {0}.'),
    'Dear [Player], hello [Player].',
  );
});

test('matchesLoreSearch needs every word in some field', () => {
  assert.equal(matchesLoreSearch('', 'anything'), true);
  assert.equal(matchesLoreSearch('ring OATH', 'Oath Ring', 'Arthur'), true);
  assert.equal(matchesLoreSearch('ring merlin', 'Oath Ring', undefined), false);
});

test('countScriptLines counts choices and their branch lines', () => {
  const lines = [
    { text: 'Which one?' },
    {
      choices: [
        { text: 'Both', lines: [{ text: 'Greedy!' }] },
        { text: 'Either' },
      ],
    },
    { text: "Let's go" },
  ];
  assert.equal(countScriptLines(lines), 5);
});

test('scriptSources lists stages in chapter order, then dates, skipping ones without dialogue', () => {
  const chapters = [
    {
      name: 'Chapter of New Dawn',
      slug: 'chapter_of_new_dawn',
      stages: [
        {
          name: 'Wyrm Emergence',
          slug: 'wyrm_emergence',
          description: '',
          script: 'story_wyrm_emergence',
        },
        { name: 'Silent', slug: 'silent', description: '' },
      ],
    },
  ];
  const dates = [
    {
      name: "Helveil: King's Guard",
      slug: 'helveil_kings_guard',
      tier: 1,
      character_slug: 'helveil_ssr',
      script: 'date_helveil_kings_guard',
    },
  ];
  assert.deepEqual(
    scriptSources(chapters, dates).map((source) => [
      source.kind,
      source.script,
      source.groupSlug,
    ]),
    [
      ['story', 'story_wyrm_emergence', 'chapter_of_new_dawn'],
      ['date', 'date_helveil_kings_guard', 'helveil_ssr'],
    ],
  );
});
