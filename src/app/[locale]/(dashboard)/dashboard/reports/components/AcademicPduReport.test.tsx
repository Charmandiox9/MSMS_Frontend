import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderAs } from "@/test/render";
import { installFakeApi, ok } from "@/test/fake-api";
import AcademicReports from "./AcademicReports";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("@/i18n/routing", () => ({ useRouter: () => router }));
vi.mock("sonner", () => ({
  toast: { promise: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("PDU report export", () => {
  it("prepares the preliminary PDF with methodology and current cohort data", async () => {
    const printableDocument =
      window.document.implementation.createHTMLDocument();
    const printWindow = {
      document: printableDocument,
      opener: window,
      focus: vi.fn(),
      print: vi.fn(),
      close: vi.fn(),
    } as unknown as Window;
    vi.spyOn(window, "open").mockReturnValue(printWindow);
    const api = installFakeApi({
      "GET /academic/semesters": ok([]),
      "GET /academic/reports": ({ query }) => ({
        body:
          query.get("dataset") === "pduIndicators"
            ? {
                columns: [
                  "career",
                  "admissionPeriod",
                  "admittedStudents",
                  "retainedNextYearStudents",
                  "graduatedStudents",
                  "graduatesMeasuredForCurriculumDuration",
                  "graduatesWithinCurriculumDuration",
                ],
                rows: [
                  {
                    career: "Oceanografía",
                    admissionPeriod: "202410",
                    admittedStudents: 10,
                    retainedNextYearStudents: 7,
                    graduatedStudents: 3,
                    graduatesMeasuredForCurriculumDuration: 2,
                    graduatesWithinCurriculumDuration: 1,
                  },
                ],
              }
            : { columns: ["name"], rows: [{ name: "Ayudante" }] },
      }),
      "GET /academic/reports/export": ok({
        columns: [
          "career",
          "admissionPeriod",
          "admittedStudents",
          "retainedNextYearStudents",
          "graduatedStudents",
          "graduatesMeasuredForCurriculumDuration",
          "graduatesWithinCurriculumDuration",
        ],
        rows: [
          {
            career: "Oceanografía",
            admissionPeriod: "202410",
            admittedStudents: 10,
            retainedNextYearStudents: 7,
            graduatedStudents: 3,
            graduatesMeasuredForCurriculumDuration: 2,
            graduatesWithinCurriculumDuration: 1,
          },
        ],
      }),
    });

    renderAs(
      <AcademicReports initialDataset="pduIndicators" pduAnalysisOnly />,
      ["ACADEMIC_PROCESS_ANALYST"],
    );

    expect(await screen.findByText("Oceanografía")).toBeDefined();
    expect(
      screen.queryByRole("combobox", { name: "Datos" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Volver a gráficos" }),
    ).toBeDefined();
    expect(
      await screen.findByRole("heading", {
        name: "Indicadores por período de admisión",
      }),
    ).toBeDefined();
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar informe PDU como PDF" }),
    );
    await waitFor(() =>
      expect(
        api.requests.some((request) => request.path.endsWith("/export")),
      ).toBe(true),
    );
    await waitFor(() => expect(printWindow.print).toHaveBeenCalledOnce());
    expect(printableDocument.title).toBe(
      "Informe preliminar de indicadores PDU",
    );
    expect(
      printableDocument.querySelector(".report-wordmark-name")?.textContent,
    ).toBe("MARSYS");
    expect(printableDocument.querySelectorAll(".report-metric")).toHaveLength(4);
    expect(printableDocument.querySelectorAll("svg.report-chart")).toHaveLength(3);
    expect(printableDocument.body.textContent).toContain("Criterios de cálculo");
    expect(printableDocument.body.textContent).toContain(
      "no representa una meta oficial PDU",
    );
    expect(printableDocument.querySelector("tbody td")?.textContent).toBe(
      "Oceanografía",
    );
    fireEvent.click(screen.getByRole("button", { name: "Volver a gráficos" }));
    expect(router.push).toHaveBeenCalledWith("/dashboard/charts");
  });
});
