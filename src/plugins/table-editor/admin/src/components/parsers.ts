/** File readers of the import. Each library loads only when it is used. */

export interface ParsedFile {
  rows: unknown[][];
  /** What the editor must check before using the rows. */
  warning: string | null;
}

export const parseCsvFile = async (file: File): Promise<ParsedFile> => {
  const { default: Papa } = await import('papaparse');
  const { data, errors } = Papa.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy' });

  // A wrong quote joins its cell with the ones after it, even whole rows. The
  // other errors lose nothing: a file with one column has no delimiter to find.
  const badRows = [
    ...new Set(errors.filter((error) => error.type === 'Quotes').map((error) => (error.row ?? 0) + 1)),
  ];
  if (badRows.length === 0) return { rows: data, warning: null };

  const shown = badRows.slice(0, 10).join(', ');
  const rest = badRows.length > 10 ? ` y ${badRows.length - 10} más` : '';
  return {
    rows: data,
    warning:
      `Hay comillas mal cerradas en ${badRows.length === 1 ? 'la fila' : 'las filas'} ${shown}${rest} del archivo. ` +
      'Puede que falten filas o que haya celdas unidas: conviene corregir el archivo e importarlo de nuevo.',
  };
};

export const parseExcelFile = async (file: File): Promise<ParsedFile> => {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error('workbook has no sheets');
  }

  const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    raw: false,
    defval: '',
  });
  return { rows, warning: null };
};
