import test from 'node:test';
import assert from 'node:assert/strict';
import { branchMenuUrl, branchMapHref } from '../src/utils/branchMenuUrl.js';

test('linked cafes use the exact branch and existing menu tab aliases', () => {
  for (const [shop, id, tab] of [
    ['Ayu', 'ayu-abay-8a', 'ayu_menu'],
    ['Master', 'master-syganak-15', 'master_coffee'],
    ['Zebra', 'zebra-dostyk-8', 'zebra'],
    ['Slon', 'slon-test', 'slon'],
    ['Espressoday', 'espressoday-test', 'espressoday'],
  ]) {
    const branch = { shop, id };
    const url = new URL(branchMenuUrl(branch));
    assert.equal(url.origin + url.pathname, 'https://the-fabulous.github.io/secretbox_menus/');
    assert.equal(url.searchParams.get('cafe'), tab);
    assert.equal(url.searchParams.get('branch'), id);
    assert.equal(branchMapHref(branch), url.href);
  }
});
test('shared catalog networks use stable IDs even if names change', () => {
  for (const [network_id, tab] of [
    ['master', 'master_coffee'], ['dodo-pizza', 'dodo_pizza'],
    ['new-cafe', 'new-cafe'], ['zerno', 'zerno'],
  ]) {
    const branch = { shop: 'Renamed cafe', id: 'branch-123', network_id };
    const url = new URL(branchMenuUrl(branch));
    assert.equal(url.searchParams.get('cafe'), tab);
    assert.equal(url.searchParams.get('branch'), 'branch-123');
  }
});
test('unknown legacy cafes and malformed IDs never point at an unrelated menu', () => {
  assert.equal(branchMenuUrl({ shop: 'Unknown cafe', id: 'unknown-1' }), null);
  assert.equal(branchMapHref({ shop: 'Unknown cafe', id: 'unknown-1' }), '#/branch/unknown-1');
  assert.equal(branchMenuUrl({ shop: 'Ayu', id: 'x&branch=none' }), null);
  assert.equal(branchMenuUrl({ shop: 'Ayu', id: 'valid', network_id: 'x&cafe=other' }), null);
  assert.equal(branchMenuUrl(null), null);
});
