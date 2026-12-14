import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SignedOutPage from "./page";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async (namespace: string) => (key: string) => {
    if (namespace === "SignedOut") {
      return {
        title: "Cerrando sesión",
        description: "Te llevaremos al inicio de sesión.",
        retry: "Reintentar cierre de sesión",
      }[key as "title" | "description" | "retry"];
    }
    return "No se pudo cerrar la sesión.";
  },
}));

vi.mock("@/i18n/routing", () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));
vi.mock("@/lib/auth", () => ({ logout: mocks.logout }));

describe("SignedOutPage", () => {
  afterEach(() => vi.useRealTimers());

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mocks.logout).mockResolvedValue(undefined);
  });

  it("shows a transient state and redirects to login after sign out completes", async () => {
    vi.useFakeTimers();
    render(await SignedOutPage());

    expect(screen.getByRole("heading", { name: "Cerrando sesión" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toContain("inicio de sesión");
    expect(mocks.replace).not.toHaveBeenCalled();
    await act(async () => {
      await vi.runAllTimersAsync();
    });
    expect(mocks.replace).toHaveBeenCalledWith("/login");
    expect(mocks.logout).toHaveBeenCalledOnce();
  });

  it("allows retry when the logout request fails", async () => {
    vi.useFakeTimers();
    vi.mocked(mocks.logout)
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(undefined);

    render(await SignedOutPage());

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByRole("alert")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar cierre de sesión" }));

    await act(async () => {
      await vi.runAllTimersAsync();
    });
    expect(mocks.replace).toHaveBeenCalledWith("/login");
    expect(mocks.logout).toHaveBeenCalledTimes(2);
  });
});
