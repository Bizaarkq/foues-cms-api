import { errors } from '@strapi/utils';

// The import of the admin has the same limits, in the table-editor plugin
// (tableValue.ts): tables are served in full over public GraphQL, and the
// admin draws one input per cell.
export const MAX_TABLE_ROWS = 500;
export const MAX_TABLE_COLS = 40;
const MAX_TABLE_BYTES = 5 * 1024 * 1024;

// Older tables may have null cells or no rows; the admin and the site read both as empty.
const isCell = (value: unknown) => value === null || ['string', 'number', 'boolean'].includes(typeof value);
const isRow = (value: unknown): value is unknown[] => Array.isArray(value) && value.every(isCell);

/** Why a `blocks.table` value cannot be saved, or null when it can. */
function tableProblem(data: unknown): string | null {
  const text = typeof data === 'string' ? data : JSON.stringify(data);
  if (Buffer.byteLength(text) > MAX_TABLE_BYTES) return 'pesa más de 5 MB';

  let table: any;
  try {
    table = JSON.parse(text);
  } catch {
    table = null;
  }
  const rows = table?.rows ?? [];
  if (!isRow(table?.headers) || !Array.isArray(rows) || !rows.every(isRow)) {
    return 'debe tener el formato { headers: string[], rows: string[][] }';
  }
  if (rows.length > MAX_TABLE_ROWS) return `tiene más de ${MAX_TABLE_ROWS} filas`;
  if ([table.headers, ...rows].some((row: unknown[]) => row.length > MAX_TABLE_COLS)) {
    return `tiene más de ${MAX_TABLE_COLS} columnas`;
  }
  return null;
}

interface DocumentAction {
  action: string;
  params: { data?: Record<string, unknown> };
}

/**
 * Document service middleware: checks the tables of every dynamic zone, so the
 * REST and GraphQL APIs, scripts and the admin all follow the same limits.
 */
export async function rejectInvalidTables(context: DocumentAction, next: () => Promise<unknown>) {
  if (['create', 'update', 'clone'].includes(context.action)) {
    for (const zone of Object.values(context.params?.data ?? {})) {
      if (!Array.isArray(zone)) continue;
      for (const block of zone) {
        // An empty table is left to `required`, which drafts may skip.
        if (block?.__component !== 'blocks.table' || block.data == null) continue;
        const problem = tableProblem(block.data);
        if (problem) throw new errors.ValidationError(`La tabla${block.title ? ` "${block.title}"` : ''} ${problem}.`);
      }
    }
  }
  return next();
}
