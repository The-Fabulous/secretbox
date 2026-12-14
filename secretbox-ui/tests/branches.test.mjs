import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const branches = JSON.parse(readFileSync(new URL('../../backend/branches_seed.json', import.meta.url), 'utf8'));

test('every seeded branch has a unique id, a known cafe, and coordinates in Kazakhstan', () => {
  assert.equal(new Set(branches.map((branch) => branch.id)).size, branches.length);
  for (const branch of branches) {
    assert.match(branch.id, /^[a-z0-9-]+$/);
    assert.ok(existsSync(new URL(`../../objects/${branch.shop}_menu.json`, import.meta.url)), branch.id);
    assert.ok(branch.lat > 40 && branch.lat < 56 && branch.lon > 46 && branch.lon < 88, branch.id);
  }
});
