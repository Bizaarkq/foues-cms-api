/** File readers of the import. Each library loads only when it is used. */

export const parseCsvFile = async (file: File): Promise<unknown[][]> => {
  const { default: Papa } = await import('papaparse');

  return new Promise((resolve, reject) => {
    Papa.parse<string[]>(file, {
      skipEmptyLines: 'greedy',
      complete: (results) => {
        if (results.data.length === 0 && results.errors.length > 0) {
          reject(new Error(results.errors[0].message));
        } else {
          resolve(results.data);
        }
      },
      error: (error: Error) => reject(error),
    });
  });
};

export const parseExcelFile = async (file: File): Promise<unknown[][]> => {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error('workbook has no sheets');
  }

  return XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[sheetName], {
    header: 1,
    raw: false,
    defval: '',
  });
};
