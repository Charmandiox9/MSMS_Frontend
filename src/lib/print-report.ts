export function renderPrintableReport(
  document: Document,
  title: string,
  columns: string[],
  rows: string[][],
) {
  document.title = title;
  document.documentElement.lang = window.document.documentElement.lang;

  const style = document.createElement("style");
  style.textContent = `
    body { font: 12pt sans-serif; margin: 1rem; }
    h1 { font-size: 18pt; }
    table { border-collapse: collapse; width: 100%; font-size: 9pt; }
    caption { text-align: left; margin-bottom: 0.75rem; }
    th, td { border: 1px solid currentColor; padding: 0.35rem; text-align: left; vertical-align: top; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    @page { size: A4 landscape; margin: 12mm; }
  `;
  document.head.append(style);

  const heading = document.createElement("h1");
  heading.textContent = title;
  const table = document.createElement("table");
  const caption = document.createElement("caption");
  caption.textContent = title;
  table.append(caption);

  const header = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (const column of columns) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = column;
    headerRow.append(cell);
  }
  header.append(headerRow);
  table.append(header);

  const body = document.createElement("tbody");
  for (const values of rows) {
    const row = document.createElement("tr");
    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    body.append(row);
  }
  table.append(body);
  document.body.replaceChildren(heading, table);
}
