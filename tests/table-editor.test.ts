import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseCsvFile } from '../src/plugins/table-editor/admin/src/components/parsers.ts';
import { parseValue } from '../src/plugins/table-editor/admin/src/components/tableValue.ts';

const csv = (text: string) => parseCsvFile(new File([text], 'a.csv'));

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

test('names the CSV rows whose quotes are wrong', async () => {
  const { rows, warning } = await csv('Nombre,Cargo\nAna,Decana\n"Luis" X,Docente\nEva,Docente\n');
  assert.equal(rows.length >= 2, true);
  assert.match(warning ?? '', /fila 3\b/);
});

test('warns when a quote never closes, which swallows the rows after it', async () => {
  const { warning } = await csv('Nombre,Cargo\n"Ana,Decana\nLuis,Docente\n');
  assert.match(warning ?? '', /fila 2\b/);
});

test('does not warn about a correct file, with one column or several', async () => {
  assert.deepEqual(await csv('Nombre\nAna\n'), { rows: [['Nombre'], ['Ana']], warning: null });
  assert.deepEqual(await csv('A;B\n"x;y";2\n'), { rows: [['A', 'B'], ['x;y', '2']], warning: null });
});
