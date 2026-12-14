export type PrintableReportContext = {
  summary?: string;
  metadata?: string[];
  sections?: { title: string; paragraphs: string[] }[];
};

export function renderPrintableReport(
  document: Document,
  title: string,
  columns: string[],
  rows: string[][],
  context?: PrintableReportContext,
) {
  document.title = title;
  document.documentElement.lang = window.document.documentElement.lang;

  const style = document.createElement("style");
  style.textContent = `
    body { font: 12pt sans-serif; margin: 1rem; line-height: 1.5; }
    h1 { font-size: 20pt; margin-bottom: 0.35rem; }
    h2 { font-size: 13pt; margin: 1.25rem 0 0.35rem; }
    p, li { max-width: 75ch; }
    ul { margin: 0.25rem 0 0.75rem; padding-left: 1.25rem; }
    .report-metadata { opacity: 0.8; font-size: 9pt; }
    .report-summary { margin: 0.5rem 0 1rem; }
    table { border-collapse: collapse; width: 100%; font-size: 9pt; }
    caption { text-align: left; margin-bottom: 0.75rem; }
    th, td { border: 1px solid currentColor; padding: 0.35rem; text-align: left; vertical-align: top; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    @page { size: A4 landscape; margin: 12mm; }
  `;
  document.head.append(style);

  const main = document.createElement("main");
  const reportHeader = document.createElement("header");
  const heading = document.createElement("h1");
  heading.textContent = title;
  reportHeader.append(heading);
  for (const item of context?.metadata ?? []) {
    const metadata = document.createElement("p");
    metadata.className = "report-metadata";
    metadata.textContent = item;
    reportHeader.append(metadata);
  }
  if (context?.summary) {
    const summary = document.createElement("p");
    summary.className = "report-summary";
    summary.textContent = context.summary;
    reportHeader.append(summary);
  }
  main.append(reportHeader);

  for (const section of context?.sections ?? []) {
    const sectionElement = document.createElement("section");
    const sectionHeading = document.createElement("h2");
    sectionHeading.textContent = section.title;
    sectionElement.append(sectionHeading);
    const list = document.createElement("ul");
    for (const paragraph of section.paragraphs) {
      const item = document.createElement("li");
      item.textContent = paragraph;
      list.append(item);
    }
    sectionElement.append(list);
    main.append(sectionElement);
  }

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
  main.append(table);
  document.body.replaceChildren(main);
}
