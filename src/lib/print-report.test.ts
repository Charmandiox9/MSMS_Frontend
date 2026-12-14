import { describe, expect, it } from "vitest";
import { renderPrintableReport } from "./print-report";

describe("renderPrintableReport", () => {
  it("renders translated headers and values as escaped table text", () => {
    const document = window.document.implementation.createHTMLDocument();

    renderPrintableReport(
      document,
      "Reporte <académico>",
      ["Carrera", "Indicador"],
      [["Oceanografía", "<script>alert(1)</script>"]],
    );

    expect(document.title).toBe("Reporte <académico>");
    expect(document.querySelectorAll("thead th")).toHaveLength(2);
    expect(document.querySelector("tbody td:last-child")?.textContent).toBe(
      "<script>alert(1)</script>",
    );
    expect(document.querySelector("tbody script")).toBeNull();
  });

  it("includes preliminary context and methodology before the data table", () => {
    const document = window.document.implementation.createHTMLDocument();

    renderPrintableReport(
      document,
      "Informe preliminar PDU",
      ["Carrera", "Titulación (%)"],
      [["Oceanografía", "50"]],
      {
        summary: "Datos descriptivos para revisión.",
        metadata: ["Período: 2024", "Generado el 7 de diciembre"],
        sections: [
          {
            title: "Criterios de cálculo",
            paragraphs: ["Titulados vinculados dividido por admitidos."],
          },
        ],
      },
    );

    expect(document.querySelector("main > header h1")?.textContent).toBe(
      "Informe preliminar PDU",
    );
    expect(document.querySelectorAll("main > header .report-metadata")).toHaveLength(2);
    expect(document.querySelector("main > section h2")?.textContent).toBe(
      "Criterios de cálculo",
    );
    expect(document.querySelector("tbody td:last-child")?.textContent).toBe(
      "50",
    );
    expect(document.body.textContent).toContain(
      "Datos descriptivos para revisión.",
    );
  });
});
