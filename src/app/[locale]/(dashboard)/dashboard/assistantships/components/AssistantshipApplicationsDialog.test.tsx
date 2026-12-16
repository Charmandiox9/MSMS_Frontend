import * as csv from "@/lib/csv";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";
import { afterEach, expect, it, vi } from "vitest";
import { installFakeApi, ok } from "@/test/fake-api";
import { renderAs } from "@/test/render";
import AssistantshipApplicationsDialog from "./AssistantshipApplicationsDialog";
import { applicationEndpoint, type ApplicationDetail } from "../applications";

vi.mock("sonner", () => ({ toast: { promise: vi.fn(), loading: vi.fn(), success: vi.fn(), error: vi.fn() } }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const application: ApplicationDetail = {
  id: "app-1",
  name: "Persona de prueba",
  studentEmail: "student@example.test",
  submittedAt: "2026-11-19T12:00:00.000Z",
  status: "PENDING",
  studentId: "student-1",
  student: {
    id: "student-1",
    name: "Ficha existente",
    email: "student@example.test",
    career: null,
  },
  assistantshipId: null,
  semesterId: "sem-1",
  teachingAssignmentId: "assignment-1",
  selectionTeacherId: null,
  assignment: {
    id: "assignment-1",
    semesterId: "sem-1",
    courseName: "Oceanografía",
    nrc: "12345",
    teacherName: "Docente de prueba",
  },
  rut: "12.345.678-5",
  phone: "+56 9 1234 5678",
  submittedCareer: "Programa de prueba",
  address: "Dirección ficticia",
  subject: "Oceanografía",
  motivation: "Acompañar a estudiantes nuevos.",
  ppa: "5,80",
  inductionCertificateUrl: null,
  reviewedAt: null,
  reviewNote: null,
  notification: "NOT_REQUESTED",
};

it("exports all pages including unlinked applications without private details", async () => {
  const download = vi.spyOn(csv, "downloadCsv").mockImplementation(() => undefined);
  installFakeApi({
    [`GET ${applicationEndpoint}`]: ({ query }) => ({ body: query.get("page") === "1"
      ? { items: [application], hasMore: true }
      : { items: [{ ...application, id: "2", name: "=Ana", assignment: null }], hasMore: false } }),
  });
  renderAs(<AssistantshipApplicationsDialog semesters={[]} canComplete onClose={vi.fn()} onComplete={vi.fn()} />);
  await screen.findByText(/NRC 12345/);
  fireEvent.click(screen.getByRole("button", { name: "Descargar CSV" }));
  await waitFor(() => expect(download).toHaveBeenCalledOnce());
  const content = download.mock.calls[0][1];
  expect(content).toContain("12345");
  expect(content).toContain("'=Ana");
  expect(content).not.toContain(application.studentEmail);
  download.mockRestore();
});

it("prints every page of the selected status as text without private fields", async () => {
  const doc = document.implementation.createHTMLDocument();
  const print = vi.fn();
  const tab = { document: doc, print, focus: vi.fn(), close: vi.fn(), opener: window };
  vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
  const api = installFakeApi({
    [`GET ${applicationEndpoint}`]: ({ query }) => ({ body: query.get("page") === "1"
      ? { items: [application], hasMore: true }
      : { items: [{ ...application, id: "2", name: "<b>Ana</b>", assignment: null }], hasMore: false } }),
  });
  renderAs(<AssistantshipApplicationsDialog semesters={[]} canComplete onClose={vi.fn()} onComplete={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Estado de la postulación"), { target: { value: "REJECTED" } });
  await screen.findByText(/NRC 12345/);
  fireEvent.click(screen.getByRole("button", { name: "Imprimir o guardar PDF" }));
  await waitFor(() => expect(print).toHaveBeenCalledOnce());
  expect(api.calls(`GET ${applicationEndpoint}`).slice(-2).map(call => call.query.get("status"))).toEqual(["REJECTED", "REJECTED"]);
  expect(tab.opener).toBeNull();
  expect(doc.querySelectorAll("tbody tr")).toHaveLength(2);
  expect(doc.body.textContent).toContain("Rechazadas");
  expect(doc.body.textContent).toContain("<b>Ana</b>");
  expect(doc.querySelector("b")).toBeNull();
  expect(doc.body.textContent).not.toContain(application.studentEmail);
});

it.each([
  {
    decision: "APPROVED",
    message: "Pendiente de completar horario",
  },
  { decision: "REJECTED", message: "Rechazada" },
] as const)(
  "reviews the submitted details and decides $decision",
  async ({ decision, message }) => {
    const reviewed = {
      ...application,
      inductionCertificateUrl: decision === "APPROVED"
        ? "https://drive.google.com/file/d/file_id/view"
        : null,
    };
    const saved = {
      ...reviewed,
      status: decision,
    };
    const api = installFakeApi({
      [`GET ${applicationEndpoint}`]: ok({
        items: [application],
        hasMore: false,
      }),
      [`GET ${applicationEndpoint}/app-1`]: ok(reviewed),
      [`PATCH ${applicationEndpoint}/app-1/decision`]: ok(saved),
    });
    const onComplete = vi.fn();
    renderAs(
      <MockedProvider>
        <AssistantshipApplicationsDialog
          onClose={vi.fn()}
          onComplete={onComplete}
          semesters={[]}
          canComplete
        />
      </MockedProvider>,
      ["TEACHING_SUPPORT_COORDINATOR"],
    );
    fireEvent.click(
      await screen.findByRole("button", { name: /Persona de prueba/ }),
    );

    expect(await screen.findByText("Dirección ficticia")).toBeDefined();
    expect(screen.getByText("5,80")).toBeDefined();
    if (reviewed.inductionCertificateUrl) {
      const certificate = screen.getByRole("link", { name: /Ver certificado en Drive/ });
      expect(certificate.getAttribute("href")).toBe(reviewed.inductionCertificateUrl);
      expect(certificate.getAttribute("target")).toBe("_blank");
    } else {
      expect(screen.getByText("Sin certificado adjunto")).toBeDefined();
    }
    expect(
      screen
        .getByRole("link", { name: "Ver ficha y avance curricular" })
        .getAttribute("href"),
    ).toContain("/dashboard/students/student-1/progress");
    fireEvent.change(screen.getByLabelText("Decisión"), {
      target: { value: decision },
    });
    expect(screen.queryByRole("checkbox", { name: /notificar/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Guardar decisión" }));

    if (decision === "REJECTED") {
      expect(
        await screen.findByText(
          "Confirma el rechazo de esta postulación. La decisión quedará registrada y no podrá editarse desde esta ventana.",
        ),
      ).toBeDefined();
      expect(
        api.calls(`PATCH ${applicationEndpoint}/app-1/decision`),
      ).toHaveLength(0);
      fireEvent.click(
        screen.getByRole("button", { name: "Confirmar rechazo" }),
      );
    }

    expect(await screen.findByText(new RegExp(message))).toBeDefined();
    expect(
      api.calls(`PATCH ${applicationEndpoint}/app-1/decision`)[0].body,
    ).toEqual({ status: decision, reviewNote: "" });
    if (decision === "APPROVED") {
      fireEvent.click(
        screen.getByRole("button", { name: "Completar ayudantía" }),
      );
      expect(onComplete).toHaveBeenCalledWith(saved);
    } else {
      expect(
        screen.queryByRole("button", { name: "Completar ayudantía" }),
      ).toBeNull();
      expect(screen.queryByRole("button", { name: "Revisar carga y correo" })).toBeNull();
    }
  },
);
