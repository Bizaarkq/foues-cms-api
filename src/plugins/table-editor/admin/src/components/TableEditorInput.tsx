import * as React from 'react';

import {
  Alert,
  Box,
  Button,
  Field,
  Flex,
  IconButton,
  TextInput,
  Typography,
} from '@strapi/design-system';

import { ImportPreviewModal, type ImportPreview } from './ImportPreviewModal';
import { parseCsvFile, parseExcelFile, type ParsedFile } from './parsers';
import { MAX_IMPORT_FILE_BYTES, fromImportedRows } from './tableValue';
import { useTableValue } from './useTableValue';

/**
 * TableEditorInput — admin UI for the plugin::table-editor.table custom field.
 *
 * Stores plain JSON with the shape { headers: string[], rows: string[][] }.
 * The grid is always hand-editable; the CSV/Excel import is a convenience
 * that fills the same grid after an explicit preview confirmation. Parse
 * errors stay in the admin (Spanish copy) — invalid data is never saved
 * because onChange only ever receives a normalized TableValue (or null).
 */

interface TableEditorInputProps {
  attribute?: { type: string; customField?: string };
  disabled?: boolean;
  hint?: React.ReactNode;
  label?: string;
  labelAction?: React.ReactNode;
  name: string;
  required?: boolean;
}

const TrashIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const TableEditorInput = React.forwardRef<HTMLDivElement, TableEditorInputProps>(
  ({ hint, disabled = false, labelAction, label, name, required = false }, ref) => {
    const {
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
    } = useTableValue(name);

    const [importError, setImportError] = React.useState<string | null>(null);
    const [preview, setPreview] = React.useState<ImportPreview | null>(null);
    const [importing, setImporting] = React.useState(false);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    // --- CSV / Excel import --------------------------------------------------

    const handleFile = async (file: File) => {
      setImportError(null);
      // The table of a previous file must not stay ready to confirm.
      setPreview(null);

      if (file.size > MAX_IMPORT_FILE_BYTES) {
        setImportError(
          `El archivo pesa más de ${Math.round(MAX_IMPORT_FILE_BYTES / 1024 / 1024)} MB. Reducí los datos e intentá de nuevo.`
        );
        return;
      }

      setImporting(true);

      try {
        const extension = file.name.toLowerCase().split('.').pop() ?? '';
        let parsed: ParsedFile;

        if (extension === 'csv') {
          parsed = await parseCsvFile(file);
        } else if (extension === 'xlsx' || extension === 'xls') {
          parsed = await parseExcelFile(file);
        } else {
          setImportError('Formato no soportado. Seleccioná un archivo .csv, .xlsx o .xls.');
          return;
        }

        const result = fromImportedRows(parsed.rows);
        if (typeof result === 'string') {
          setImportError(result);
          return;
        }

        setPreview({ table: result, warning: parsed.warning });
      } catch {
        setImportError(
          'No se pudo leer el archivo. Verificá que no esté dañado e intentá de nuevo.'
        );
      } finally {
        setImporting(false);
      }
    };

    const onFileSelected: React.ChangeEventHandler<HTMLInputElement> = (event) => {
      const file = event.target.files?.[0];
      // Reset so selecting the same file again re-triggers the change event.
      event.target.value = '';
      if (file) {
        void handleFile(file);
      }
    };

    const confirmImport = () => {
      if (preview) {
        commit(preview.table);
        setPreview(null);
      }
    };

    // --- render ----------------------------------------------------------------

    const cellStyle: React.CSSProperties = { padding: '2px', verticalAlign: 'middle' };

    return (
      <Field.Root name={name} id={name} error={field.error} hint={hint} required={required}>
        <Flex direction="column" alignItems="stretch" gap={2} ref={ref}>
          <Field.Label action={labelAction}>{label}</Field.Label>

          {importError && (
            <Alert
              variant="danger"
              title="Error de importación"
              closeLabel="Cerrar"
              onClose={() => setImportError(null)}
            >
              {importError}
            </Alert>
          )}

          {!table ? (
            <Flex direction="column" alignItems="flex-start" gap={2}>
              <Typography variant="pi" textColor="neutral600">
                Todavía no hay datos. Creá la tabla a mano o importá un archivo CSV/Excel.
              </Typography>
              <Flex gap={2}>
                <Button variant="secondary" onClick={createEmptyTable} disabled={disabled}>
                  Crear tabla
                </Button>
                <Button
                  variant="tertiary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled || importing}
                  loading={importing}
                >
                  Importar CSV/Excel
                </Button>
              </Flex>
            </Flex>
          ) : (
            <Flex direction="column" alignItems="stretch" gap={2}>
              <Box overflow="auto" borderColor="neutral200" hasRadius padding={2}>
                <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                  <thead>
                    <tr>
                      {table.headers.map((header, col) => (
                        <th key={col} style={cellStyle}>
                          <Flex gap={1} alignItems="center">
                            <TextInput
                              size="S"
                              aria-label={`Encabezado de la columna ${col + 1}`}
                              placeholder="Encabezado"
                              value={header}
                              disabled={disabled}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                updateHeader(col, e.target.value)
                              }
                            />
                            <IconButton
                              label={`Eliminar columna ${col + 1}`}
                              variant="ghost"
                              size="XS"
                              disabled={disabled}
                              onClick={() => removeColumn(col)}
                            >
                              <TrashIcon />
                            </IconButton>
                          </Flex>
                        </th>
                      ))}
                      <th style={cellStyle} aria-hidden="true" />
                    </tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, col) => (
                          <td key={col} style={cellStyle}>
                            <TextInput
                              size="S"
                              aria-label={`Fila ${rowIndex + 1}, columna ${col + 1}`}
                              value={cell}
                              disabled={disabled}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                updateCell(rowIndex, col, e.target.value)
                              }
                            />
                          </td>
                        ))}
                        <td style={cellStyle}>
                          <IconButton
                            label={`Eliminar fila ${rowIndex + 1}`}
                            variant="ghost"
                            size="XS"
                            disabled={disabled}
                            onClick={() => removeRow(rowIndex)}
                          >
                            <TrashIcon />
                          </IconButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>

              <Flex gap={2} wrap="wrap">
                <Button variant="secondary" onClick={addRow} disabled={disabled}>
                  Agregar fila
                </Button>
                <Button variant="secondary" onClick={addColumn} disabled={disabled}>
                  Agregar columna
                </Button>
                <Button
                  variant="tertiary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled || importing}
                  loading={importing}
                >
                  Importar CSV/Excel
                </Button>
                <Button
                  variant="danger-light"
                  onClick={() => {
                    if (window.confirm('¿Vaciar toda la tabla? Se perderán las filas actuales.')) {
                      commit(null);
                    }
                  }}
                  disabled={disabled}
                >
                  Vaciar tabla
                </Button>
              </Flex>
            </Flex>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            style={{ display: 'none' }}
            onChange={onFileSelected}
            disabled={disabled}
          />

          <Field.Hint />
          <Field.Error />
        </Flex>

        <ImportPreviewModal
          preview={preview}
          onCancel={() => setPreview(null)}
          onConfirm={confirmImport}
        />
      </Field.Root>
    );
  }
);

TableEditorInput.displayName = 'TableEditorInput';

export default TableEditorInput;
