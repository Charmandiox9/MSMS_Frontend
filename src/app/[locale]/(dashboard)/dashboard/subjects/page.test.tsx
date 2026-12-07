import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SubjectsPage from "./page";
import { renderAs } from "@/test/render";
import { fail, installFakeApi, ok } from "@/test/fake-api";
import { mockFileReaderBase64 } from "@/test/mock-file-reader";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), promise: vi.fn() },
}));
vi.mock("@/i18n/routing", () => ({
  Link: ({ children, ...props }: ComponentProps<"a">) => (
    <a {...props}>{children}</a>
  ),
}));

const COURSES = [
  {
    id: "c-1",
    nrc: "10001",
    day: "Lunes",
    block: "A",
    course: {
      code: "ED",
      name: "Estructura de Datos",
      curriculumCourses: [
        {
          curriculumVersion: {
            career: { id: "career-1", code: "INF", name: "Ingeniería Civil en Computación" },
          },
        },
      ],
    },
    semester: { name: "2026-2" },
  },
  {
    id: "c-2",
    nrc: "10001",
    day: "Miércoles",
    block: "A",
    course: { code: "ED", name: "Estructura de Datos" },
    semester: { name: "2026-2" },
  },
  {
    id: "c-3",
    nrc: "10002",
    day: "Martes",
    block: "C",
    course: { code: "BM", name: "Biología Marina" },
    semester: { name: "2026-2" },
  },
];

const TEACHERS = [
  {
    id: "t-1",
    name: "Juan Pérez",
    email: "juan@ucn.cl",
    assignments: [{ nrc: "10001", teacherId: "t-1" }],
  },
];

describe("SubjectsPage (asignaturas y horarios)", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it.each([["TEACHING_SUPPORT_COORDINATOR"]] as const)(
    "bloquea la vista para %s",
    async (role) => {
      const api = installFakeApi();
      renderAs(<SubjectsPage />, [role]);

      expect(
        await screen.findByText("No tienes acceso a esta página."),
      ).toBeDefined();
      expect(api.requests).toHaveLength(0);
    },
  );

  it("permite al analista consultar horarios sin importar datos", async () => {
    installFakeApi({
      "GET /academic/courses": ok(COURSES),
      "GET /academic/teachers": ok({
        items: TEACHERS,
        total: TEACHERS.length,
        page: 1,
        pageSize: 100,
        totalPages: 1,
      }),
    });
    renderAs(<SubjectsPage />, ["ACADEMIC_PROCESS_ANALYST"]);
    expect(await screen.findByText("Estructura de Datos")).toBeDefined();
    expect(
      screen.queryByRole("button", { name: "Importar asignaturas" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
  });

  it("agrupa los horarios por NRC y asocia el profesor", async () => {
    installFakeApi({
      "GET /academic/courses": ok(COURSES),
      "GET /academic/teachers": ok({
        items: TEACHERS,
        total: TEACHERS.length,
        page: 1,
        pageSize: 100,
        totalPages: 1,
      }),
    });
    renderAs(<SubjectsPage />, ["ACADEMIC_SECRETARY"]);

    const structure = await screen.findByText("Estructura de Datos");
    expect(screen.getByText("Biología Marina")).toBeDefined();
    expect(screen.getByText("Página 1 de 1 · 2 asignaturas")).toBeDefined();
    const row =
      structure.closest("li") ?? structure.closest("tr") ?? document.body;
    expect(within(row as HTMLElement).getByText("Juan Pérez")).toBeDefined();
    expect(screen.getByText("Sin profesor asignado")).toBeDefined();
  });

  it("muestra la carrera cuya malla incluye la asignatura", async () => {
    installFakeApi({
      "GET /academic/courses": ok(COURSES),
      "GET /academic/teachers": ok({ items: [], total: 0, page: 1, pageSize: 100, totalPages: 0 }),
    });
    renderAs(<SubjectsPage />, ["ACADEMIC_SECRETARY"]);

    const subject = await screen.findByText("Estructura de Datos");
    expect(within(subject.closest("li")!).getByText("Ingeniería Civil en Computación")).toBeDefined();
  });

  it.each(["SYSTEM_ADMIN", "ACADEMIC_SECRETARY"] as const)(
    "abre el editor y actualiza el listado y calendario con las salas para %s",
    async (role) => {
      const changed = COURSES.map((course) =>
        course.nrc === "10001"
          ? {
              ...course,
              location: course.day === "Lunes" ? "Sala Norte" : "Sala Sur",
              course: { ...course.course, name: "Estructuras actualizadas" },
            }
          : course,
      );
      const api = installFakeApi({
        "GET /academic/courses": ok(COURSES),
        "GET /academic/teachers": ok({
          items: TEACHERS,
          total: TEACHERS.length,
          page: 1,
          pageSize: 100,
          totalPages: 1,
        }),
        "GET /academic/courses/options": ok({
          days: ["Lunes", "Miércoles"],
          blocks: [{ code: "A", startsAtMinute: 490, endsAtMinute: 580 }],
        }),
        "PATCH /academic/courses/10001": () => {
          api.on("GET /academic/courses", ok(changed));
          return { body: { nrc: "10001" } };
        },
      });
      renderAs(<SubjectsPage />, [role]);
      const title = await screen.findByText("Estructura de Datos");
      fireEvent.click(
        within(title.closest("li")!).getByRole("button", { name: "Editar" }),
      );
      await screen.findAllByLabelText("Sala");
      fireEvent.change(screen.getByLabelText("Nombre de la asignatura"), {
        target: { value: "Estructuras actualizadas" },
      });
      fireEvent.change(screen.getAllByLabelText("Sala")[0], {
        target: { value: "Sala Norte" },
      });
      fireEvent.change(screen.getAllByLabelText("Sala")[1], {
        target: { value: "Sala Sur" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
      await screen.findByText("Estructuras actualizadas");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(api.calls("GET /academic/courses")).toHaveLength(2);
      fireEvent.click(
        screen.getByRole("button", { name: "Ver horario completo" }),
      );
      const modal = within(screen.getByRole("dialog"));
      expect(modal.getByText("Sala: Sala Norte")).toBeDefined();
      expect(modal.getByText("Sala: Sala Sur")).toBeDefined();
    },
  );

  it("filtra por día y búsqueda", async () => {
    installFakeApi({
      "GET /academic/courses": ok(COURSES),
      "GET /academic/teachers": ok({
        items: TEACHERS,
        total: TEACHERS.length,
        page: 1,
        pageSize: 100,
        totalPages: 1,
      }),
    });
    renderAs(<SubjectsPage />, ["ACADEMIC_SECRETARY"]);
    await screen.findByText("Estructura de Datos");

    fireEvent.change(screen.getByLabelText("Filtrar por día del horario"), {
      target: { value: "Martes" },
    });
    expect(screen.queryByText("Estructura de Datos")).toBeNull();
    expect(screen.getByText("Biología Marina")).toBeDefined();

    fireEvent.change(screen.getByLabelText("Filtrar por día del horario"), {
      target: { value: "" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Buscar por NRC o asignatura…"),
      { target: { value: "10001" } },
    );
    expect(screen.getByText("Estructura de Datos")).toBeDefined();
    expect(screen.queryByText("Biología Marina")).toBeNull();
  });

  it("importa el CSV de horarios y recarga", async () => {
    const api = installFakeApi({
      "GET /academic/courses": ok([]),
      "GET /academic/teachers": ok({
        items: [],
        total: 0,
        page: 1,
        pageSize: 100,
        totalPages: 0,
      }),
      "POST /academic/courses/import-csv": ok({ importedRows: 3 }),
    });
    renderAs(<SubjectsPage />, ["SYSTEM_ADMIN"]);
    await screen.findByText(
      "No hay asignaturas cargadas para el semestre activo.",
    );

    const csv = "nrc;asignatura;dia;bloque\n10001;Estructura de Datos;Lunes;A";
    fireEvent.click(screen.getByRole("button", { name: "Importar horarios" }));
    fireEvent.change(await screen.findByLabelText("Archivo CSV o Excel"), {
      target: { files: [new File([csv], "horarios.csv")] },
    });
    fireEvent.click(
      screen.getAllByRole("button", { name: "Importar horarios" }).at(-1)!,
    );

    await waitFor(() =>
      expect(api.calls("GET /academic/courses")).toHaveLength(2),
    );
    expect(api.calls("POST /academic/courses/import-csv")[0].body).toEqual({
      csv,
    });
  });

  it("importa Excel de horarios sin quitar el flujo CSV", async () => {
    const fileReader = mockFileReaderBase64("eA==");
    const api = installFakeApi({
      "GET /academic/courses": ok([]),
      "GET /academic/teachers": ok({
        items: [],
        total: 0,
        page: 1,
        pageSize: 100,
        totalPages: 0,
      }),
      "POST /academic/courses/import-xlsx": ok({ importedRows: 3 }),
    });
    renderAs(<SubjectsPage />, ["SYSTEM_ADMIN"]);
    await screen.findByText(
      "No hay asignaturas cargadas para el semestre activo.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Importar horarios" }));
    fireEvent.change(await screen.findByLabelText("Archivo CSV o Excel"), {
      target: { files: [new File(["contenido"], "horarios.xlsx")] },
    });
    fireEvent.click(
      screen.getAllByRole("button", { name: "Importar horarios" }).at(-1)!,
    );

    await waitFor(() =>
      expect(api.calls("POST /academic/courses/import-xlsx")).toHaveLength(1),
    );
    expect(api.calls("POST /academic/courses/import-xlsx")[0].body).toEqual({
      fileBase64: "eA==",
    });
    fileReader.mockRestore();
  });

  it.each([["SYSTEM_ADMIN"], ["ACADEMIC_SECRETARY"]] as const)(
    "muestra la ayudantía compacta con A y ayudante, sin profesor, para %s",
    async (role) => {
      installFakeApi({
        "GET /academic/courses": ok([
          ...COURSES,
          {
            ...COURSES[0],
            id: "helper-slot",
            kind: "ASSISTANTSHIP",
            block: "F",
            assistantshipNrc: "20001",
            assistant: { name: "María Ayudante", email: "helper@example.test" },
            location: "Sala 47",
            startsOn: "2026-08-24",
            endsOn: "2026-12-18",
          },
        ]),
        "GET /academic/teachers": ok({
          items: TEACHERS,
          total: TEACHERS.length,
          page: 1,
          pageSize: 100,
          totalPages: 1,
        }),
      });
      renderAs(<SubjectsPage />, [role]);
      await screen.findByText("Estructura de Datos");
      fireEvent.click(
        screen.getByRole("button", { name: "Ver horario completo" }),
      );
      const modal = screen.getByRole("dialog");
      const marker = within(modal).getByLabelText("Ayudantía");
      const card = marker.closest("article")!;
      expect(marker.textContent).toBe("A");
      expect(within(card).getByText("María Ayudante")).toBeDefined();
      expect(within(card).getByText("NRC 20001")).toBeDefined();
      expect(within(card).queryByText("Juan Pérez")).toBeNull();
      expect(within(card).getByText("Sala: Sala 47")).toBeDefined();
      const lecture = within(modal)
        .getAllByText("Juan Pérez")[0]
        .closest("article")!;
      expect(within(lecture).getByText("NRC 10001")).toBeDefined();
      expect(within(lecture).queryByLabelText("Ayudantía")).toBeNull();
    },
  );

  it("muestra el error del backend al importar", async () => {
    installFakeApi({
      "GET /academic/courses": ok([]),
      "GET /academic/teachers": ok({
        items: [],
        total: 0,
        page: 1,
        pageSize: 100,
        totalPages: 0,
      }),
      "POST /academic/courses/import-csv": fail(400, "Fila 3: bloque inválido"),
    });
    renderAs(<SubjectsPage />, ["SYSTEM_ADMIN"]);
    await screen.findByText(
      "No hay asignaturas cargadas para el semestre activo.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Importar horarios" }));
    fireEvent.change(await screen.findByLabelText("Archivo CSV o Excel"), {
      target: { files: [new File(["x"], "malo.csv")] },
    });
    fireEvent.click(
      screen.getAllByRole("button", { name: "Importar horarios" }).at(-1)!,
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudo importar el archivo.",
    );
  });
});
