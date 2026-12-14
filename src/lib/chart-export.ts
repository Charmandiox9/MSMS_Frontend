import { downloadBlob } from "./download";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const PRESENTATION_PROPERTIES = [
  "color",
  "display",
  "dominant-baseline",
  "fill",
  "fill-opacity",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "opacity",
  "shape-rendering",
  "stroke",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "stroke-width",
  "text-anchor",
  "visibility",
] as const;

export type ChartImageFormat = "png" | "svg";

export type ChartLegendItem = {
  label: string;
  value?: string;
  color: string;
};

export type ChartSnapshotOptions = {
  title: string;
  backgroundColor: string;
  foregroundColor: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  legend?: ChartLegendItem[];
};

type HorizontalBarChartOptions = {
  backgroundColor: string;
  foregroundColor: string;
  fillColor: string;
  trackColor: string;
  fontFamily: string;
};

type CategorySummaryChartOptions = {
  backgroundColor: string;
  foregroundColor: string;
  fontFamily: string;
};

function svgDimensions(source: SVGSVGElement) {
  const viewBox = source
    .getAttribute("viewBox")
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  const bounds = source.getBoundingClientRect();
  const width = bounds.width || Number(source.getAttribute("width")) || viewBox?.[2] || 0;
  const height = bounds.height || Number(source.getAttribute("height")) || viewBox?.[3] || 0;
  const viewBoxValue =
    viewBox?.length === 4 && viewBox.every(Number.isFinite)
      ? viewBox.join(" ")
      : `0 0 ${width} ${height}`;

  if (width <= 0 || height <= 0) {
    throw new Error("The chart has no measurable dimensions.");
  }

  return { width, height, viewBox: viewBoxValue };
}

function copyPresentationStyles(source: SVGElement, target: SVGElement) {
  const computed = source.ownerDocument.defaultView?.getComputedStyle(source);
  if (computed) {
    for (const property of PRESENTATION_PROPERTIES) {
      const value = computed.getPropertyValue(property);
      if (value) target.style.setProperty(property, value);
    }
  }

  const sourceChildren = Array.from(source.children);
  const targetChildren = Array.from(target.children);
  sourceChildren.forEach((child, index) => {
    const targetChild = targetChildren[index];
    if (
      targetChild &&
      child.namespaceURI === SVG_NAMESPACE &&
      targetChild.namespaceURI === SVG_NAMESPACE
    ) {
      copyPresentationStyles(child as SVGElement, targetChild as SVGElement);
    }
  });
}

function resolveColor(source: SVGSVGElement, value: string) {
  const parent = source.parentElement;
  const view = source.ownerDocument.defaultView;
  if (!parent || !view || !value.includes("var(")) return value;

  const probe = source.ownerDocument.createElement("span");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.backgroundColor = value;
  parent.append(probe);
  const resolved = view.getComputedStyle(probe).backgroundColor;
  probe.remove();
  return resolved || value;
}

function appendText(
  document: Document,
  parent: SVGElement,
  value: string,
  attributes: Record<string, string>,
) {
  const text = document.createElementNS(SVG_NAMESPACE, "text");
  for (const [name, attributeValue] of Object.entries(attributes)) {
    text.setAttribute(name, attributeValue);
  }
  text.textContent = value;
  parent.append(text);
  return text;
}

export function createChartSnapshot(
  source: SVGSVGElement,
  options: ChartSnapshotOptions,
) {
  const document = source.ownerDocument;
  const view = document.defaultView;
  const { width: sourceWidth, height: sourceHeight, viewBox } =
    svgDimensions(source);
  const scale = 1200 / sourceWidth;
  const outputWidth = 1200;
  const padding = 24 * scale;
  const titleFontSize = (Number.parseFloat(options.fontSize) || 16) * scale;
  const titleHeight = Math.max(42 * scale, titleFontSize * 1.8);
  const plotHeight = sourceHeight * scale;
  const legendItems = options.legend ?? [];
  const legendColumns = outputWidth >= 640 ? 2 : 1;
  const legendRows = Math.ceil(legendItems.length / legendColumns);
  const legendRowHeight = 22 * scale;
  const legendHeight = legendRows
    ? 16 * scale + legendRows * legendRowHeight + 8 * scale
    : 0;
  const outputHeight = titleHeight + plotHeight + legendHeight;
  const snapshot = document.createElementNS(SVG_NAMESPACE, "svg");
  snapshot.setAttribute("xmlns", SVG_NAMESPACE);
  snapshot.setAttribute("width", String(Math.ceil(outputWidth)));
  snapshot.setAttribute("height", String(Math.ceil(outputHeight)));
  snapshot.setAttribute(
    "viewBox",
    `0 0 ${Math.ceil(outputWidth)} ${Math.ceil(outputHeight)}`,
  );
  snapshot.setAttribute("role", "img");
  snapshot.setAttribute("aria-label", options.title);

  const rootStyle = view?.getComputedStyle(source.parentElement ?? source);
  if (rootStyle) {
    for (const property of Array.from(rootStyle)) {
      if (property.startsWith("--")) {
        snapshot.style.setProperty(
          property,
          rootStyle.getPropertyValue(property),
        );
      }
    }
  }
  snapshot.style.color = options.foregroundColor;
  snapshot.style.fontFamily = options.fontFamily;

  const background = document.createElementNS(SVG_NAMESPACE, "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", options.backgroundColor);
  snapshot.append(background);

  appendText(document, snapshot, options.title, {
    x: String(padding),
    y: String(padding + titleFontSize),
    fill: options.foregroundColor,
    "font-family": options.fontFamily,
    "font-size": String(titleFontSize),
    "font-weight": options.fontWeight,
  });

  const clone = source.cloneNode(true) as SVGSVGElement;
  copyPresentationStyles(source, clone);
  const plot = document.createElementNS(SVG_NAMESPACE, "svg");
  plot.setAttribute("x", "0");
  plot.setAttribute("y", String(titleHeight));
  plot.setAttribute("width", String(outputWidth));
  plot.setAttribute("height", String(plotHeight));
  plot.setAttribute("viewBox", viewBox);
  plot.setAttribute(
    "preserveAspectRatio",
    source.getAttribute("preserveAspectRatio") ?? "xMidYMid meet",
  );
  while (clone.firstChild) plot.append(clone.firstChild);
  snapshot.append(plot);

  legendItems.forEach((item, index) => {
    const row = Math.floor(index / legendColumns);
    const column = index % legendColumns;
    const cellWidth = (outputWidth - padding * 2) / legendColumns;
    const x = padding + column * cellWidth;
    const y = titleHeight + plotHeight + 16 * scale + row * legendRowHeight;
    const color = document.createElementNS(SVG_NAMESPACE, "circle");
    color.setAttribute("cx", String(x + 5 * scale));
    color.setAttribute("cy", String(y + 5 * scale));
    color.setAttribute("r", String(5 * scale));
    color.setAttribute("fill", resolveColor(source, item.color));
    snapshot.append(color);

    appendText(document, snapshot, item.label, {
      x: String(x + 16 * scale),
      y: String(y + 10 * scale),
      fill: options.foregroundColor,
      "font-family": options.fontFamily,
      "font-size": String(12 * scale),
    });
    if (item.value) {
      appendText(document, snapshot, item.value, {
        x: String(x + cellWidth - 8 * scale),
        y: String(y + 10 * scale),
        fill: options.foregroundColor,
        "font-family": options.fontFamily,
        "font-size": String(12 * scale),
        "font-weight": "600",
        "text-anchor": "end",
      });
    }
  });

  return snapshot;
}

export function createHorizontalBarChartSvg(
  values: { label: string; value: number }[],
  options: HorizontalBarChartOptions,
) {
  const width = 1200;
  const padding = 28;
  const rowHeight = 72;
  const height = Math.max(240, padding * 2 + values.length * rowHeight);
  const maximum = Math.max(1, ...values.map(({ value }) => value));
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("xmlns", SVG_NAMESPACE);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const background = document.createElementNS(SVG_NAMESPACE, "rect");
  background.setAttribute("width", String(width));
  background.setAttribute("height", String(height));
  background.setAttribute("fill", options.backgroundColor);
  svg.append(background);

  values.forEach(({ label, value }, index) => {
    const y = padding + index * rowHeight;
    appendText(document, svg, label, {
      x: String(padding),
      y: String(y + 18),
      fill: options.foregroundColor,
      "font-family": options.fontFamily,
      "font-size": "16",
    });
    appendText(document, svg, new Intl.NumberFormat().format(value), {
      x: String(width - padding),
      y: String(y + 18),
      fill: options.foregroundColor,
      "font-family": options.fontFamily,
      "font-size": "16",
      "font-weight": "600",
      "text-anchor": "end",
    });

    const track = document.createElementNS(SVG_NAMESPACE, "rect");
    track.setAttribute("x", String(padding));
    track.setAttribute("y", String(y + 32));
    track.setAttribute("width", String(width - padding * 2));
    track.setAttribute("height", "16");
    track.setAttribute("rx", "8");
    track.setAttribute("fill", options.trackColor);
    svg.append(track);

    const bar = document.createElementNS(SVG_NAMESPACE, "rect");
    bar.setAttribute("x", String(padding));
    bar.setAttribute("y", String(y + 32));
    bar.setAttribute(
      "width",
      String(Math.max(0, (value / maximum) * (width - padding * 2))),
    );
    bar.setAttribute("height", "16");
    bar.setAttribute("rx", "8");
    bar.setAttribute("fill", options.fillColor);
    svg.append(bar);
  });

  return svg;
}

export function createCategorySummaryChartSvg(
  label: string,
  value: string,
  description: string,
  options: CategorySummaryChartOptions,
) {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("xmlns", SVG_NAMESPACE);
  svg.setAttribute("width", "1200");
  svg.setAttribute("height", "260");
  svg.setAttribute("viewBox", "0 0 1200 260");

  const background = document.createElementNS(SVG_NAMESPACE, "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", options.backgroundColor);
  svg.append(background);

  appendText(document, svg, label, {
    x: "32",
    y: "62",
    fill: options.foregroundColor,
    "font-family": options.fontFamily,
    "font-size": "24",
  });
  appendText(document, svg, value, {
    x: "32",
    y: "142",
    fill: options.foregroundColor,
    "font-family": options.fontFamily,
    "font-size": "56",
    "font-weight": "700",
  });
  appendText(document, svg, description, {
    x: "32",
    y: "204",
    fill: options.foregroundColor,
    "font-family": options.fontFamily,
    "font-size": "18",
  });

  return svg;
}

function fileBaseName(title: string) {
  const normalized = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || "marsys-chart";
}

function serializeSvg(svg: SVGSVGElement) {
  return new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml;charset=utf-8",
  });
}

async function toPngBlob(svgBlob: Blob, scale: number) {
  const objectUrl = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = objectUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(image.naturalWidth * scale);
    canvas.height = Math.ceil(image.naturalHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The chart image could not be generated."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function downloadChartImage(
  source: SVGSVGElement,
  options: ChartSnapshotOptions & { format: ChartImageFormat },
) {
  const snapshot = createChartSnapshot(source, options);
  const baseName = fileBaseName(options.title);
  if (options.format === "svg") {
    downloadBlob(`${baseName}.svg`, serializeSvg(snapshot));
    return;
  }

  const png = await toPngBlob(serializeSvg(snapshot), 3);
  downloadBlob(`${baseName}-3x.png`, png);
}
