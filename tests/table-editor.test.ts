import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseValue } from '../src/plugins/table-editor/admin/src/components/tableValue.ts';

test('keeps the cells of rows wider than the headers', () => {
  assert.deepEqual(parseValue({ headers: ['A'], rows: [['1', '2', '3'], ['4']] }), {
    headers: ['A', 'Columna 2', 'Columna 3'],
    rows: [['1', '2', '3'], ['4', '', '']],
  });
});

test('keeps a table with regular rows as it is', () => {
  const table = { headers: ['A', 'B'], rows: [['1', '2']] };
  assert.deepEqual(parseValue(table), table);
  assert.deepEqual(parseValue(JSON.stringify(table)), table);
});

test('has no table without headers and cells', () => {
  for (const value of [null, 'x', [], { headers: [], rows: [] }, { rows: [['1']] }]) {
    assert.equal(parseValue(value), null);
  }
});
