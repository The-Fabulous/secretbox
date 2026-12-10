import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BRANCHES, CITIES } from '../src/data/branches.js';

test('every branch has a unique id, a known cafe and city, and coordinates in Kazakhstan', () => {
  assert.equal(new Set(BRANCHES.map((branch) => branch.id)).size, BRANCHES.length);
  for (const branch of BRANCHES) {
    assert.match(branch.id, /^[a-z0-9-]+$/);
    assert.ok(existsSync(new URL(`../../objects/${branch.shop}_menu.json`, import.meta.url)), branch.id);
    assert.ok(CITIES.some((city) => city.id === branch.city), branch.id);
    assert.ok(branch.lat > 40 && branch.lat < 56 && branch.lon > 46 && branch.lon < 88, branch.id);
  }
});
