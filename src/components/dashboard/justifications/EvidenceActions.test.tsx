import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAs } from "@/test/render";
import { apiFetch } from "@/lib/api";
import messages from "../../../../messages/es.json";
import EvidenceActions from "./EvidenceActions";

vi.mock("@/lib/api", () => ({ apiFetch: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("EvidenceActions", () => {
  it("attaches the download link while activating it for browser compatibility", async () => {
    vi.mocked(apiFetch).mockResolvedValue({ downloadUrl: "https://files.example.test/evidence" });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.isConnected).toBe(true);
    });

    renderAs(<EvidenceActions id="justification-1" contentType="application/pdf" />);
    fireEvent.click(screen.getByRole("button", { name: messages.JustificationsPage.detail.downloadEvidence }));

    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect(document.querySelector('a[href="https://files.example.test/evidence"]')).toBeNull();
  });
});
