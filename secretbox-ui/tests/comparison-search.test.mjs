import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareMenus, filterComparisonRows } from '../src/utils/compareMenus.js';

const rows = compareMenus({
  Master: { items: [
    { name: 'Латте', size_ml: 250, price: 990 },
    { name: 'Латте', size_ml: 350, price: 1190 },
    { name: 'Флэт-уайт', price: 850 },
    { name: 'Мёд / Латте', price: 1500 },
    { name: 'Only at Master', size_ml: 350, price: 700 },
    { name: 'Iced Coffee', price: 1100 },
  ] },
  AYU: { items: [
    { name: 'латте', size_ml: 250, price: 1090 },
    { name: 'Латте', size_ml: 350, price: 1490 },
    { name: 'Флэт уайт', price: 950 },
    { name: 'Мёд-латте', price: 1700 },
    { name: 'Only at Master', size_ml: 250, price: 700 },
    { name: 'Iced-Coffee', price: 1300 },
  ] },
});

test('comparison search trims and ignores case, preserving matched volumes and prices', () => {
  const result = filterComparisonRows(rows, '  ЛаТтЕ  ');
  assert.deepEqual(result.map((row) => [row['Напиток'], row['Объём'], row['Разброс']]), [
    ['Латте', '250 мл', 100],
    ['Латте', '350 мл', 300],
    ['Мёд / Латте', 'Не указан', 200],
  ]);
  assert.equal(result[0], rows[0]);
  assert.equal(result[1], rows[1]);
  assert.equal(result[0].Master, '990 ₸');
  assert.equal(result[0].AYU, '1090 ₸');
});

test('comparison search tolerates punctuation, whitespace and Russian е/ё', () => {
  assert.deepEqual(filterComparisonRows(rows, 'ФЛЭТ   УАЙТ').map((row) => row['Напиток']), ['Флэт-уайт']);
  assert.deepEqual(filterComparisonRows(rows, 'мед-латте').map((row) => row['Напиток']), ['Мёд / Латте']);
  assert.deepEqual(filterComparisonRows(rows, 'ме\u0308длатте').map((row) => row['Напиток']), ['Мёд / Латте']);
  assert.deepEqual(filterComparisonRows(rows, 'icedcoffee').map((row) => row['Напиток']), ['Iced Coffee']);
});

test('comparison search checks item names only, not cafe names, prices, volumes or spread', () => {
  for (const query of ['master', 'AYU', '350', '1490', '100', 'no such drink', 'Only at Master']) {
    assert.deepEqual(filterComparisonRows(rows, query), []);
  }
});

test('blank search restores all rows in their original order without modifying comparison data', () => {
  const snapshot = structuredClone(rows);
  filterComparisonRows(rows, 'латте');
  for (const query of ['', '   ', '!?']) {
    assert.deepEqual(filterComparisonRows(rows, query), snapshot);
  }
  assert.deepEqual(rows, snapshot);
  assert.deepEqual(filterComparisonRows([], 'латте'), []);
});

test('search does not relax the exact name and volume rules of comparison', () => {
  const differentSpelling = compareMenus({
    First: { items: [{ name: 'Мёд', size_ml: 250, price: 100 }] },
    Second: { items: [{ name: 'Мед', size_ml: 250, price: 200 }] },
  });
  assert.deepEqual(differentSpelling, []);
  assert.deepEqual(filterComparisonRows(differentSpelling, 'мед'), []);
});

