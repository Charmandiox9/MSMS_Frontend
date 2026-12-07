import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderAs } from "@/test/render";
import { installFakeApi, ok, fail } from "@/test/fake-api";
import AcademicCharts from "./AcademicCharts";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("@/i18n/routing", () => ({ useRouter: () => router }));

afterEach(() => vi.unstubAllGlobals());
beforeEach(() => {
  localStorage.clear();
  router.push.mockClear();
});

describe("Academic charts", () => {
  it("bloquea coordinación sin consultar la API", async () => {
    const api = installFakeApi();
    renderAs(<AcademicCharts />, ["TEACHING_SUPPORT_COORDINATOR"]);
    await screen.findByRole("alert");
    expect(api.requests).toHaveLength(0);
  });
  it("permite reintentar una consulta GraphQL fallida y cargar indicadores vacíos", async () => {
    const api = installFakeApi({ "POST /graphql": fail(500, "error") });
    renderAs(<AcademicCharts />, ["ACADEMIC_PROCESS_ANALYST"]);
    await waitFor(() => expect(api.calls("POST /graphql")).toHaveLength(2));
    await screen.findByRole("alert");
    api.on(
      "POST /graphql",
      ok({
        data: {
          academicCharts: {
            projectsByDepartment: [],
            publicationsByDepartment: [],
            projects: { columns: [], rows: [], totalRows: 0 },
            researchByYear: [],
            outputs: [],
            hourlyByComponent: [],
            semesters: [],
          },
        },
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await screen.findByText("Proyectos por estado");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(api.calls("POST /graphql")).toHaveLength(3);
  });
  it("recovers automatically when the first chart request fails transiently", async () => {
    let calls = 0;
    const api = installFakeApi({
      "POST /graphql": () => {
        calls += 1;
        if (calls === 1) {
          return { status: 503, body: { message: "warming up" } };
        }
        return {
          body: {
            data: {
              academicCharts: {
                projectsByDepartment: [],
                publicationsByDepartment: [],
                projects: { columns: [], rows: [], totalRows: 0 },
                researchByYear: [{ label: "2026", value: "1" }],
                outputs: [],
                hourlyByComponent: [],
                semesters: [],
              },
            },
          },
        };
      },
    });
    renderAs(<AcademicCharts />, ["ACADEMIC_PROCESS_ANALYST"]);

    expect(await screen.findByText("Proyectos por estado")).toBeDefined();
    await waitFor(() => expect(api.calls("POST /graphql")).toHaveLength(2));
    expect(screen.queryByRole("alert")).toBeNull();
  });
  it("explains and exports a single unassigned department value without drawing a full-width comparison bar", async () => {
    installFakeApi({
      "POST /graphql": ok({
        data: {
          academicCharts: {
            projectsByDepartment: [{ label: "", value: "67" }],
            publicationsByDepartment: [],
            projects: { columns: [], rows: [], totalRows: 0 },
            researchByYear: [],
            outputs: [],
            hourlyByComponent: [],
            semesters: [],
          },
        },
      }),
    });
    renderAs(<AcademicCharts />, ["ACADEMIC_PROCESS_ANALYST"]);

    expect(await screen.findByText("Sin asignar")).toBeDefined();
    expect(screen.getByText("67")).toBeDefined();
    expect(screen.getByText("No hay otras categorías para comparar.")).toBeDefined();
    expect(
      screen.getByRole("button", {
        name: "Descargar Cantidad de proyectos por departamento como PNG de alta resolución",
      }),
    ).toBeDefined();
  });
  it("mantiene los gráficos solicitados y muestra conteos por departamento sin presupuestos", async () => {
    const api = installFakeApi({
      "POST /graphql": ok({
        data: {
          academicCharts: {
            projects: {
              columns: ["status"],
              rows: [{ values: ["IN_PROGRESS"] }, { values: ["COMPLETED"] }],
              totalRows: 2,
            },
            projectsByDepartment: [
              { label: "Biología Marina", value: "1" },
              { label: "", value: "1" },
            ],
            publicationsByDepartment: [
              { label: "Biología Marina", value: "3" },
              { label: "", value: "2" },
            ],
            researchByYear: [{ label: "2026", value: "1" }],
            outputs: [{ kind: "ARTICLE", reportingYear: 2026, count: 1 }],
            hourlyByComponent: [{ label: "LECTURE", value: "30000", count: 1 }],
            semesters: [],
          },
        },
      }),
    });
    renderAs(<AcademicCharts />, ["ACADEMIC_SECRETARY"]);
    await screen.findByText("Proyectos por estado");
    expect(screen.queryByText("Presupuesto registrado por moneda")).toBeNull();
    expect(
      screen.getByText("Cantidad de proyectos por departamento"),
    ).toBeDefined();
    expect(
      screen.getByText("Cantidad de publicaciones por departamento"),
    ).toBeDefined();
    expect(screen.getAllByText("Sin asignar")).toHaveLength(2);
    expect(screen.getByText("Pagos PH estimados por componente")).toBeDefined();
    expect(
      screen.getByRole("button", {
        name: "Descargar Proyectos por estado como PNG de alta resolución",
      }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Informe preliminar PDU" })).toBeDefined();
    expect(screen.getByRole("option", { name: "2026" })).toBeDefined();
    fireEvent.change(screen.getByLabelText("Año"), {
      target: { value: "2026" },
    });
    await waitFor(() => {
      const body = api.calls("POST /graphql").at(-1)?.body as {
        variables: { filters: { reportingYear?: number } };
      };
      expect(body.variables.filters.reportingYear).toBe(2026);
    });
    fireEvent.click(screen.getByRole("button", { name: "Informe preliminar PDU" }));
    expect(router.push).toHaveBeenCalledWith(
      "/dashboard/reports?dataset=pduIndicators",
    );
    expect(
      screen.getByRole("button", {
        name: "Descargar Cantidad de proyectos por departamento como SVG vectorial",
      }),
    ).toBeDefined();
    fireEvent.change(screen.getByLabelText("Proyectos desde"), {
      target: { value: "2025-03-01" },
    });
    fireEvent.change(screen.getByLabelText("Proyectos hasta"), {
      target: { value: "2025-09-30" },
    });
    await waitFor(() => {
      const body = api.calls("POST /graphql").at(-1)?.body as {
        variables: { filters: { startsOn?: string; endsOn?: string } };
      };
      expect(body.variables.filters).toMatchObject({
        startsOn: "2025-03-01",
        endsOn: "2025-09-30",
      });
    });
    expect(api.calls("GET /academic/reports")).toHaveLength(0);
  });
});
