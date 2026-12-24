import test from 'node:test';
import assert from 'node:assert/strict';
import { DOOM_KFC, appendMapPoints, specialMapUrl } from '../src/utils/specialMapPoints.js';
import { branchMapHref, branchMenuUrl } from '../src/utils/branchMenuUrl.js';

test('the single Doom KFC point links only to the requested Wolt restaurant', () => {
  assert.equal(branchMapHref(DOOM_KFC), 'https://wolt.com/ru/kaz/nur-sultan/restaurant/kfc-keruen-city-astana');
  assert.equal(branchMenuUrl(DOOM_KFC), null);
  assert.equal(specialMapUrl('another-kfc'), null);
  assert.equal(specialMapUrl('ayu-abay-8a'), null);
  assert.equal(branchMapHref({id:'ayu-abay-8a',shop:'Ayu',url:DOOM_KFC.url}), 'https://the-fabulous.github.io/secretbox_menus/?cafe=ayu_menu&branch=ayu-abay-8a');
});
test('special point appears once in Astana without altering cafe branch input', () => {
  const branches = [{id:'ayu-abay-8a', city:'astana', shop:'Ayu'}];
  assert.equal(appendMapPoints(branches, 'astana').length, 2);
  assert.equal(appendMapPoints([...branches, DOOM_KFC], 'astana').filter(b=>b.id===DOOM_KFC.id).length,1);
  assert.deepEqual(appendMapPoints(branches, 'almaty'), branches);
  assert.equal(branches.length, 1);
});
