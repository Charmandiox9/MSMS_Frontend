import * as files from "@/lib/download";
import { MockedProvider } from "@apollo/client/testing/react";
import { ASSIGNMENTS } from "../graphql";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../../../../../../messages/es.json";
import * as csv from "@/lib/csv";
import { fail, installFakeApi, ok } from "@/test/fake-api";
import { renderAs } from "@/test/render";
import AssistantshipApplicantReport from "./AssistantshipApplicantReport";

const route = "GET /academic/assistantship-applications/report";
const labels = messages.AssistantshipApplications.report;
const semester = { id: "semester-1", name: "2026-2", isActive: true };
const assignment = {
  id: "load-a",
  courseName: "Biología Marina",
  nrc: "40312",
  teacherName: "Docente A",
};
const otherAssignment = { ...assignment, id: "load-b", teacherName: "Docente B" };
const applicant = { id: "app-a", name: "=1+1", submittedCareer: "Oceanografía", ppa: "5,7" };

function renderReport(search = true) {
  renderAs(<MockedProvider mocks={[{
    request: { query: ASSIGNMENTS, variables: { semesterId: semester.id } },
    result: { data: { assistantshipAssignments: [{ ...assignment, courseCode: "BIO" }] } },
  }]}><AssistantshipApplicantReport semesters={[semester]} onBack={vi.fn()} /></MockedProvider>);
  if (!search) return;
  fireEvent.change(screen.getByRole("textbox", { name: labels.nrc }), {
    target: { value: "40312" },
  });
  fireEvent.click(screen.getByRole("button", { name: labels.search }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AssistantshipApplicantReport", () => {
  it("uses the selected course NRC and teacher to download an Excel workbook", async () => {
    const api = installFakeApi({ [route]: ok({
      assignments: [assignment, otherAssignment],
      selectedAssignmentId: assignment.id,
      applicants: [applicant],
    }) });
    const download = vi.spyOn(files, "downloadBlob").mockImplementation(() => undefined);
    renderReport(false);
    const option = await screen.findByRole("option", { name: /Biología Marina.*40312.*Docente A/ });
    fireEvent.change(option.parentElement!, { target: { value: assignment.id } });
    expect(screen.getByRole("textbox", { name: labels.nrc })).toHaveProperty("value", assignment.nrc);
    fireEvent.click(screen.getByRole("button", { name: labels.search }));
    await screen.findByText(applicant.name, { selector: "th" });
    expect(api.calls(route)[0].query.get("assignmentId")).toBe(assignment.id);
    fireEvent.click(screen.getByRole("button", { name: labels.exportExcel }));
    await waitFor(() => expect(download).toHaveBeenCalledOnce(), { timeout: 5000 });
    const [filename, blob] = download.mock.calls[0];
    expect(filename).toMatch(/40312\.xlsx$/);
    expect(blob.size).toBeGreaterThan(1000);
  });

  it("asks for the exact assignment when a semester and NRC are shared, then exports only current pending applicants", async () => {
    const assignments = [assignment, otherAssignment];
    const api = installFakeApi({
      [route]: ({ query }) => {
        const selectedAssignmentId = query.get("assignmentId");
        return { body: {
          assignments,
          selectedAssignmentId,
          applicants: selectedAssignmentId === assignment.id ? [
            { ...applicant, rut: "identificador privado", studentEmail: "privado@example.test" },
          ] : [],
        } };
      },
    });
    const download = vi.spyOn(csv, "downloadCsv").mockImplementation(() => undefined);

    renderReport();

    const assignmentField = await screen.findByRole("combobox", { name: labels.assignment });
    expect(screen.getByRole("button", { name: labels.exportCsv })).toHaveProperty("disabled", true);
    fireEvent.change(assignmentField, { target: { value: assignment.id } });

    const exportButton = await screen.findByRole("button", { name: labels.exportCsv });
    await waitFor(() => expect(exportButton).toHaveProperty("disabled", false));
    fireEvent.click(exportButton);

    expect(api.calls(route).map(({ query }) => Object.fromEntries(query))).toEqual([
      { semesterId: semester.id, nrc: assignment.nrc, status: "PENDING" },
      { semesterId: semester.id, nrc: assignment.nrc, status: "PENDING", assignmentId: assignment.id },
    ]);
    await waitFor(() => expect(download).toHaveBeenCalledOnce());
    const [filename, content] = download.mock.calls[0];
    expect(filename).toMatch(/40312\.csv$/);
    expect(content.startsWith("\uFEFF")).toBe(true);
    expect(content).toContain(`"Docente A";"'=1+1";"Oceanografía";"5,7"`);
    expect(content).not.toContain("privado");

    fireEvent.change(assignmentField, { target: { value: otherAssignment.id } });
    expect(screen.getByRole("button", { name: labels.exportCsv })).toHaveProperty("disabled", true);
    await screen.findByText(labels.empty);
    expect(screen.queryByText(applicant.name)).toBeNull();
  });

  it("retries the same lookup and renders the print report as text in an isolated tab", async () => {
    const printableName = "<strong>Nombre con & y tilde</strong>";
    const api = installFakeApi({ [route]: fail(500, "Error de prueba") });
    const printable = document.implementation.createHTMLDocument();
    const print = vi.fn();
    const tab = { document: printable, focus: vi.fn(), print, close: vi.fn(), opener: window };
    vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);

    renderReport();

    const error = await screen.findByRole("alert");
    api.on(route, ok({
      assignments: [assignment],
      selectedAssignmentId: assignment.id,
      applicants: [{ ...applicant, name: printableName }],
    }));
    fireEvent.click(within(error).getByRole("button", { name: messages.AssistantshipApplications.retry }));
    fireEvent.click(await screen.findByRole("button", { name: labels.printPdf }));

    await waitFor(() => expect(print).toHaveBeenCalledOnce());
    expect(window.open).toHaveBeenCalledWith("about:blank", "_blank");
    expect(tab.opener).toBeNull();
    expect(printable.querySelector("tbody strong")).toBeNull();
    expect(printable.querySelector("tbody")?.textContent).toContain(printableName);
    expect(printable.body.textContent).toContain(labels.replyInstructions);
    expect(printable.body.textContent).toContain(assignment.teacherName);

    fireEvent.change(screen.getByRole("textbox", { name: labels.nrc }), {
      target: { value: "55000" },
    });
    expect(screen.queryByRole("button", { name: labels.printPdf })).toBeNull();
  });
});
