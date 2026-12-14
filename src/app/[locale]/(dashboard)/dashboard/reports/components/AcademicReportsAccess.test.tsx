import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import { renderAs } from "@/test/render";
import { academicReportGraphql } from "@/test/academic-report-graphql";
import { installFakeApi } from "@/test/fake-api";
import AcademicReports from "./AcademicReports";

vi.mock("@/i18n/routing", () => ({ useRouter: () => ({ push: vi.fn() }) }));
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

describe("academic report access", () => {
  it("allows the academic secretary to view reports through GraphQL", async () => {
    const api = installFakeApi({
      "POST /graphql": academicReportGraphql(() => ({
        columns: ["name"],
        rows: [{ name: "Ana" }],
      })),
    });

    renderAs(<AcademicReports />, ["ACADEMIC_SECRETARY"]);

    expect(await screen.findByText("Ana")).toBeDefined();
    expect(
      api.calls("POST /graphql").some(
        ({ body }) =>
          (body as { operationName?: string }).operationName ===
          "AcademicReport",
      ),
    ).toBe(true);
  });
});
