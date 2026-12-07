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
});
