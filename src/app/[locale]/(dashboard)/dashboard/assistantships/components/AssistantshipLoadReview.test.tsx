import { fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { installFakeApi, ok } from "@/test/fake-api";
import { renderAs } from "@/test/render";
import { applicationEndpoint, type AssistantshipLoadPreview } from "../applications";
import AssistantshipLoadReview from "./AssistantshipLoadReview";

afterEach(() => vi.unstubAllGlobals());

const endpoint = `${applicationEndpoint}/loads/semester/student`;
const ready: AssistantshipLoadPreview = {
  state: "READY",
  semesterName: "2026-2",
  revision: "a".repeat(64),
  rows: [{
    id: "assistantship",
    course: "Oceanografía",
    nrc: "12345",
    startsOn: "2026-08-01",
    endsOn: "2026-08-05",
    months: [{ month: "2026-08", scheduledMinutes: 120, amountClp: 10000 }],
    totalAmountClp: 10000,
  }],
  totalAmountClp: 10000,
  pendingCount: 0,
  incompleteCount: 0,
  hasRecipient: true,
  sentAt: null,
};

function setup() {
  return renderAs(
    <AssistantshipLoadReview semesterId="semester" studentId="student" onBusy={vi.fn()} />,
    ["TEACHING_SUPPORT_COORDINATOR"],
  );
}

it("confirms the approved load before offering a separate send action", async () => {
  const api = installFakeApi({
    [`GET ${endpoint}`]: ok(ready),
    [`POST ${endpoint}/confirm`]: ok({ ...ready, state: "CONFIRMED" }),
    [`POST ${endpoint}/send`]: ok({
      ...ready, state: "SENT", sentAt: "2026-08-01T12:00:00Z",
    }),
  });
  setup();
  expect(await screen.findByText(/Oceanografía · NRC 12345/)).toBeDefined();
  expect(screen.getByText(/2 h programadas/)).toBeDefined();
  expect(screen.queryByRole("button", { name: "Enviar correo" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar carga" }));
  const send = await screen.findByRole("button", { name: "Enviar correo" });
  expect(api.calls(`POST ${endpoint}/confirm`)[0].body).toEqual({ revision: ready.revision });
  expect(api.calls(`POST ${endpoint}/send`)).toHaveLength(0);
  fireEvent.click(send);
  expect(await screen.findByText(/El correo consolidado ya se envió/)).toBeDefined();
  expect(screen.queryByRole("button", { name: "Enviar correo" })).toBeNull();
  expect(api.calls(`POST ${endpoint}/send`)).toHaveLength(1);
});

it("does not offer a send action while applications remain pending", async () => {
  installFakeApi({ [`GET ${endpoint}`]: ok({ ...ready, state: "PENDING", pendingCount: 1 }) });
  setup();
  expect(await screen.findByText(/1 postulación pendiente/)).toBeDefined();
  expect(screen.queryByRole("button", { name: "Confirmar carga" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Enviar correo" })).toBeNull();
});
