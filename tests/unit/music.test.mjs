import assert from 'node:assert/strict';
import test from 'node:test';
import { matchesMusicSearch } from '../../src/features/wiki/music/utils.ts';

const track = {
  slug: 'buff_buff',
  name: 'BUFF BUFF',
  description: 'BUFFet Girl Group Event BGM',
  last_updated: 0,
};

test('matchesMusicSearch matches the name or description', () => {
  assert.equal(matchesMusicSearch(track, ''), true);
  assert.equal(matchesMusicSearch(track, ' buff '), true);
  assert.equal(matchesMusicSearch(track, 'girl group'), true);
  assert.equal(matchesMusicSearch(track, 'waters'), false);
});

test('matchesMusicSearch handles a track without a description', () => {
  const { description: _description, ...bare } = track;
  assert.equal(matchesMusicSearch(bare, 'event'), false);
  assert.equal(matchesMusicSearch(bare, 'buff'), true);
});
