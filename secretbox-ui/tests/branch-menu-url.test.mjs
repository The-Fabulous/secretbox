import test from 'node:test';
import assert from 'node:assert/strict';
import { branchMenuUrl } from '../src/utils/branchMenuUrl.js';

test('linked cafe opens the exact branch in SecretBox Menus', () => {
  for (const [shop, id, tab] of [['Ayu', 'ayu-abay-8a', 'ayu_menu'], ['Master', 'master-syganak-15', 'master_coffee']]) {
    const url = new URL(branchMenuUrl({ shop, id }));
    assert.equal(url.origin + url.pathname, 'https://the-fabulous.github.io/secretbox_menus/');
    assert.equal(url.searchParams.get('cafe'), tab);
    assert.equal(url.searchParams.get('branch'), id);
  }
});
test('unmapped cafes, missing branches and invalid ids have no link', () => {
  assert.equal(branchMenuUrl({ shop: 'Zebra', id: 'zebra-dostyk-8' }), null);
  assert.equal(branchMenuUrl({ shop: 'Ayu', id: 'x&branch=none' }), null);
  assert.equal(branchMenuUrl(null), null);
});
