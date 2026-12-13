import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDataCorrectionIssueUrl } from '../../src/utils/github-issues.ts';

function issueParams(url) {
  return new URL(url).searchParams;
}

test('names the entry in the title when reported from its detail page', () => {
  const params = issueParams(
    buildDataCorrectionIssueUrl({
      entityType: 'boss',
      entityName: 'Warborn Goddess',
      pageUrl: 'https://example.test/bosses/warborn_goddess',
    }),
  );
  assert.equal(
    params.get('title'),
    '[Data] Incorrect boss data: Warborn Goddess',
  );
  assert.equal(params.get('labels'), 'data-correction');
  assert.match(
    params.get('body'),
    /^\*\*Page:\*\* https:\/\/example\.test\/bosses\/warborn_goddess\n/,
  );
});

test('keeps the generic title on list pages', () => {
  const params = issueParams(
    buildDataCorrectionIssueUrl({
      entityType: 'boss',
      pageUrl: 'https://example.test/bosses',
    }),
  );
  assert.equal(params.get('title'), '[Data] Incorrect boss data');
});
