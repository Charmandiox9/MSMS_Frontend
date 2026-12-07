import type { PduCohortChartRow } from "./pdu-analysis";
import type { PduReportLogo } from "../config/pdu-report-branding";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const CHART_COLORS = {
  primary: "#086b73",
  secondary: "#c48632",
  grid: "#dce5e9",
  muted: "#607184",
};

export type PduReportMetric = { label: string; value: string };
export type PduReportTable = {
  title: string;
  headers: string[];
  rows: string[][];
};

export type PduReportDocumentCopy = {
  platformDescriptor: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  summary: string;
  facultyLogoPlaceholder: string;
  careerLogosLabel: string;
  careerLogosPlaceholder: string;
  scopeNote: string;
  metricsHeading: string;
  admittedMetric: string;
  retentionMetric: string;
  graduationMetric: string;
  curriculumMetric: string;
  chartsHeading: string;
  admittedChartTitle: string;
  admittedSeries: string;
  retentionChartTitle: string;
  retentionSeries: string;
  retentionUnavailable: string;
  graduationChartTitle: string;
  graduationSeries: string;
  curriculumSeries: string;
  dataHeading: string;
  dataDescription: string;
  methodologyTitle: string;
  methodologyParagraphs: string[];
  limitationsTitle: string;
  limitationParagraphs: string[];
  empty: string;
};

export type PduReportDocumentOptions = {
  locale: string;
  copy: PduReportDocumentCopy;
  metadata: string[];
  metrics: PduReportMetric[];
  cohorts: PduCohortChartRow[];
  outcomeTable: PduReportTable;
  curriculumTable: PduReportTable;
  facultyLogo?: PduReportLogo;
  careerLogos: PduReportLogo[];
};

function createElement<K extends keyof HTMLElementTagNameMap>(
  document: Document,
  tagName: K,
  className?: string,
) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  return element;
}

function appendText<K extends keyof HTMLElementTagNameMap>(
  document: Document,
  parent: HTMLElement,
  tagName: K,
  value: string,
  className?: string,
) {
  const element = createElement(document, tagName, className);
  element.textContent = value;
  parent.append(element);
  return element;
}

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  document: Document,
  tagName: K,
  attributes: Record<string, string>,
  text?: string,
) {
  const element = document.createElementNS(SVG_NAMESPACE, tagName);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  if (text !== undefined) element.textContent = text;
  return element;
}

function createChartSvg(
  document: Document,
  title: string,
) {
  const svg = createSvgElement(document, "svg", {
    class: "report-chart",
    viewBox: "0 0 960 240",
    role: "img",
    "aria-label": title,
    preserveAspectRatio: "xMidYMid meet",
  });
  svg.append(createSvgElement(document, "title", {}, title));
  const plot = { left: 72, right: 28, top: 18, bottom: 45 };
  const width = 960 - plot.left - plot.right;
  const height = 240 - plot.top - plot.bottom;
  return { svg, plot, width, height };
}

function chartAxis(
  document: Document,
  svg: SVGSVGElement,
  plot: { left: number; top: number },
  width: number,
  height: number,
  maximum: number,
  format: (value: number) => string,
) {
  const steps = 4;
  for (let step = 0; step <= steps; step += 1) {
    const value = (maximum / steps) * step;
    const y = plot.top + height - (value / maximum) * height;
    svg.append(
      createSvgElement(document, "line", {
        x1: String(plot.left),
        y1: String(y),
        x2: String(plot.left + width),
        y2: String(y),
        stroke: CHART_COLORS.grid,
        "stroke-width": "1",
      }),
      createSvgElement(
        document,
        "text",
        {
          x: String(plot.left - 12),
          y: String(y + 4),
          fill: CHART_COLORS.muted,
          "font-size": "12",
          "text-anchor": "end",
        },
        format(value),
      ),
    );
  }
}

function addPeriodLabels(
  document: Document,
  svg: SVGSVGElement,
  cohorts: PduCohortChartRow[],
  plot: { left: number; top: number },
  width: number,
  height: number,
) {
  if (!cohorts.length) return;
  const stride = Math.max(1, Math.ceil(cohorts.length / 8));
  const slotWidth = width / cohorts.length;
  cohorts.forEach((cohort, index) => {
    if (index % stride !== 0 && index !== cohorts.length - 1) return;
    svg.append(
      createSvgElement(
        document,
        "text",
        {
          x: String(plot.left + slotWidth * (index + 0.5)),
          y: String(plot.top + height + 25),
          fill: CHART_COLORS.muted,
          "font-size": "12",
          "text-anchor": "middle",
        },
        cohort.period,
      ),
    );
  });
}

function createAdmissionChart(
  document: Document,
  title: string,
  cohorts: PduCohortChartRow[],
) {
  const { svg, plot, width, height } = createChartSvg(document, title);
  const maximumAdmitted = cohorts.reduce(
    (maximum, cohort) => Math.max(maximum, cohort.admittedStudents),
    0,
  );
  const maximum = Math.max(
    1,
    Math.ceil(maximumAdmitted / 4) * 4,
  );
  chartAxis(document, svg, plot, width, height, maximum, (value) =>
    new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 }).format(value),
  );
  const slotWidth = width / Math.max(1, cohorts.length);
  const barWidth = Math.min(44, slotWidth * 0.58);
  cohorts.forEach((cohort, index) => {
    const barHeight = (cohort.admittedStudents / maximum) * height;
    svg.append(
      createSvgElement(document, "rect", {
        x: String(plot.left + slotWidth * (index + 0.5) - barWidth / 2),
        y: String(plot.top + height - barHeight),
        width: String(barWidth),
        height: String(barHeight),
        rx: "5",
        fill: CHART_COLORS.primary,
      }),
    );
  });
  addPeriodLabels(document, svg, cohorts, plot, width, height);
  return svg;
}

function createPercentageChart(
  document: Document,
  title: string,
  cohorts: PduCohortChartRow[],
  series: {
    key: "retentionPercent" | "graduationPercent" | "curriculumDurationPercent";
    label: string;
    color: string;
  }[],
) {
  const { svg, plot, width, height } = createChartSvg(document, title);
  chartAxis(document, svg, plot, width, height, 100, (value) => `${value}%`);
  const slotWidth = width / Math.max(1, cohorts.length);
  for (const [seriesIndex, item] of series.entries()) {
    let path = "";
    let previousPointExists = false;
    cohorts.forEach((cohort, index) => {
      const value = cohort[item.key];
      if (value === null) {
        previousPointExists = false;
        return;
      }
      const x = plot.left + slotWidth * (index + 0.5);
      const y = plot.top + height - (Math.max(0, Math.min(100, value)) / 100) * height;
      path += `${previousPointExists ? "L" : "M"}${x} ${y} `;
      previousPointExists = true;
      svg.append(
        createSvgElement(document, "circle", {
          cx: String(x),
          cy: String(y),
          r: "4",
          fill: item.color,
          stroke: "#ffffff",
          "stroke-width": "2",
        }),
      );
    });
    svg.append(
      createSvgElement(document, "path", {
        d: path.trim(),
        fill: "none",
        stroke: item.color,
        "stroke-width": seriesIndex === 0 ? "3" : "2.5",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    );
  }
  addPeriodLabels(document, svg, cohorts, plot, width, height);
  return svg;
}

function appendLogo(
  document: Document,
  parent: HTMLElement,
  logo: PduReportLogo,
  fallbackLabel: string,
  className = "report-logo-item",
) {
  const item = createElement(document, "div", className);
  if (logo.src) {
    const image = createElement(document, "img", "report-logo-image");
    image.src = logo.src;
    image.alt = logo.alt;
    image.loading = "eager";
    image.width = 120;
    image.height = 60;
    image.onerror = () => {
      const fallback = appendText(
        document,
        item,
        "span",
        fallbackLabel,
        "report-logo-placeholder",
      );
      image.replaceWith(fallback);
    };
    item.append(image);
  } else {
    appendText(document, item, "span", fallbackLabel, "report-logo-placeholder");
  }
  parent.append(item);
}

function createReportStyles(document: Document) {
  const style = createElement(document, "style");
  style.textContent = `
    :root {
      --report-ink: #213447;
      --report-muted: #607184;
      --report-brand: #086b73;
      --report-accent: #c48632;
      --report-border: #dce5e9;
      --report-surface: #f3f7f8;
      --report-paper: #ffffff;
    }
    * { box-sizing: border-box; }
    html { background: var(--report-paper); }
    body { margin: 0; color: var(--report-ink); background: var(--report-paper); font: 10pt/1.5 Arial, Helvetica, sans-serif; }
    .pdu-report { max-width: 1120px; margin: 0 auto; }
    .report-page { position: relative; padding: 0; }
    .report-brand-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-bottom: 1rem; border-bottom: 2px solid var(--report-brand); }
    .report-wordmark { display: flex; align-items: center; gap: .75rem; min-width: 220px; }
    .report-brand-symbol { display: grid; width: 42px; height: 42px; place-items: center; border-radius: 12px; color: white; background: var(--report-brand); font-size: 21pt; font-weight: 800; }
    .report-wordmark-name { margin: 0; color: var(--report-brand); font-size: 17pt; font-weight: 800; letter-spacing: .04em; }
    .report-wordmark-descriptor { display: block; color: var(--report-muted); font-size: 7.5pt; }
    .report-faculty-logo { display: flex; width: 170px; min-height: 56px; align-items: center; justify-content: center; }
    .report-logo-placeholder { display: grid; min-width: 150px; min-height: 52px; place-items: center; padding: .35rem .7rem; border: 1px dashed #aab9c3; border-radius: 8px; color: var(--report-muted); font-size: 8pt; text-align: center; }
    .report-logo-image { display: block; width: auto; max-width: 150px; height: auto; max-height: 56px; object-fit: contain; }
    .report-cover { padding: 1.7rem 0 1rem; }
    .report-eyebrow { margin: 0 0 .5rem; color: var(--report-brand); font-size: 8pt; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
    .report-title { max-width: 760px; margin: 0; font-size: 30pt; line-height: 1.08; letter-spacing: -.025em; }
    .report-subtitle { max-width: 760px; margin: .8rem 0 1.2rem; color: var(--report-muted); font-size: 12pt; }
    .report-metadata { display: flex; flex-wrap: wrap; gap: .5rem; margin: 0 0 1rem; }
    .report-metadata span { padding: .3rem .6rem; border: 1px solid var(--report-border); border-radius: 999px; background: var(--report-surface); font-size: 8pt; }
    .report-summary { max-width: 900px; margin: 0 0 1.3rem; font-size: 11pt; }
    .report-section-title { margin: 1.4rem 0 .8rem; color: var(--report-ink); font-size: 16pt; line-height: 1.2; }
    .report-section-description { max-width: 850px; margin: -.35rem 0 1rem; color: var(--report-muted); }
    .report-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .65rem; }
    .report-metric { min-height: 90px; padding: .8rem .9rem; border: 1px solid var(--report-border); border-top: 3px solid var(--report-brand); border-radius: 10px; background: var(--report-surface); break-inside: avoid; }
    .report-metric-label { display: block; color: var(--report-muted); font-size: 8pt; font-weight: 700; }
    .report-metric-value { display: block; margin-top: .45rem; color: var(--report-ink); font-size: 20pt; font-weight: 800; font-variant-numeric: tabular-nums; }
    .report-draft-note { margin-top: 1rem; padding: .7rem .9rem; border-left: 3px solid var(--report-accent); background: #fbf7ef; color: var(--report-ink); font-size: 8.5pt; }
    .report-career-logos { display: flex; align-items: center; gap: .6rem; margin-top: 1.1rem; }
    .report-career-logo-list { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: .5rem; }
    .report-career-logo { display: flex; min-width: 115px; min-height: 48px; align-items: center; justify-content: center; padding: .3rem .55rem; border: 1px solid var(--report-border); border-radius: 8px; background: white; }
    .report-career-logo .report-logo-placeholder { min-width: 105px; min-height: 38px; border: 0; padding: .1rem; }
    .report-analytics { padding-top: 1.2rem; }
    .report-chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem; }
    .report-chart-card { min-width: 0; padding: .75rem; border: 1px solid var(--report-border); border-radius: 10px; background: white; break-inside: avoid; }
    .report-chart-card-wide { grid-column: 1 / -1; }
    .report-chart-title { margin: 0; font-size: 10pt; }
    .report-chart { display: block; width: 100%; height: auto; margin-top: .35rem; font-family: Arial, Helvetica, sans-serif; }
    .report-chart-legend { display: flex; flex-wrap: wrap; gap: 1rem; margin: .2rem 0 0; color: var(--report-muted); font-size: 8pt; }
    .report-legend-item { display: inline-flex; align-items: center; gap: .35rem; }
    .report-legend-swatch { width: 10px; height: 10px; border-radius: 50%; }
    .report-empty { padding: 1.1rem; color: var(--report-muted); background: var(--report-surface); text-align: center; }
    .report-methodology { display: grid; grid-template-columns: 1.1fr .9fr; gap: .75rem; margin-top: .65rem; }
    .report-method-card { padding: .55rem .75rem; border: 1px solid var(--report-border); border-radius: 9px; break-inside: avoid; }
    .report-method-card h3 { margin: 0 0 .3rem; color: var(--report-brand); font-size: 9.5pt; }
    .report-method-card p { margin: .18rem 0; color: var(--report-muted); font-size: 8pt; line-height: 1.3; }
    .report-data { padding-top: 1rem; }
    .report-table-section { margin-top: .8rem; break-before: auto; }
    .report-table-section h3 { margin: 0 0 .45rem; color: var(--report-brand); font-size: 12pt; }
    .report-table { width: 100%; border-collapse: collapse; font-size: 7.5pt; }
    .report-table th, .report-table td { padding: .26rem .4rem; border-bottom: 1px solid var(--report-border); text-align: left; vertical-align: top; }
    .report-table th { color: white; background: var(--report-brand); font-size: 7.3pt; font-weight: 700; }
    .report-table td { font-variant-numeric: tabular-nums; }
    .report-table tbody tr:nth-child(even) { background: var(--report-surface); }
    .report-table tbody tr { break-inside: avoid; }
    @page { size: A4 landscape; margin: 14mm 13mm 18mm; @bottom-left { content: "MARSYS  |  PDU"; color: #607184; font: 8pt Arial, sans-serif; } @bottom-right { content: "Página " counter(page) " de " counter(pages); color: #607184; font: 8pt Arial, sans-serif; } }
    @media screen { body { padding: 2rem; background: #edf2f4; } .report-page { max-width: 1120px; margin: 0 auto 2rem; padding: 2rem; background: white; box-shadow: 0 12px 32px rgb(33 52 71 / 10%); } }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } .report-analytics, .report-data { break-before: page; } }
  `;
  document.head.append(style);
}

function appendMetricCards(
  document: Document,
  parent: HTMLElement,
  heading: string,
  metrics: PduReportMetric[],
) {
  appendText(document, parent, "h2", heading, "report-section-title");
  const grid = createElement(document, "div", "report-metrics");
  for (const metric of metrics) {
    const card = createElement(document, "article", "report-metric");
    appendText(document, card, "span", metric.label, "report-metric-label");
    appendText(document, card, "strong", metric.value, "report-metric-value");
    grid.append(card);
  }
  parent.append(grid);
}

function appendChartCard(
  document: Document,
  parent: HTMLElement,
  title: string,
  chart: SVGSVGElement | null,
  emptyMessage: string,
  className = "",
  legend: { label: string; color: string }[] = [],
) {
  const card = createElement(
    document,
    "figure",
    `report-chart-card ${className}`.trim(),
  );
  appendText(document, card, "figcaption", title, "report-chart-title");
  if (chart) {
    card.append(chart);
    if (legend.length) {
      const legendList = createElement(document, "div", "report-chart-legend");
      for (const item of legend) {
        const legendItem = createElement(document, "span", "report-legend-item");
        const swatch = createElement(document, "span", "report-legend-swatch");
        swatch.style.backgroundColor = item.color;
        swatch.setAttribute("aria-hidden", "true");
        appendText(document, legendItem, "span", item.label);
        legendItem.prepend(swatch);
        legendList.append(legendItem);
      }
      card.append(legendList);
    }
  } else {
    appendText(document, card, "p", emptyMessage, "report-empty");
  }
  parent.append(card);
}

function appendMethodCard(
  document: Document,
  parent: HTMLElement,
  title: string,
  paragraphs: string[],
) {
  const card = createElement(document, "section", "report-method-card");
  appendText(document, card, "h3", title);
  for (const paragraph of paragraphs) appendText(document, card, "p", paragraph);
  parent.append(card);
}

function appendTable(
  document: Document,
  parent: HTMLElement,
  title: string,
  headers: string[],
  rows: string[][],
) {
  const section = createElement(document, "section", "report-table-section");
  appendText(document, section, "h3", title);
  const table = createElement(document, "table", "report-table");
  const tableHead = createElement(document, "thead");
  const headerRow = createElement(document, "tr");
  for (const value of headers) {
    const cell = createElement(document, "th");
    cell.scope = "col";
    cell.textContent = value;
    headerRow.append(cell);
  }
  tableHead.append(headerRow);
  table.append(tableHead);
  const body = createElement(document, "tbody");
  for (const values of rows) {
    const row = createElement(document, "tr");
    for (const value of values) {
      const cell = createElement(document, "td");
      cell.textContent = value;
      row.append(cell);
    }
    body.append(row);
  }
  table.append(body);
  section.append(table);
  parent.append(section);
}

function appendFacultyLogo(
  document: Document,
  parent: HTMLElement,
  logo: PduReportLogo | undefined,
  placeholder: string,
) {
  const slot = createElement(document, "div", "report-faculty-logo");
  if (logo) appendLogo(document, slot, logo, placeholder, "report-logo-item");
  else appendText(document, slot, "span", placeholder, "report-logo-placeholder");
  parent.append(slot);
}

export function renderPrintablePduReport(
  document: Document,
  options: PduReportDocumentOptions,
) {
  const { copy } = options;
  document.title = copy.title;
  document.documentElement.lang = options.locale;
  createReportStyles(document);

  const main = createElement(document, "main", "pdu-report");
  const overview = createElement(document, "section", "report-page report-overview");
  const brandHeader = createElement(document, "header", "report-brand-header");
  const wordmark = createElement(document, "div", "report-wordmark");
  appendText(document, wordmark, "span", "M", "report-brand-symbol");
  const brandText = createElement(document, "div");
  appendText(document, brandText, "p", "MARSYS", "report-wordmark-name");
  appendText(
    document,
    brandText,
    "span",
    copy.platformDescriptor,
    "report-wordmark-descriptor",
  );
  wordmark.append(brandText);
  brandHeader.append(wordmark);
  appendFacultyLogo(
    document,
    brandHeader,
    options.facultyLogo,
    copy.facultyLogoPlaceholder,
  );
  overview.append(brandHeader);

  const cover = createElement(document, "div", "report-cover");
  appendText(document, cover, "p", copy.eyebrow, "report-eyebrow");
  appendText(document, cover, "h1", copy.title, "report-title");
  appendText(document, cover, "p", copy.subtitle, "report-subtitle");
  const metadata = createElement(document, "div", "report-metadata");
  for (const item of options.metadata) appendText(document, metadata, "span", item);
  cover.append(metadata);
  appendText(document, cover, "p", copy.summary, "report-summary");
  appendMetricCards(document, cover, copy.metricsHeading, options.metrics);
  appendText(document, cover, "p", copy.scopeNote, "report-draft-note");

  const careerLogos = createElement(document, "section", "report-career-logos");
  appendText(document, careerLogos, "strong", copy.careerLogosLabel);
  const careerLogoList = createElement(document, "div", "report-career-logo-list");
  if (options.careerLogos.length) {
    for (const logo of options.careerLogos) {
      appendLogo(
        document,
        careerLogoList,
        logo,
        logo.careerName ?? logo.alt,
        "report-career-logo",
      );
    }
  } else {
    appendText(
      document,
      careerLogoList,
      "span",
      copy.careerLogosPlaceholder,
      "report-logo-placeholder",
    );
  }
  careerLogos.append(careerLogoList);
  cover.append(careerLogos);
  overview.append(cover);
  main.append(overview);

  const analytics = createElement(document, "section", "report-page report-analytics");
  appendText(document, analytics, "h2", copy.chartsHeading, "report-section-title");
  const chartGrid = createElement(document, "div", "report-chart-grid");
  appendChartCard(
    document,
    chartGrid,
    copy.admittedChartTitle,
    options.cohorts.length
      ? createAdmissionChart(document, copy.admittedChartTitle, options.cohorts)
      : null,
    copy.empty,
  );
  const retentionAvailable = options.cohorts.some(
    ({ retentionPercent }) => retentionPercent !== null,
  );
  appendChartCard(
    document,
    chartGrid,
    copy.retentionChartTitle,
    retentionAvailable
      ? createPercentageChart(document, copy.retentionChartTitle, options.cohorts, [
          {
            key: "retentionPercent",
            label: copy.retentionSeries,
            color: CHART_COLORS.primary,
          },
        ])
      : null,
    copy.retentionUnavailable,
  );
  appendChartCard(
    document,
    chartGrid,
    copy.graduationChartTitle,
    options.cohorts.length
      ? createPercentageChart(document, copy.graduationChartTitle, options.cohorts, [
          {
            key: "graduationPercent",
            label: copy.graduationSeries,
            color: CHART_COLORS.primary,
          },
          {
            key: "curriculumDurationPercent",
            label: copy.curriculumSeries,
            color: CHART_COLORS.secondary,
          },
        ])
      : null,
    copy.empty,
    "report-chart-card-wide",
    [
      { label: copy.graduationSeries, color: CHART_COLORS.primary },
      { label: copy.curriculumSeries, color: CHART_COLORS.secondary },
    ],
  );
  analytics.append(chartGrid);

  const methodology = createElement(document, "div", "report-methodology");
  appendMethodCard(
    document,
    methodology,
    copy.methodologyTitle,
    copy.methodologyParagraphs,
  );
  appendMethodCard(
    document,
    methodology,
    copy.limitationsTitle,
    copy.limitationParagraphs,
  );
  main.append(analytics);

  const data = createElement(document, "section", "report-page report-data");
  appendText(document, data, "h2", copy.dataHeading, "report-section-title");
  appendText(document, data, "p", copy.dataDescription, "report-section-description");
  data.append(methodology);
  appendTable(
    document,
    data,
    options.outcomeTable.title,
    options.outcomeTable.headers,
    options.outcomeTable.rows,
  );
  appendTable(
    document,
    data,
    options.curriculumTable.title,
    options.curriculumTable.headers,
    options.curriculumTable.rows,
  );
  main.append(data);

  document.body.replaceChildren(main);
}

export function waitForPrintableReportImages(
  document: Document,
  timeoutMs = 1_500,
): Promise<void> {
  const images = Array.from(document.images);
  if (images.every((image) => image.complete)) return Promise.resolve();

  const loaded = Promise.all(
    images.map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          image.addEventListener("load", () => resolve(), { once: true });
          image.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  ).then(() => undefined);
  let timeoutId: number | undefined;
  const timeout = new Promise<void>((resolve) => {
    timeoutId = window.setTimeout(resolve, timeoutMs);
  });
  return Promise.race([loaded, timeout]).finally(() => {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  });
}
