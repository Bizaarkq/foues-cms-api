import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_IMPORT_COLS, MAX_IMPORT_ROWS } from '../src/plugins/table-editor/admin/src/components/tableValue.ts';
import { MAX_TABLE_COLS, MAX_TABLE_ROWS, rejectInvalidTables } from '../src/utils/table-data.ts';

const rows = (count: number, cols = 1) => Array.from({ length: count }, () => Array(cols).fill('x'));

/** Saves a page, or a group of blocks, whose dynamic zone holds one table. */
const save = (data: unknown, action = 'create', zone = 'content') =>
  rejectInvalidTables(
    { action, params: { data: { title: 'P', [zone]: [{ __component: 'blocks.cta' }, { __component: 'blocks.table', data }] } } },
    async () => 'saved'
  );

test('saves a correct table, also as text and with uneven rows', async () => {
  const table = { headers: ['A'], rows: [['1', '2'], [3]] };
  assert.equal(await save(table), 'saved');
  assert.equal(await save(JSON.stringify(table)), 'saved');
  assert.equal(await save({ headers: ['A'], rows: rows(MAX_TABLE_ROWS) }), 'saved');
});

test('does not block a page whose stored table has gaps the admin reads as empty', async () => {
  assert.equal(await save({ headers: ['A', null], rows: [['x', null]] }), 'saved');
  assert.equal(await save({ headers: ['A'] }), 'saved');
});

test('leaves an empty table to the required check of Strapi', async () => {
  assert.equal(await save(null), 'saved');
  assert.equal(await save(undefined), 'saved');
});

for (const [name, data] of Object.entries({
  'something else than a table': [1, 2],
  'text that is not JSON': '{',
  'headers that are not a list': { headers: 'A', rows: [] },
  'rows that are not lists': { headers: ['A'], rows: ['1'] },
  'cells that hold objects': { headers: ['A'], rows: [[{ a: 1 }]] },
  'too many rows': { headers: ['A'], rows: rows(MAX_TABLE_ROWS + 1) },
  'too many headers': { headers: rows(1, MAX_TABLE_COLS + 1)[0], rows: [] },
  'too many cells in a row': { headers: ['A'], rows: rows(1, MAX_TABLE_COLS + 1) },
  'too much text': { headers: ['A'], rows: [['x'.repeat(5 * 1024 * 1024)]] },
})) {
  test(`rejects ${name}`, () => assert.rejects(save(data), { name: 'ValidationError' }));
}

test('checks updates and copies, in any dynamic zone', async () => {
  await assert.rejects(save([], 'update', 'blocks'), { name: 'ValidationError' });
  await assert.rejects(save([], 'clone', 'blocks'), { name: 'ValidationError' });
});

test('lets other actions and content through', async () => {
  assert.equal(await rejectInvalidTables({ action: 'findMany', params: {} }, async () => 1), 1);
  assert.equal(await rejectInvalidTables({ action: 'update', params: { data: { title: 'P', content: null } } }, async () => 1), 1);
});

test('allows what the import of the admin allows', () => {
  assert.deepEqual([MAX_IMPORT_ROWS, MAX_IMPORT_COLS], [MAX_TABLE_ROWS, MAX_TABLE_COLS]);
});
