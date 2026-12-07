import { describe, expect, it } from "vitest";
import {
  renderPrintablePduReport,
  type PduReportDocumentOptions,
} from "./pdu-report-document";

function reportOptions(): PduReportDocumentOptions {
  return {
    locale: "es",
    copy: {
      platformDescriptor: "Maritime Management System",
      eyebrow: "Análisis académico · PDU",
      title: "Informe preliminar PDU",
      subtitle: "Indicadores por cohortes.",
      summary: "Datos descriptivos.",
      facultyLogoPlaceholder: "Espacio para logotipo de facultad",
      careerLogosLabel: "Identidad de carreras",
      careerLogosPlaceholder: "Logos por configurar",
      scopeNote: "Cobertura parcial.",
      metricsHeading: "Resumen ejecutivo",
      admittedMetric: "Estudiantes admitidos",
      retentionMetric: "Retención con seguimiento",
      graduationMetric: "Titulación registrada",
      curriculumMetric: "Dentro de duración curricular",
      chartsHeading: "Indicadores por período de admisión",
      admittedChartTitle: "Estudiantes admitidos por período",
      admittedSeries: "Estudiantes admitidos",
      retentionChartTitle: "Retención al año siguiente",
      retentionSeries: "Retención",
      retentionUnavailable: "Sin datos de seguimiento.",
      graduationChartTitle: "Titulación registrada y duración curricular",
      graduationSeries: "Titulación registrada",
      curriculumSeries: "Dentro de la duración curricular",
      dataHeading: "Detalle de cohortes",
      dataDescription: "Detalle por carrera y cohorte.",
      methodologyTitle: "Criterios de cálculo",
      methodologyParagraphs: ["Cohortes agrupadas por período."],
      limitationsTitle: "Alcance y limitaciones",
      limitationParagraphs: ["Cobertura parcial."],
      empty: "Sin datos.",
    },
    metadata: ["Período: todos", "Generado el 7 de diciembre"],
    metrics: [
      { label: "Estudiantes admitidos", value: "12" },
      { label: "Retención", value: "70 %" },
      { label: "Titulación", value: "25 %" },
      { label: "Duración curricular", value: "50 %" },
    ],
    cohorts: [
      {
        period: "2024-1",
        admittedStudents: 12,
        retentionPercent: 70,
        graduationPercent: 25,
        curriculumDurationPercent: 50,
      },
    ],
    outcomeTable: {
      title: "Admisión, retención y titulación",
      headers: ["Carrera", "Cohorte"],
      rows: [["Oceanografía", "2024-1"]],
    },
    curriculumTable: {
      title: "Duración curricular y datos de respaldo",
      headers: ["Carrera", "Cohorte"],
      rows: [["Oceanografía", "2024-1"]],
    },
    careerLogos: [],
  };
}

describe("renderPrintablePduReport", () => {
  it("renders a standalone branded report with vector charts and cohort tables", () => {
    const document = window.document.implementation.createHTMLDocument();

    renderPrintablePduReport(document, reportOptions());

    expect(document.title).toBe("Informe preliminar PDU");
    expect(document.documentElement.lang).toBe("es");
    expect(document.querySelector(".report-wordmark-name")?.textContent).toBe(
      "MARSYS",
    );
    expect(document.querySelectorAll(".report-metric")).toHaveLength(4);
    expect(document.querySelectorAll("svg.report-chart")).toHaveLength(3);
    expect(document.querySelectorAll(".report-table")).toHaveLength(2);
    expect(document.querySelector(".report-methodology")?.textContent).toContain(
      "Criterios de cálculo",
    );
  });

  it("shows retention as unavailable and accepts configured institutional logos", () => {
    const document = window.document.implementation.createHTMLDocument();
    const options = reportOptions();
    options.cohorts[0].retentionPercent = null;
    options.facultyLogo = {
      src: "/branding/faculty.svg",
      alt: "Facultad de Ciencias del Mar",
    };
    options.careerLogos = [
      {
        careerName: "Oceanografía",
        src: "/branding/careers/oceanografia.svg",
        alt: "Carrera de Oceanografía",
      },
    ];

    renderPrintablePduReport(document, options);

    expect(document.body.textContent).toContain("Sin datos de seguimiento.");
    expect(document.querySelectorAll("svg.report-chart")).toHaveLength(2);
    expect(
      document.querySelector('img[alt="Facultad de Ciencias del Mar"]')?.getAttribute("src"),
    ).toBe("/branding/faculty.svg");
    expect(
      document.querySelector('img[alt="Carrera de Oceanografía"]')?.getAttribute("src"),
    ).toBe("/branding/careers/oceanografia.svg");
  });

  it("inserts report data as text instead of interpreting it as markup", () => {
    const document = window.document.implementation.createHTMLDocument();
    const options = reportOptions();
    options.outcomeTable.rows = [["<script>alert(1)</script>", "2024-1"]];

    renderPrintablePduReport(document, options);

    expect(document.querySelector(".report-table script")).toBeNull();
    expect(document.querySelector(".report-table td")?.textContent).toBe(
      "<script>alert(1)</script>",
    );
  });
});
