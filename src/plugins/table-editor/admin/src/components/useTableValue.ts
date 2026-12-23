import * as React from 'react';

import { useField } from '@strapi/strapi/admin';

import { parseValue, type TableValue } from './tableValue';

/** The stored table of a field and the edits the grid can make to it. */
export function useTableValue(name: string) {
  const field = useField<unknown>(name);
  const table = React.useMemo(() => parseValue(field.value), [field.value]);

  const commit = (next: TableValue | null) => {
    field.onChange(name, next);
  };

  const updateHeader = (col: number, text: string) => {
    if (!table) return;
    const headers = table.headers.map((h, i) => (i === col ? text : h));
    commit({ headers, rows: table.rows });
  };

  const updateCell = (rowIndex: number, col: number, text: string) => {
    if (!table) return;
    const rows = table.rows.map((row, r) =>
      r === rowIndex ? row.map((cell, c) => (c === col ? text : cell)) : row
    );
    commit({ headers: table.headers, rows });
  };

  const addRow = () => {
    if (!table) return;
    commit({ headers: table.headers, rows: [...table.rows, table.headers.map(() => '')] });
  };

  const addColumn = () => {
    if (!table) return;
    commit({
      headers: [...table.headers, ''],
      rows: table.rows.map((row) => [...row, '']),
    });
  };

  const removeRow = (rowIndex: number) => {
    if (!table) return;
    commit({ headers: table.headers, rows: table.rows.filter((_, r) => r !== rowIndex) });
  };

  const removeColumn = (col: number) => {
    if (!table) return;
    if (table.headers.length === 1) {
      // Removing the last column leaves no table at all.
      commit(null);
      return;
    }
    commit({
      headers: table.headers.filter((_, c) => c !== col),
      rows: table.rows.map((row) => row.filter((_, c) => c !== col)),
    });
  };

  const createEmptyTable = () => {
    commit({ headers: ['', ''], rows: [['', '']] });
  };

  return {
    field,
    table,
    commit,
    updateHeader,
    updateCell,
    addRow,
    addColumn,
    removeRow,
    removeColumn,
    createEmptyTable,
  };
}
