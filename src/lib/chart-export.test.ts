import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createCategorySummaryChartSvg,
  createChartSnapshot,
  createHorizontalBarChartSvg,
  downloadChartImage,
} from "./chart-export";
import { downloadBlob } from "./download";

vi.mock("./download", () => ({ downloadBlob: vi.fn() }));

afterEach(() => vi.clearAllMocks());

describe("chart image exports", () => {
  it("builds a titled vector snapshot with its legend and chart background", () => {
    const source = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    source.setAttribute("width", "400");
    source.setAttribute("height", "200");
    source.setAttribute("viewBox", "0 0 400 200");
    const path = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path",
    );
    path.setAttribute("fill", "var(--chart-series-1)");
    source.append(path);
    document.body.append(source);

    const snapshot = createChartSnapshot(source, {
      title: "Retención por cohorte",
      backgroundColor: "rgb(255, 255, 255)",
      foregroundColor: "rgb(20, 43, 65)",
      fontFamily: "Geist, sans-serif",
      fontSize: "16px",
      fontWeight: "700",
      legend: [
        {
          label: "Oceanografía",
          value: "75 %",
          color: "rgb(7, 94, 102)",
        },
      ],
    });

    expect(snapshot.getAttribute("width")).toBe("1200");
    expect(snapshot.getAttribute("aria-label")).toBe(
      "Retención por cohorte",
    );
    expect(snapshot.querySelector("rect")?.getAttribute("fill")).toBe(
      "rgb(255, 255, 255)",
    );
    expect(snapshot.textContent).toContain("Retención por cohorte");
    expect(snapshot.textContent).toContain("Oceanografía");
    expect(snapshot.textContent).toContain("75 %");

    source.remove();
  });

  it("creates an exportable horizontal chart for department summaries", () => {
    const svg = createHorizontalBarChartSvg(
      [
        { label: "Biología Marina", value: 3 },
        { label: "Oceanografía", value: 1 },
      ],
      {
        backgroundColor: "rgb(255, 255, 255)",
        foregroundColor: "rgb(20, 43, 65)",
        fillColor: "rgb(7, 94, 102)",
        trackColor: "rgb(245, 248, 249)",
        fontFamily: "Geist, sans-serif",
      },
    );

    expect(svg.getAttribute("viewBox")).toBe("0 0 1200 240");
    expect(svg.querySelectorAll("text")).toHaveLength(4);
    expect(svg.querySelectorAll("rect")).toHaveLength(5);
    expect(svg.textContent).toContain("Biología Marina");
    expect(svg.textContent).toContain("Oceanografía");
  });

  it("exports a single-category summary without a comparative bar", () => {
    const svg = createCategorySummaryChartSvg(
      "Sin asignar",
      "67",
      "No hay otras categorías para comparar.",
      {
        backgroundColor: "rgb(255, 255, 255)",
        foregroundColor: "rgb(20, 43, 65)",
        fontFamily: "Geist, sans-serif",
      },
    );

    expect(svg.getAttribute("viewBox")).toBe("0 0 1200 260");
    expect(svg.querySelectorAll("rect")).toHaveLength(1);
    expect(svg.textContent).toContain("Sin asignar");
    expect(svg.textContent).toContain("67");
    expect(svg.textContent).toContain("No hay otras categorías para comparar.");
  });

  it("downloads the chart as a vector SVG image", async () => {
    const source = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    source.setAttribute("width", "400");
    source.setAttribute("height", "200");
    source.setAttribute("viewBox", "0 0 400 200");

    await downloadChartImage(source, {
      title: "Retención por cohorte",
      format: "svg",
      backgroundColor: "rgb(255, 255, 255)",
      foregroundColor: "rgb(20, 43, 65)",
      fontFamily: "Geist, sans-serif",
      fontSize: "16px",
      fontWeight: "700",
    });

    expect(vi.mocked(downloadBlob)).toHaveBeenCalledOnce();
    expect(vi.mocked(downloadBlob)).toHaveBeenCalledWith(
      "retencion-por-cohorte.svg",
      expect.objectContaining({ type: "image/svg+xml;charset=utf-8" }),
    );
  });
});
