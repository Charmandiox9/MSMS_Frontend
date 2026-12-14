import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderAs } from "@/test/render";
import { installFakeApi, ok, fail } from "@/test/fake-api";
import { academicReportGraphql } from "@/test/academic-report-graphql";
import { downloadCsv } from "@/lib/csv";
import AcademicReports from "./AcademicReports";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("@/i18n/routing", () => ({ useRouter: () => router }));
vi.mock("@/lib/csv", async (original) => ({
  ...(await original<typeof import("@/lib/csv")>()),
  downloadCsv: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: { promise: vi.fn(), success: vi.fn(), error: vi.fn() },
}));
beforeEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
      "POST /graphql": academicReportGraphql(
        () => ({ columns: ["name"], rows }),
        [{ id: "semester", name: "2026-2" }],
      ),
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
        api.calls("POST /graphql").some(({ body }) => {
          const payload = body as {
            operationName?: string;
            variables?: {
              filters?: { semesterId?: string; search?: string };
            };
          };
          const filters = payload.variables?.filters;
          return (
            payload.operationName === "AcademicReport" &&
            filters?.semesterId === "semester" &&
            filters.search === "Ayudante"
          );
        }),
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
      "POST /graphql": fail(500, "error"),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_PROCESS_ANALYST"]);
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeDefined();
  });
  it("requests repository report pages from the backend", async () => {
    const api = installFakeApi({
      "POST /graphql": academicReportGraphql((filters) => {
        const page = filters.page ?? 1;
        return {
          columns: ["title"],
          rows: [{ title: `Proyecto página ${page}` }],
          totalRows: 45,
          page,
          pageSize: 20,
        };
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
      api.calls("POST /graphql").some(({ body }) => {
        const payload = body as {
          operationName?: string;
          variables?: {
            filters?: { dataset?: string; page?: number; pageSize?: number };
          };
        };
        const filters = payload.variables?.filters;
        return (
          payload.operationName === "AcademicReport" &&
          filters?.dataset === "projects" &&
          filters.page === 2 &&
          filters.pageSize === 20
        );
      }),
    ).toBe(true);
  });
  it("shows transparent cohort indicators using the admission year filter", async () => {
    const api = installFakeApi({
      "POST /graphql": academicReportGraphql((filters) =>
        filters.dataset === "pduIndicators"
          ? {
              columns: ["career", "graduationRatePercent"],
              rows: [{ career: "Oceanografía", graduationRatePercent: 50 }],
            }
          : { columns: ["name"], rows: [{ name: "Ayudante" }] },
      ),
    });
    renderAs(<AcademicReports />, ["ACADEMIC_PROCESS_ANALYST"]);

    fireEvent.change(screen.getByLabelText("Datos"), {
      target: { value: "pduIndicators" },
    });

    expect(await screen.findByText("Oceanografía")).toBeDefined();
    expect(
      screen.getByRole("heading", { name: "Análisis PDU por cohortes" }),
    ).toBeDefined();
    expect(screen.queryByLabelText("Semestre")).toBeNull();
    expect(screen.getByLabelText("Año de admisión")).toBeDefined();
    expect(
      api.calls("POST /graphql").some(({ body }) => {
        const payload = body as {
          operationName?: string;
          variables?: { filters?: { dataset?: string } };
        };
        const filters = payload.variables?.filters;
        return (
          payload.operationName === "AcademicReport" &&
          filters?.dataset === "pduIndicators"
        );
      }),
    ).toBe(true);
  });
});
