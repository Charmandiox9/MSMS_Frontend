export function printReport(tab: Window, {
  title,
  context,
  instructions,
  locale,
  headers,
  rows,
}: {
  title: string;
  context: string;
  instructions?: string;
  locale: string;
  headers: readonly string[];
  rows: readonly string[][];
}) {
  try {
    const doc = tab.document;
    doc.documentElement.lang = locale;
    doc.title = title;

    const style = doc.createElement("style");
    style.textContent = `
      :root { color-scheme: light; font: 100%/1.5 system-ui, sans-serif; }
      body { margin: 1.5rem; overflow-wrap: anywhere; }
      table { width: 100%; border-collapse: collapse; text-align: start; }
      th, td { padding: .5rem; text-align: start; border-bottom: 1px solid currentColor; }
      th:last-child, td:last-child { text-align: end; font-variant-numeric: tabular-nums; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; }
      ${headers.length > 4 ? "@page { size: landscape; margin: 12mm; } table { font-size: 9pt; } th, td { padding: 4pt; }" : ""}
      @media print { body { margin: 0; } }
    `;
    doc.head.append(style);

    const heading = doc.createElement("h1");
    heading.id = "applicant-report-title";
    heading.textContent = title;
    const details = doc.createElement("p");
    details.textContent = context;
    const reply = doc.createElement("p");
    reply.textContent = instructions ?? "";
    const table = doc.createElement("table");
    table.setAttribute("aria-labelledby", heading.id);
    const header = table.createTHead().insertRow();
    for (const label of headers) {
      const column = doc.createElement("th");
      column.scope = "col";
      column.textContent = label;
      header.append(column);
    }
    const body = table.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      for (const value of values) {
        row.insertCell().textContent = value;
      }
    }
    doc.body.replaceChildren(heading, details, ...(instructions ? [reply] : []), table);
    tab.focus();
    tab.print();
    return true;
  } catch {
    tab.close();
    return false;
  }
}
