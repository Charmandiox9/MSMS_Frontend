import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderAs } from "@/test/render";
import { installFakeApi, ok, fail } from "@/test/fake-api";
import { downloadCsv } from "@/lib/csv";
import AcademicReports from "./AcademicReports";

vi.mock("@/lib/csv", async (original) => ({
  ...(await original<typeof import("@/lib/csv")>()),
  downloadCsv: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { promise: vi.fn(), success: vi.fn(), error: vi.fn() },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
describe("Academic reports", () => {
  it("allows the analyst to query and export every matching row across pages", async () => {
    const createObjectURLMock = vi.fn().mockReturnValue("blob:test");
    window.URL.createObjectURL = createObjectURLMock;
    window.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const rows = Array.from({ length: 25 }, (_, index) => ({
      name: `Ayudante ${index}`,
    }));
    const api = installFakeApi({
      "GET /academic/semesters": ok([{ id: "semester", name: "2026-2" }]),
      "GET /academic/reports": ok({ columns: ["name"], rows }),
      "GET /academic/reports/export": ok({ columns: ["name"], rows }),
      "GET /academic/reports/export.xlsx": () => ({
        body: "workbook",
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_PROCESS_ANALYST"]);
    expect(await screen.findByText("Ayudante 0")).toBeDefined();
    expect(screen.getByRole("button", { name: "Guardar PDF" })).toBeDefined();
    expect(screen.queryByText("Ayudante 24")).toBeNull();
    fireEvent.change(screen.getByLabelText("Semestre"), {
      target: { value: "semester" },
    });
    fireEvent.change(screen.getByLabelText("Buscar en los datos"), {
      target: { value: "Ayudante" },
    });
    await waitFor(() =>
      expect(
        api.requests.some(
          (request) =>
            request.query.get("semesterId") === "semester" &&
            request.query.get("search") === "Ayudante",
        ),
      ).toBe(true),
    );
    await waitFor(() =>
      expect(
        (
          screen.getByRole("button", {
            name: "Exportar CSV",
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(false),
    );
    fireEvent.click(screen.getByRole("button", { name: "Exportar CSV" }));
    await waitFor(() => expect(downloadCsv).toHaveBeenCalled());
    expect(vi.mocked(downloadCsv).mock.calls[0][1]).toContain("Ayudante 24");
    expect(
      api.requests
        .find((request) => request.path === "/academic/reports/export")
        ?.query.get("semesterId"),
    ).toBe("semester");
    fireEvent.click(screen.getByRole("button", { name: "Exportar Excel" }));
    await waitFor(() => expect(createObjectURLMock).toHaveBeenCalledTimes(1));
    const excelRequest = api.requests.find(
      (request) => request.path === "/academic/reports/export.xlsx",
    );
    expect(excelRequest?.query.get("semesterId")).toBe("semester");
    expect(excelRequest?.query.get("labels")).toBe('["Nombre"]');
    expect(createObjectURLMock.mock.calls[0][0]).toMatchObject({
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  });
  it("shows a retry action on server failure", async () => {
    installFakeApi({
      "GET /academic/semesters": ok([]),
      "GET /academic/reports": fail(500, "error"),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_PROCESS_ANALYST"]);
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeDefined();
  });
  it("requests repository report pages from the backend", async () => {
    const api = installFakeApi({
      "GET /academic/semesters": ok([]),
      "GET /academic/reports": ({ query }) => ({
        body: {
          columns: ["title"],
          rows: [{ title: `Proyecto página ${query.get("page")}` }],
          totalRows: 45,
          page: Number(query.get("page")),
          pageSize: 20,
        },
      }),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_PROCESS_ANALYST"]);
    fireEvent.change(screen.getByLabelText("Datos"), {
      target: { value: "projects" },
    });
    expect(await screen.findByText("Proyecto página 1")).toBeDefined();
    expect(screen.getByText("Página 1 de 3 · 45 registros")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(await screen.findByText("Proyecto página 2")).toBeDefined();
    expect(
      api.requests.some(
        (request) =>
          request.path === "/academic/reports" &&
          request.query.get("dataset") === "projects" &&
          request.query.get("page") === "2" &&
          request.query.get("pageSize") === "20",
      ),
    ).toBe(true);
  });
  it("shows transparent cohort indicators using the admission year filter", async () => {
    const api = installFakeApi({
      "GET /academic/semesters": ok([]),
      "GET /academic/reports": ({ query }) => ({
        body:
          query.get("dataset") === "pduIndicators"
            ? {
                columns: ["career", "graduationRatePercent"],
                rows: [{ career: "Oceanografía", graduationRatePercent: 50 }],
              }
            : { columns: ["name"], rows: [{ name: "Ayudante" }] },
      }),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_PROCESS_ANALYST"]);

    fireEvent.change(screen.getByLabelText("Datos"), {
      target: { value: "pduIndicators" },
    });

    expect(await screen.findByText("Oceanografía")).toBeDefined();
    expect(screen.getByText(/indicadores descriptivos calculados/i)).toBeDefined();
    expect(screen.queryByLabelText("Semestre")).toBeNull();
    expect(
      api.requests.some(
        (request) =>
          request.path === "/academic/reports" &&
          request.query.get("dataset") === "pduIndicators",
      ),
    ).toBe(true);
  });
  it("prepares a preliminary PDU PDF with methodology and current data", async () => {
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
                columns: ["career", "graduationRatePercent"],
                rows: [{ career: "Oceanografía", graduationRatePercent: 50 }],
              }
            : { columns: ["name"], rows: [{ name: "Ayudante" }] },
      }),
      "GET /academic/reports/export": ok({
        columns: ["career", "graduationRatePercent"],
        rows: [{ career: "Oceanografía", graduationRatePercent: 50 }],
      }),
    });
    renderAs(
      <AcademicReports initialDataset="pduIndicators" />,
      ["ACADEMIC_PROCESS_ANALYST"],
    );
    expect(await screen.findByText("Oceanografía")).toBeDefined();
    fireEvent.click(
      screen.getByRole("button", { name: "Imprimir / guardar informe PDU" }),
    );
    await waitFor(() =>
      expect(api.requests.some((request) => request.path.endsWith("/export"))).toBe(
        true,
      ),
    );
    expect(printableDocument.title).toBe(
      "Informe preliminar de indicadores PDU",
    );
    expect(printableDocument.body.textContent).toContain("Criterios de cálculo");
    expect(printableDocument.body.textContent).toContain(
      "no representa una meta oficial PDU",
    );
    expect(printableDocument.querySelector("tbody td")?.textContent).toBe(
      "Oceanografía",
    );
    expect(printWindow.print).toHaveBeenCalledOnce();
  });
  it("allows the academic secretary to view reports", async () => {
    const api = installFakeApi({
      "GET /academic/semesters": ok([]),
      "GET /academic/reports": ok({
        columns: ["name"],
        rows: [{ name: "Ana" }],
      }),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_SECRETARY"]);
    expect(await screen.findByText("Ana")).toBeDefined();
    expect(api.calls('GET /academic/reports')[0].operationName).toBe('AcademicReport');
    expect(
      api.requests.some((request) => request.path === "/academic/reports"),
    ).toBe(true);
  });
});
