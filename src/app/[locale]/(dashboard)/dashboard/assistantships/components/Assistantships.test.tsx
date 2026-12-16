import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { MockedProvider } from "@apollo/client/testing/react";
import { GraphQLError } from "graphql";
import messages from "../../../../../../../messages/es.json";
import {
  ASSIGNMENTS,
  STUDENTS,
  CAREER_COURSES,
  HISTORY,
  OPTIONS,
  REGISTER,
  RESEND_SCHEDULE,
  UPDATE,
  TARIFFS,
  ASSISTANTSHIP_BUDGET,
  type Assistantship,
  type Filters,
} from "../graphql";
import { installFakeApi } from "@/test/fake-api";
import type { ApplicationDetail } from "../applications";
import { renderAs } from "@/test/render";
import AssistantshipsTable from "./AssistantshipsTable";
import AssistantshipsManager, { AssistantshipsWorkspace } from "./AssistantshipsManager";
import RegisterAssistantshipDialog from "./RegisterAssistantshipDialog";

const notifications = vi.hoisted(() => ({
  pending: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("sonner", () => ({
  toast: {
    success: (msg: string) => notifications.success(msg),
    error: (msg: string) => notifications.error(msg),
    promise: (
      promise: Promise<unknown>,
      options: {
        loading: string;
        success: string | ((value: unknown) => string);
        error: (error: unknown) => string;
      },
    ) => {
      notifications.pending(options.loading);
      void promise.then(
        (value) => notifications.success(typeof options.success === "function" ? options.success(value) : options.success),
        (error: unknown) => notifications.error(options.error(error)),
      );
      return 123;
    },
  },
}));
const semester = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "2026-2",
  startsOn: "2026-08-01",
  endsOn: "2026-12-31",
  isActive: true,
};
const item: Assistantship & { __typename: "AssistantshipView" } = {
  __typename: "AssistantshipView",
  id: "record",
  studentId: "student",
  courseId: "course",
  careerId: null,
  careerName: null,
  careerCurriculumVersionId: "curriculum",
  teachingAssignmentId: "assignment",
  assistantshipNrc: "20001",
  assistantName: "Ana Pérez",
  assistantEmail: "ana@example.test",
  studentCode: "123",
  courseName: "Biología marina",
  courseCode: "BIO101",
  nrc: "12345",
  teacherName: "Docente",
  semesterId: semester.id,
  semesterName: semester.name,
  approvedOn: "2026-07-01",
  startsOn: semester.startsOn,
  endsOn: semester.endsOn,
  weeklyHours: 4,
  tariffId: "tariff",
  tariffName: "Base",
  tariffRateClp: 10000,
  tariffBasis: "LEGACY_MONTHLY_WEEKLY_HOUR",
  tariffReferenceMonthlyHours: null,
  estimatedAmountClp: 204000,
  state: "ACTIVE",
  schedules: [],
};
const optionsMock = {
  request: { query: OPTIONS },
  result: {
    data: {
      assistantshipOptions: {
        careers: [
          {
            id: "career",
            name: "Biología Marina",
            isActive: true,
            curriculumVersions: [{ id: "curriculum", cohortYear: 2025 }],
          },
        ],
        semesters: [semester],
        teachers: [{ id: "teacher", name: "Docente" }],
        blocks: [
          { code: "A", startsAtMinute: 490, endsAtMinute: 580 },
          { code: "H", startsAtMinute: 1290, endsAtMinute: 1380 },
        ],
      },
    },
  },
  maxUsageCount: 20,
};
const tariffsMock = {
  request: { query: TARIFFS, variables: () => true },
  result: { data: { assistantshipTariffs: [{ id: "tariff", semesterId: semester.id, name: "Base", monthlyRateClp: 10000, basis: "LEGACY_MONTHLY_WEEKLY_HOUR", referenceMonthlyHours: null }] } },
  maxUsageCount: 30,
};
const budgetMock = {
  request: { query: ASSISTANTSHIP_BUDGET, variables: () => true },
  result: { data: { assistantshipBudgetSummary: {
    semesterId: semester.id, semesterName: semester.name, allocatedAmountClp: 500000,
    occupiedAmountClp: 204000, percentage: 40.8, assistantships: 1, unpricedCount: 0,
  } } },
  maxUsageCount: 30,
};
const studentMock = {
  request: { query: STUDENTS, variables: { search: "ana@example.test" } },
  result: {
    data: {
      assistantshipStudents: [
        {
          id: "student",
          name: "Ana Pérez",
          email: "ana@example.test",
          rut: "123456789",
          careerId: "career",
          careerName: "Biología Marina",
          careerCurriculumVersionId: "curriculum",
        },
      ],
    },
  },
  maxUsageCount: 20,
};
const assignmentsMock = {
  request: { query: ASSIGNMENTS, variables: { semesterId: semester.id } },
  result: {
    data: {
      assistantshipAssignments: [
        {
          id: "assignment",
          courseName: "Biología marina",
          courseCode: "BIO101",
          nrc: "12345",
          teacherName: "Docente",
        },
      ],
    },
  },
  maxUsageCount: 20,
};
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
beforeEach(() => vi.clearAllMocks());
afterEach(() => vi.unstubAllGlobals());

describe("assistantship management", { timeout: 15000 }, () => {
  it.each(["ACADEMIC_PROCESS_ANALYST", "TEACHING_SUPPORT_COORDINATOR"] as const)(
    "exposes assistantship management actions for %s",
    async (role) => {
      const responses = {
        AssistantshipOptions: optionsMock.result,
        AssistantshipBudgetSummary: budgetMock.result,
        Assistantships: {
          data: {
            assistantships: {
              items: [item],
              total: 1,
              assistants: 1,
              semesters: 1,
              page: 1,
              totalPages: 1,
            },
          },
        },
      };
      installFakeApi({
        "POST /graphql": ({ body }) => {
          const { operationName } = body as {
            operationName: keyof typeof responses;
          };
          return { body: responses[operationName] };
        },
      });
      renderAs(<AssistantshipsManager />, [role]);

      expect(await screen.findByText("Ana Pérez")).toBeDefined();
      expect(
        await screen.findByRole("button", { name: "Configurar tarifas" }),
      ).toBeDefined();
      expect(
        screen.getByRole<HTMLButtonElement>("button", {
          name: "Registrar ayudantía",
        }).disabled,
      ).toBe(false);
      expect(screen.getByRole("button", { name: "Editar" })).toBeDefined();
      expect(
        screen.getByRole("button", { name: "Revisar postulaciones" }),
      ).toBeDefined();
    },
  );

  it("keeps management actions hidden for academic secretaries", async () => {
    const responses = {
      AssistantshipOptions: optionsMock.result,
      AssistantshipBudgetSummary: budgetMock.result,
      Assistantships: {
        data: {
          assistantships: {
            items: [item],
            total: 1,
            assistants: 1,
            semesters: 1,
            page: 1,
            totalPages: 1,
          },
        },
      },
    };
    installFakeApi({
      "POST /graphql": ({ body }) => {
        const { operationName } = body as {
          operationName: keyof typeof responses;
        };
        return { body: responses[operationName] };
      },
    });

    renderAs(<AssistantshipsManager />, ["ACADEMIC_SECRETARY"]);

    expect(await screen.findByText("Ana Pérez")).toBeDefined();
    expect(
      screen.queryByRole("button", { name: "Configurar tarifas" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Registrar ayudantía" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Reenviar correo/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Ver detalle" })).toBeDefined();
  });

  const scheduled = {
    ...item,
    schedules: [{ weekday: 1, startsAtMinute: 490, endsAtMinute: 580, location: null }],
  };

  it.each(["STUDENT", "TEACHER"] as const)("confirms and resends only to %s", async recipient => {
    const labels = messages.AssistantshipsPage.resend;
    const result = vi.fn(() => ({ data: { resendAssistantshipSchedule: true } }));
    renderAs(
      <MockedProvider mocks={[{
        request: { query: RESEND_SCHEDULE, variables: { id: item.id, recipient } },
        result, delay: 60,
      }]}>
        <AssistantshipsTable items={[scheduled]} blocks={[]} onEdit={vi.fn()} />
      </MockedProvider>,
    );
    const action = () => screen.getByRole("button", { name: labels.action[recipient] });
    fireEvent.click(action());
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(result).not.toHaveBeenCalled();
    fireEvent.click(action());
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(recipient === "STUDENT" ? /Ana Pérez/ : /no incluye montos/)).toBeDefined();
    fireEvent.click(dialog.getByRole("button", { name: labels.confirm }));
    expect(dialog.getByRole("button", { name: labels.sending })).toHaveProperty("disabled", true);
    await waitFor(() => expect(notifications.success).toHaveBeenCalledWith(labels.sent[recipient]));
    expect(result).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("disables missing teachers and reports an unsuccessful resend", async () => {
    const labels = messages.AssistantshipsPage.resend;
    renderAs(
      <MockedProvider mocks={[{
        request: { query: RESEND_SCHEDULE, variables: { id: item.id, recipient: "STUDENT" } },
        result: { data: { resendAssistantshipSchedule: false } },
      }]}>
        <AssistantshipsTable items={[{ ...scheduled, teachingAssignmentId: null, teacherName: null }]} blocks={[]} onEdit={vi.fn()} />
      </MockedProvider>,
    );
    expect(screen.getByRole("button", { name: labels.action.TEACHER })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: labels.action.STUDENT }));
    fireEvent.click(screen.getByRole("button", { name: labels.confirm }));
    await waitFor(() => expect(notifications.error).toHaveBeenCalledWith(labels.failed));
    expect(notifications.success).not.toHaveBeenCalled();
  });

  it("prefills an existing assistantship and sends the update mutation", async () => {
    const result = vi.fn(() => ({
      data: {
        updateAssistantship: { ...item, scheduleNotificationSent: false },
      },
    }));
    const onRegistered = vi.fn();
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            studentMock,
            tariffsMock,
            assignmentsMock,
            { request: { query: UPDATE, variables: () => true }, result },
          ]}
        >
          <RegisterAssistantshipDialog
            initialRecord={{
              ...item,
              schedules: [
                {
                  weekday: 1,
                  startsAtMinute: 490,
                  endsAtMinute: 580,
                  location: "Sala 2",
                },
              ],
            }}
            semesters={[semester]}
            blocks={optionsMock.result.data.assistantshipOptions.blocks}
            onClose={vi.fn()}
            onRegistered={onRegistered}
          />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    await screen.findByRole("option", { name: /Biología marina/ });
    expect(await screen.findByText("12.345.678-9")).toBeDefined();
    expect(
      screen.getByRole("button", { name: /12.345.678-9/ }),
    ).toBeDefined();
    expect(screen.getByText("Biología Marina")).toBeDefined();
    expect(
      screen
        .getByRole("button", { name: /Ana Pérez/ })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      (screen.getByLabelText("Bloque horario") as HTMLSelectElement).value,
    ).toBe("A");
    fireEvent.change(screen.getByLabelText("NRC de la ayudantía"), {
      target: { value: "20002" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(onRegistered).toHaveBeenCalledWith(semester.id));
    expect(result).toHaveBeenCalledWith(
      expect.objectContaining({
        id: item.id,
        input: expect.objectContaining({
          assistantshipNrc: "20002",
          schedules: [
            {
              weekday: 1,
              startsAtMinute: 490,
              endsAtMinute: 580,
              location: "Sala 2",
            },
          ],
        }),
      }),
    );
    expect(notifications.success).toHaveBeenCalledWith(
      "Ayudantía actualizada correctamente.",
    );
  });
  it("loads records and sends semester/status/search filters to the server", async () => {
    const result = vi.fn(({ filters }: { filters: Filters }) => ({
      data: {
        assistantships: {
          items: filters.search === "missing" ? [] : [item],
          total: 1,
          assistants: 1,
          semesters: 1,
          page: filters.page,
          totalPages: 1,
        },
      },
    }));
    const historyMock = {
      request: { query: HISTORY, variables: () => true },
      result,
      maxUsageCount: 20,
    };
    render(
      <NextIntlClientProvider
        locale="es"
        messages={messages}
        timeZone="America/Santiago"
      >
        <MockedProvider mocks={[optionsMock, budgetMock, historyMock]}>
          <AssistantshipsWorkspace canManage />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText("Ana Pérez")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Semestre"), {
      target: { value: semester.id },
    });
    await waitFor(() =>
      expect(result).toHaveBeenLastCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({
            semesterId: semester.id,
            page: 1,
          }),
        }),
      ),
    );
    fireEvent.change(screen.getByLabelText("Estado"), {
      target: { value: "COMPLETED" },
    });
    await waitFor(() =>
      expect(result).toHaveBeenLastCalledWith(
        expect.objectContaining({
          filters: expect.objectContaining({ state: "COMPLETED" }),
        }),
      ),
    );
    fireEvent.change(screen.getByLabelText("Buscar"), {
      target: { value: "missing" },
    });
    expect(
      await screen.findByText("No hay ayudantías para esta consulta"),
    ).toBeDefined();
    expect(result).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filters: expect.objectContaining({ search: "missing", page: 1 }),
      }),
    );
  });

  it("registers a historical course for a selected student and requires NRC, hours, and schedule", async () => {
    const past = {
      ...semester,
      id: "past",
      name: "2025-2",
      isActive: false,
      startsOn: "2025-08-01",
      endsOn: "2025-12-31",
    };
    const result = vi.fn(
      (variables: { input: Record<string, unknown> }) => {
        void variables;
        return {
          data: {
            registerAssistantship: {
              ...item,
              semesterId: past.id,
              scheduleNotificationSent: false,
            },
          },
        };
      },
    );
    const onRegistered = vi.fn();
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            {
              request: {
                query: STUDENTS,
                variables: { search: "12345678-9" },
              },
              result: {
                data: {
                  assistantshipStudents: [
                    {
                      id: "student",
                      name: "Ana Pérez",
                      email: "ana@example.test",
                      rut: "12345678-9",
                      careerId: "career",
                      careerName: "Biología Marina",
                      careerCurriculumVersionId: "curriculum",
                    },
                  ],
                },
              },
            },
            {
              request: {
                query: CAREER_COURSES,
                variables: { careerId: "career" },
              },
              delay: 100,
              result: {
                data: {
                  assistantshipCareerCourses: [
                    { id: "course", name: "Biología marina", code: "BIO101" },
                  ],
                },
              },
            },
            tariffsMock,
            { request: { query: REGISTER, variables: () => true }, result },
          ]}
        >
          <RegisterAssistantshipDialog
            semesters={[semester, past]}
            careers={optionsMock.result.data.assistantshipOptions.careers}
            blocks={optionsMock.result.data.assistantshipOptions.blocks}
            initialSemesterId={past.id}
            onClose={vi.fn()}
            onRegistered={onRegistered}
          />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    const academicFields = screen.getByRole("group", {
      name: "Semestre y asignatura",
    });
    const academicGrid = academicFields.querySelector(".grid");
    expect(academicGrid?.className).toContain("sm:grid-cols-2");
    expect(academicGrid?.className).not.toContain("xl:grid-cols-4");
    fireEvent.change(
      screen.getByLabelText("Buscar estudiante por nombre, RUT o correo"),
      {
        target: { value: "12345678-9" },
      },
    );
    fireEvent.click(
      await screen.findByRole("button", { name: /Ana Pérez/ }, { timeout: 5000 }),
    );
    expect(academicFields.querySelector("#register-assignment")).toBeNull();
    expect(academicFields.querySelector('[role="status"]')).not.toBeNull();
    await screen.findByRole(
      "option",
      { name: /Biología marina · BIO101/ },
      { timeout: 5000 },
    );
    expect(academicFields.querySelector("#register-assignment")).not.toBeNull();
    fireEvent.change(screen.getByLabelText("Asignatura de la carrera"), {
      target: { value: "course" },
    });
    fireEvent.change(screen.getByLabelText("Fecha de aprobación"), {
      target: { value: "2025-07-01" },
    });
    fireEvent.change(screen.getByLabelText("NRC de la ayudantía"), {
      target: { value: "20003" },
    });
    fireEvent.change(await screen.findByLabelText("Tarifa de ayudantía"), {
      target: { value: "tariff" },
    });
    fireEvent.change(screen.getByLabelText("Horas semanales"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar horario" }));
    fireEvent.change(screen.getByLabelText("Bloque horario"), {
      target: { value: "A" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que el estudiante/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar ayudantía" }));
    await waitFor(() => expect(onRegistered).toHaveBeenCalledWith("past"));
    expect(result).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          semesterId: "past",
          courseId: "course",
          careerId: "career",
          studentId: "student",
          assistantshipNrc: "20003",
          weeklyHours: 5,
        }),
      }),
    );
    const input = result.mock.calls[0]?.[0] as {
      input: {
        teachingAssignmentId?: string;
        courseNrc?: string;
        assistantshipNrc?: string;
        studentId?: string;
      };
    };
    expect(input.input.teachingAssignmentId).toBeUndefined();
    expect(input.input.courseNrc).toBeUndefined();
    expect(input.input.assistantshipNrc).toBe("20003");
    expect(input.input.studentId).toBe("student");
  });

  it("shows a retry action on load failure", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            optionsMock,
            budgetMock,
            {
              request: { query: HISTORY, variables: () => true },
              error: new Error("offline"),
            },
          ]}
        >
          <AssistantshipsWorkspace canManage />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeDefined();
  });

  const fillRegistration = async (linkedApplication = false) => {
    fireEvent.change(screen.getByLabelText("NRC de la ayudantía"), {
      target: { value: "20001" },
    });
    if (!linkedApplication) {
      const assignmentSelect = await screen.findByLabelText(
        "Asignatura, NRC y profesor",
      );
      await screen.findByRole("option", { name: /Biología marina/ });
      fireEvent.change(assignmentSelect, { target: { value: "assignment" } });
    }
    fireEvent.change(
      screen.getByLabelText("Buscar estudiante por nombre, RUT o correo"),
      {
        target: { value: "ana@example.test" },
      },
    );
    fireEvent.click(await screen.findByRole("button", { name: /Ana Pérez/ }));
    fireEvent.change(await screen.findByLabelText("Tarifa de ayudantía"), {
      target: { value: "tariff" },
    });
    if (linkedApplication) {
      expect(screen.queryByRole("spinbutton", { name: "Horas semanales" })).toBeNull();
    } else {
      fireEvent.change(screen.getByLabelText("Horas semanales"), {
        target: { value: "4" },
      });
    }
    fireEvent.change(screen.getByLabelText("Fecha de aprobación"), {
      target: { value: "2026-07-01" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que el estudiante/ }));
  };

  const approvedApplication: ApplicationDetail = {
    id: "application",
    name: "Ana Pérez",
    studentEmail: "ana@example.test",
    studentId: "student",
    student: { id: "student", name: "Ana Pérez", email: "ana@example.test", career: null },
    subject: "Biología marina",
    submittedAt: "2026-07-10T12:00:00Z",
    status: "APPROVED",
    assistantshipId: null,
    semesterId: semester.id,
    teachingAssignmentId: "assignment",
    selectionTeacherId: null,
    assignment: {
      id: "assignment",
      semesterId: semester.id,
      courseName: "Biología marina",
      nrc: "12345",
      teacherName: "Docente",
    },
    rut: "123456789",
    phone: "",
    submittedCareer: "Biología Marina",
    address: "",
    motivation: "",
    ppa: "",
    inductionCertificateUrl: null,
    reviewedAt: null,
    reviewNote: null,
    notification: "NOT_REQUESTED",
  };

  it.each([false, true])("refreshes history, budget and application after completing a registration (semester already selected: %s)", async (selected) => {
    let saved = false;
    const path = "GET /academic/assistantship-applications";
    installFakeApi({
      [path]: () => ({ body: { items: [approvedApplication], hasMore: false } }),
      [path + "/application"]: () => ({ body: {
        ...approvedApplication, assistantshipId: saved ? item.id : null,
      } }),
    });
    const history = vi.fn(({ filters }: { filters: Filters }) => ({
      data: { assistantships: {
        items: saved ? [item] : [], total: Number(saved), assistants: Number(saved),
        semesters: Number(saved), page: filters.page, totalPages: 1,
      } },
    }));
    const budget = vi.fn(() => ({ data: { assistantshipBudgetSummary: {
      ...budgetMock.result.data.assistantshipBudgetSummary,
      percentage: saved ? 50 : 0,
      occupiedAmountClp: saved ? 250000 : 0,
    } } }));
    renderAs(
      <MockedProvider mocks={[
        optionsMock, studentMock,
        { ...budgetMock, result: budget },
        { request: { query: HISTORY, variables: () => true }, result: history, maxUsageCount: 5 },
        { ...tariffsMock, result: { data: { assistantshipTariffs: [{
          ...tariffsMock.result.data.assistantshipTariffs[0], basis: "SCHEDULED_HOURLY",
        }] } } },
        {
          request: { query: REGISTER, variables: () => true },
          delay: 100,
          result: () => {
            saved = true;
            return { data: { registerAssistantship: {
              ...item, scheduleNotificationSent: null, teacherNotificationSent: null,
            } } };
          },
        },
      ]}>
        <AssistantshipsWorkspace canManage />
      </MockedProvider>,
    );
    await screen.findByText("0%");
    if (selected) {
      fireEvent.change(screen.getByLabelText("Semestre"), { target: { value: semester.id } });
      await waitFor(() => expect(history).toHaveBeenLastCalledWith(expect.objectContaining({
        filters: expect.objectContaining({ semesterId: semester.id }),
      })));
    }
    fireEvent.click(screen.getByRole("button", { name: "Revisar postulaciones" }));
    fireEvent.change(screen.getByLabelText("Estado de la postulación"), { target: { value: "APPROVED" } });
    fireEvent.click(await screen.findByRole("button", { name: /Ana Pérez/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Completar ayudantía" }));
    await fillRegistration(true);
    fireEvent.click(screen.getByRole("button", { name: "Agregar horario" }));
    fireEvent.change(screen.getByLabelText("Bloque horario"), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar ayudantía" }));
    await screen.findByText("Ayudantía registrada");
    await screen.findByText("50%");
    await waitFor(() => expect(document.querySelector("tbody")?.textContent).toContain("Ana Pérez"));
    expect(history).toHaveBeenCalledTimes(selected ? 3 : 2);
    expect(budget).toHaveBeenCalledTimes(2);
  });

  it.each([
    { flow: "manual registration", application: undefined },
    { flow: "approved application", application: approvedApplication },
  ])("requests the schedule email and waits for the mutation in $flow", async ({ application }) => {
    const onRegistered = vi.fn();
    const result = vi.fn(() => ({ data: { registerAssistantship: { ...item, scheduleNotificationSent: true, teacherNotificationSent: true } } }));
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            studentMock,
            application ? {
              ...tariffsMock,
              result: { data: { assistantshipTariffs: [{
                ...tariffsMock.result.data.assistantshipTariffs[0],
                basis: "SCHEDULED_HOURLY",
              }] } },
            } : tariffsMock,
            ...(!application ? [assignmentsMock] : []),
            {
              request: { query: REGISTER, variables: () => true },
              result,
              delay: 100,
            },
          ]}
        >
          <RegisterAssistantshipDialog
            semesters={[semester]}
            blocks={optionsMock.result.data.assistantshipOptions.blocks}
            application={application}
            onClose={vi.fn()}
            onRegistered={onRegistered}
          />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    const now = new Date();
    const expectedToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(
      screen.getByLabelText("Fecha de aprobación", { exact: true }),
    ).toHaveProperty("value", expectedToday);
    await fillRegistration(Boolean(application));
    if (application) expect(screen.getByText("Selecciona un bloque para calcular el total.")).toBeDefined();
    expect(screen.getByLabelText("Inicio", { exact: true })).toHaveProperty("value", "2026-08-08");
    expect(screen.getByLabelText("Término", { exact: true })).toHaveProperty("value", "2026-12-24");
    const scheduleEmail = screen.getByRole("checkbox", {
      name: /Notificar al estudiante.*horario.*desglose mensual del pago estimado/,
    });
    expect(scheduleEmail).toHaveProperty("checked", false);
    fireEvent.click(scheduleEmail);
    const teacher = screen.queryByRole("checkbox", { name: /Notificar al docente Docente/ });
    if (application) {
      expect(teacher).toHaveProperty("checked", false);
      fireEvent.click(teacher!);
    } else expect(teacher).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Agregar horario" }));
    expect(
      screen.getByRole("option", { name: "A · 08:10–09:40" }),
    ).toBeDefined();
    expect(
      screen.getByRole("option", { name: "H · 21:30–23:00" }),
    ).toBeDefined();
    expect(document.querySelector('input[type="time"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Guardar ayudantía" }));
    expect(notifications.pending).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Bloque horario"), {
      target: { value: "H" },
    });
    if (application) expect(screen.getByText("1 h 30 min según el horario")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Guardar ayudantía" }));
    expect(onRegistered).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeDefined();
    await waitFor(() => expect(onRegistered).toHaveBeenCalledWith(semester.id));
    expect(result).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          teachingAssignmentId: "assignment",
          studentId: "student",
          weeklyHours: application ? 1.5 : 4,
          approvalConfirmed: true,
          notifySchedule: true,
          ...(application ? { applicationId: application.id, notifyTeacher: true } : {}),
          schedules: [{ weekday: 1, startsAtMinute: 1290, endsAtMinute: 1380 }],
        }),
      }),
    );
    expect(notifications.success).toHaveBeenCalledWith(
      "Ayudantía registrada. Se envió el horario al estudiante." + (application ? " Se envió el horario al docente." : ""),
    );
  });

  it("keeps entered values and translates nested backend validation errors", async () => {
    const onRegistered = vi.fn();
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            studentMock,
            tariffsMock,
            assignmentsMock,
            {
              request: { query: REGISTER, variables: () => true },
              result: {
                errors: [
                  new GraphQLError("conflict", {
                    extensions: {
                      originalError: { response: { code: "INVALID_INPUT" } },
                    },
                  }),
                ],
              },
            },
          ]}
        >
          <RegisterAssistantshipDialog
            semesters={[semester]}
            blocks={optionsMock.result.data.assistantshipOptions.blocks}
            onClose={vi.fn()}
            onRegistered={onRegistered}
          />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    await fillRegistration();
    fireEvent.click(screen.getByRole("button", { name: "Agregar horario" }));
    fireEvent.change(screen.getByLabelText("Bloque horario"), {
      target: { value: "A" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar ayudantía" }));
    await waitFor(() =>
      expect(notifications.error).toHaveBeenCalledWith(
        "Algunos datos no cumplen las reglas de la ayudantía. Revisa fechas, horarios y campos obligatorios.",
      ),
    );
    expect(screen.getByText("ana@example.test")).toBeDefined();
    expect(screen.getByRole("dialog")).toBeDefined();
    expect(onRegistered).not.toHaveBeenCalled();
  });

  it("opens detailed history record and closes", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            optionsMock,
            budgetMock,
            {
              request: { query: HISTORY, variables: () => true },
              result: {
                data: {
                  assistantships: {
                    items: [
                      {
                        ...item,
                        schedules: [
                          {
                            weekday: 1,
                            startsAtMinute: 490,
                            endsAtMinute: 580,
                            location: "Laboratorio A",
                          },
                        ],
                      },
                    ],
                    total: 1,
                    assistants: 1,
                    semesters: 1,
                    page: 1,
                    totalPages: 1,
                  },
                },
              },
            },
          ]}
        >
          <AssistantshipsWorkspace canManage />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    expect(await screen.findByText("Ana Pérez")).toBeDefined();
    const detailBtn = screen.getByRole("button", { name: "Ver detalle" });
    fireEvent.click(detailBtn);

    expect(await screen.findByText("Consulta de ayudantía")).toBeDefined();
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText("Datos del estudiante ayudante"),
    ).toBeDefined();
    expect(within(dialog).getByText("ana@example.test")).toBeDefined();
    expect(within(dialog).getByText("Laboratorio A")).toBeDefined();

    const closeBtn = within(dialog).getByRole("button", { name: "Cerrar" });
    fireEvent.click(closeBtn);
    expect(screen.queryByText("Consulta de ayudantía")).toBeNull();
  });

  it("exports every filtered history row to CSV and Excel", async () => {
    const createObjectURLMock = vi.fn().mockReturnValue("blob:test");
    const revokeObjectURLMock = vi.fn();
    window.URL.createObjectURL = createObjectURLMock;
    window.URL.revokeObjectURL = revokeObjectURLMock;
    const additionalItem = { ...item, id: "record-2", assistantName: "Luis Silva" };
    const api = installFakeApi({
      "GET /assistantships/export": () => ({ body: { items: [item, additionalItem] } }),
      "GET /assistantships/export.xlsx": () => ({
        body: "workbook",
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    });

    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            optionsMock,
            budgetMock,
            {
              request: { query: HISTORY, variables: () => true },
              result: {
                data: {
                  assistantships: {
                    items: [item],
                    total: 1,
                    assistants: 1,
                    semesters: 1,
                    page: 1,
                    totalPages: 1,
                  },
                },
              },
            },
          ]}
        >
          <AssistantshipsWorkspace canManage />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    const history = screen.getByRole("region", { name: "Registro por semestre" });
    const exportBtn = within(history).getByRole("button", {
      name: "Exportar CSV",
    }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(true);
    expect(await within(history).findByText("Ana Pérez")).toBeDefined();
    expect(exportBtn.disabled).toBe(false);
    fireEvent.click(exportBtn);

    await waitFor(() => expect(createObjectURLMock).toHaveBeenCalledTimes(1));
    const csv = await (createObjectURLMock.mock.calls[0][0] as Blob).text();
    expect(csv).toContain("Luis Silva");
    expect(api.calls("GET /assistantships/export")).toHaveLength(1);
    await waitFor(() => expect(revokeObjectURLMock).toHaveBeenCalled());
    expect(notifications.success).toHaveBeenCalledWith(
      "Historial exportado correctamente.",
    );

    fireEvent.click(within(history).getByRole("button", { name: "Exportar Excel" }));
    await waitFor(() => expect(createObjectURLMock).toHaveBeenCalledTimes(2));
    expect(api.calls("GET /assistantships/export.xlsx")[0].query.get("labels")).toContain(
      "Estudiante ayudante",
    );
    expect(createObjectURLMock.mock.calls[1][0]).toMatchObject({
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
  });
});
