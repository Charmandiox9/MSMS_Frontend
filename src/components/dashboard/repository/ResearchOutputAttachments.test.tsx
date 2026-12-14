import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadBlob } from "@/lib/download";
import { renderAs } from "@/test/render";
import { installFakeApi, ok } from "@/test/fake-api";
import ResearchOutputAttachments from "./ResearchOutputAttachments";

vi.mock("@/lib/download", () => ({ downloadBlob: vi.fn() }));

const outputId = "22222222-2222-4222-8222-222222222222";
const attachmentId = "33333333-3333-4333-8333-333333333333";
const attachment = {
  id: attachmentId,
  originalName: "Acta de publicación.pdf",
  contentType: "application/pdf",
  size: 128,
  createdAt: "2026-10-14T12:00:00.123Z",
};

describe("ResearchOutputAttachments", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => vi.unstubAllGlobals());

  it("lists, downloads, uploads and removes supporting documents", async () => {
    const api = installFakeApi({
      [`GET /academic/research-outputs/${outputId}/attachments`]: ok([
        attachment,
      ]),
      [`GET /academic/research-outputs/${outputId}/attachments/${attachmentId}/file`]:
        () => ({
          body: "binary document",
          contentType: "application/octet-stream",
        }),
      [`POST /academic/research-outputs/${outputId}/attachments`]: ok({
        ...attachment,
        id: "44444444-4444-4444-8444-444444444444",
        originalName: "Resolución.pdf",
      }),
      [`DELETE /academic/research-outputs/${outputId}/attachments/${attachmentId}`]:
        ok(true),
    });
    renderAs(<ResearchOutputAttachments outputId={outputId} />, [
      "ACADEMIC_SECRETARY",
    ]);

    await screen.findByText(attachment.originalName);
    fireEvent.click(screen.getByRole("button", { name: "Descargar" }));
    await waitFor(() =>
      expect(downloadBlob).toHaveBeenCalledWith(
        attachment.originalName,
        expect.objectContaining({ type: "application/octet-stream" }),
      ),
    );

    const file = new File(["%PDF-1.7"], "Resolución.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText("Archivo para adjuntar"), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Adjuntar respaldo" }));
    await screen.findByText("Resolución.pdf");
    expect(
      api.calls(`POST /academic/research-outputs/${outputId}/attachments`),
    ).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", {
        name: `Eliminar respaldo ${attachment.originalName}`,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: `Confirmar eliminación del respaldo ${attachment.originalName}`,
      }),
    );
    await waitFor(() =>
      expect(
        api.calls(
          `DELETE /academic/research-outputs/${outputId}/attachments/${attachmentId}`,
        ),
      ).toHaveLength(1),
    );
    expect(screen.queryByText(attachment.originalName)).toBeNull();
    expect(screen.getByText("Resolución.pdf")).toBeDefined();
  });

  it("rejects file types that are not accepted before upload", async () => {
    installFakeApi({
      [`GET /academic/research-outputs/${outputId}/attachments`]: ok([]),
    });
    renderAs(<ResearchOutputAttachments outputId={outputId} />, [
      "ACADEMIC_SECRETARY",
    ]);
    await screen.findByText(
      "Este resultado aún no tiene respaldos documentales.",
    );
    const file = new File(["text"], "notes.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText("Archivo para adjuntar"), {
      target: { files: [file] },
    });

    expect(
      await screen.findByText(
        "Selecciona un archivo PDF o Word (.docx) válido.",
      ),
    ).toBeDefined();
    expect(
      (
        screen.getByRole("button", {
          name: "Adjuntar respaldo",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });
});
