import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as mod from '../src/utils/branchHours.js';

const branch = {id:'master-syganak-15', shop:'Master'};
test('new branch and general menu use default, manual public hours win', () => {
  assert.equal(mod.display(branch, 'ru'), '07:00–00:00 (по умолчанию)');
  assert.equal(mod.display(null), '07:00–00:00 (default)');
  assert.equal(mod.display(null, 'en', '09:00–22:00'), '09:00–22:00');
  assert.equal(mod.display({...branch, hours:'09:00–22:00'}), '09:00–22:00');
});
test('local weekly edits are scoped to branch, and closed days stay closed', () => {
  globalThis.localStorage = {getItem(key) {
    return key === 'secretbox:demo-network:v1:master:master-syganak-15'
      ? JSON.stringify({days:[{mode:'off'},{mode:'hours',start:'21:00',end:'02:00'}]}) : null;
  }};
  try {
    assert.match(mod.display(branch), /Mon closed · Tue 21:00–02:00.*local demo/);
    assert.equal(mod.display({...branch,id:'another'}), '07:00–00:00 (default)');
  } finally { delete globalThis.localStorage; }
});

test('authoritative schedule wins even in a returning demo browser', () => {
  globalThis.localStorage = {getItem:()=>JSON.stringify({status:'inactive',days:Array.from({length:7},()=>({mode:'hours',start:'07:00',end:'00:00'}))})};
  try {
    const published={...branch,network_id:'master',schedule:{status:'active',days:Array.from({length:7},()=>({mode:'hours',start:'09:00',end:'22:00'}))}};
    assert.equal(mod.display(published, 'ru'), '09:00–22:00');
    assert.equal(mod.display({...published,schedule:null}, 'ru'), '07:00–00:00 (по умолчанию)');
  } finally { delete globalThis.localStorage; }
});