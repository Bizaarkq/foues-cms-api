import { Box, Button, Flex, Modal, Typography } from '@strapi/design-system';

import type { TableValue } from './tableValue';

const PREVIEW_ROW_LIMIT = 50;

export interface ImportPreview {
  table: TableValue;
  warning: string | null;
}

interface ImportPreviewModalProps {
  /** The table read from the file; the modal is open while there is one. */
  preview: ImportPreview | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Shows an imported table, which replaces the current one only when confirmed. */
export const ImportPreviewModal = ({ preview, onCancel, onConfirm }: ImportPreviewModalProps) => (
  <Modal.Root
    open={preview !== null}
    onOpenChange={(open: boolean) => {
      if (!open) onCancel();
    }}
  >
    <Modal.Content>
      <Modal.Header>
        <Modal.Title>Vista previa de la importación</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {preview && (
          <Flex direction="column" alignItems="stretch" gap={2}>
            {preview.warning && (
              <Box background="warning100" padding={3} hasRadius role="status">
                <Typography textColor="warning700">{preview.warning}</Typography>
              </Box>
            )}
            <Typography variant="pi" textColor="neutral600">
              {preview.table.rows.length === 1
                ? 'Se importará 1 fila.'
                : `Se importarán ${preview.table.rows.length} filas.`}{' '}
              Los datos reemplazan el contenido actual de la grilla y quedan editables.
            </Typography>
            <Box overflow="auto">
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr>
                    {preview.table.headers.map((header, col) => (
                      <th
                        key={col}
                        style={{
                          padding: '6px 8px',
                          textAlign: 'left',
                          borderBottom: '1px solid #ddd',
                        }}
                      >
                        <Typography fontWeight="bold">{header || '—'}</Typography>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.table.rows.slice(0, PREVIEW_ROW_LIMIT).map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, col) => (
                        <td
                          key={col}
                          style={{
                            padding: '6px 8px',
                            borderBottom: '1px solid #eee',
                          }}
                        >
                          <Typography>{cell}</Typography>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
            {preview.table.rows.length > PREVIEW_ROW_LIMIT && (
              <Typography variant="pi" textColor="neutral600">
                Mostrando las primeras {PREVIEW_ROW_LIMIT} filas de {preview.table.rows.length}.
              </Typography>
            )}
          </Flex>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Modal.Close>
          <Button variant="tertiary">Cancelar</Button>
        </Modal.Close>
        <Button onClick={onConfirm}>Usar estos datos</Button>
      </Modal.Footer>
    </Modal.Content>
  </Modal.Root>
);
