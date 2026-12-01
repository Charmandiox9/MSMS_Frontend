import { fireEvent, screen } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../../../../../../messages/es.json";
import { render } from "@testing-library/react";
import { DELETE_TARIFF, TARIFFS } from "../graphql";
import AssistantshipTariffsDialog from "./AssistantshipTariffsDialog";

const toastMock = vi.hoisted(() => ({
  promise: vi.fn((promise: Promise<unknown>) => promise),
  error: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: toastMock }));

describe("AssistantshipTariffsDialog", () => {
  afterEach(() => vi.clearAllMocks());

  it("formats the CLP tariff with thousands separators while typing", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider mocks={[
          { request: { query: TARIFFS, variables: { semesterId: "sem" } }, result: { data: { assistantshipTariffs: [] } }, maxUsageCount: 3 },
        ]}>
          <AssistantshipTariffsDialog semesterId="sem" semesterName="2026-2" onClose={vi.fn()} />
        </MockedProvider>
      </NextIntlClientProvider>,
    );
    const rate = await screen.findByLabelText("Tarifa mensual (CLP)");
    fireEvent.change(rate, { target: { value: "30000" } });
    expect((rate as HTMLInputElement).value).toBe("30.000");
  });

  it("requires confirmation before deleting a tariff", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            {
              request: {
                query: TARIFFS,
                variables: { semesterId: "sem" },
              },
              result: {
                data: {
                  assistantshipTariffs: [
                    {
                      id: "tariff-1",
                      semesterId: "sem",
                      name: "Estándar",
                      monthlyRateClp: 30000,
                      basis: "LEGACY_MONTHLY_WEEKLY_HOUR",
                      referenceMonthlyHours: null,
                    },
                  ],
                },
              },
            },
            {
              request: {
                query: DELETE_TARIFF,
                variables: { id: "tariff-1" },
              },
              result: { data: { deleteAssistantshipTariff: true } },
            },
            {
              request: {
                query: TARIFFS,
                variables: { semesterId: "sem" },
              },
              result: { data: { assistantshipTariffs: [] } },
            },
          ]}
        >
          <AssistantshipTariffsDialog
            semesterId="sem"
            semesterName="2026-2"
            onClose={vi.fn()}
          />
        </MockedProvider>
      </NextIntlClientProvider>,
    );

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Eliminar tarifa Estándar",
      }),
    );
    expect(
      screen.getByText(
        "¿Eliminar la tarifa Estándar? Esta acción no se puede deshacer.",
      ),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Conservar tarifa" }));
    expect(
      screen.queryByRole("button", { name: "Conservar tarifa" }),
    ).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Eliminar tarifa Estándar" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Eliminar tarifa" }));
    expect(
      await screen.findByText(
        "Aún no hay tarifas configuradas para este semestre.",
      ),
    ).toBeDefined();
  });

  it("filters configured tariffs by calculation method", async () => {
    render(
      <NextIntlClientProvider locale="es" messages={messages}>
        <MockedProvider
          mocks={[
            {
              request: {
                query: TARIFFS,
                variables: { semesterId: "sem" },
              },
              result: {
                data: {
                  assistantshipTariffs: [
                    {
                      id: "tariff-1",
                      semesterId: "sem",
                      name: "Base",
                      monthlyRateClp: 10000,
                      basis: "SCHEDULED_HOURLY",
                      referenceMonthlyHours: null,
                    },
                    {
                      id: "tariff-2",
                      semesterId: "sem",
                      name: "Nuevo",
                      monthlyRateClp: 30000,
                      basis: "LEGACY_MONTHLY_WEEKLY_HOUR",
                      referenceMonthlyHours: null,
                    },
                  ],
                },
              },
            },
          ]}
        >
          <AssistantshipTariffsDialog
            semesterId="sem"
            semesterName="2026-2"
            onClose={vi.fn()}
          />
        </MockedProvider>
      </NextIntlClientProvider>,
    );

    expect(await screen.findByText("Base")).toBeDefined();
    expect(screen.getByText("Nuevo")).toBeDefined();

    const filterSelect = screen.getByLabelText("Filtrar por modalidad");
    fireEvent.change(filterSelect, { target: { value: "SCHEDULED_HOURLY" } });
    expect(screen.getByText("Base")).toBeDefined();
    expect(screen.queryByText("Nuevo")).toBeNull();

    fireEvent.change(filterSelect, {
      target: { value: "SCHEDULED_MONTHLY_REFERENCE" },
    });
    expect(screen.queryByText("Base")).toBeNull();
    expect(
      screen.getByText("No hay tarifas configuradas para la modalidad seleccionada."),
    ).toBeDefined();

    fireEvent.change(filterSelect, { target: { value: "ALL" } });
    expect(screen.getByText("Base")).toBeDefined();
    expect(screen.getByText("Nuevo")).toBeDefined();
  });
});
