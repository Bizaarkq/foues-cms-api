/** Shape and limits of the table a `plugin::table-editor.table` field stores. */

export interface TableValue {
  headers: string[];
  rows: string[][];
}

// Import caps: blocks.table is served in full over public GraphQL and the grid
// renders one controlled input per cell, so oversized imports must be rejected
// at the door rather than committed. The server applies the same limits to every
// write: src/utils/table-data.ts.
export const MAX_IMPORT_ROWS = 500;
export const MAX_IMPORT_COLS = 40;
export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

const toCellText = (cell: unknown): string => {
  if (typeof cell === 'string') return cell;
  if (typeof cell === 'number' || typeof cell === 'boolean') return String(cell);
  return '';
};

/** Names the columns that only some row has, so its cells are never cut off. */
const widenHeaders = (headers: string[], width: number): string[] =>
  headers.concat(
    Array.from({ length: Math.max(0, width - headers.length) }, (_, i) => `Columna ${headers.length + i + 1}`)
  );

/** Normalizes the stored JSON (object, or string on some load paths). */
export const parseValue = (value: unknown): TableValue | null => {
  let candidate: unknown = value;

  if (typeof candidate === 'string') {
    try {
      candidate = JSON.parse(candidate);
    } catch {
      return null;
    }
  }

  if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
    return null;
  }

  const { headers, rows } = candidate as { headers?: unknown; rows?: unknown };
  if (!Array.isArray(headers)) return null;

  const cells = (Array.isArray(rows) ? rows : []).filter((row): row is unknown[] => Array.isArray(row));
  const safeHeaders = widenHeaders(headers.map(toCellText), Math.max(0, ...cells.map((row) => row.length)));
  if (safeHeaders.length === 0) return null;
  const safeRows = cells.map((row) => safeHeaders.map((_, col) => toCellText(row[col])));

  return { headers: safeHeaders, rows: safeRows };
};

/**
 * Builds a TableValue from raw file rows (first row becomes the headers).
 * Returns a Spanish error message when the content is unusable.
 */
export const fromImportedRows = (rawRows: unknown[][]): TableValue | string => {
  const rows = rawRows
    .filter((row): row is unknown[] => Array.isArray(row))
    .map((row) => row.map(toCellText));

  const nonEmpty = rows.filter((row) => row.some((cell) => cell.trim() !== ''));
  if (nonEmpty.length === 0) {
    return 'El archivo está vacío o no contiene datos legibles.';
  }

  if (nonEmpty.length - 1 > MAX_IMPORT_ROWS) {
    return `El archivo tiene ${nonEmpty.length - 1} filas de datos; el máximo permitido es ${MAX_IMPORT_ROWS}.`;
  }

  // Widen to the longest row so ragged input never loses cells silently.
  const width = Math.max(...nonEmpty.map((row) => row.length));
  if (width > MAX_IMPORT_COLS) {
    return `El archivo tiene ${width} columnas; el máximo permitido es ${MAX_IMPORT_COLS}.`;
  }

  const headers = widenHeaders(nonEmpty[0], width);
  if (headers.every((header) => header.trim() === '')) {
    return 'La primera fila del archivo (los encabezados) está vacía.';
  }

  return {
    headers,
    rows: nonEmpty.slice(1).map((row) => headers.map((_, col) => row[col] ?? '')),
  };
};
