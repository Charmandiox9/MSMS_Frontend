import { downloadBlob } from "./download";

/** Quote cells and neutralize formulas before generating a spreadsheet download. */
export function createCsv(
  columns: string[],
  rows: Record<string, string | number | null>[],
  headers: string[] = columns,
) {
  return createCsvRows(headers, rows.map(row => columns.map(column => row[column])));
}

export function createCsvRows(headers: string[], rows: (string | number | null)[][]) {
  const cell = (value: string | number | null) => {
    const text = String(value ?? "");
    const safe = /^\s*[=+@-]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  return (
    "\uFEFF" +
    [
      headers.map(cell).join(";"),
      ...rows.map(row => row.map(cell).join(";")),
    ].join("\r\n")
  );
}
export function downloadCsv(filename: string, content: string) {
  downloadBlob(filename, new Blob([content], { type: "text/csv;charset=utf-8" }));
}
