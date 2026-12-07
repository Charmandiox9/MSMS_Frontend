import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderAs } from "@/test/render";
import AcademicCsvImportDialog from "./AcademicCsvImportDialog";

describe("AcademicCsvImportDialog", () => {
  it("shows the accepted file type and blocks unsupported extensions", () => {
    renderAs(
      <AcademicCsvImportDialog
        title="Importar datos"
        description="Carga los datos"
        format="nrc;asignatura"
        template={{ fileName: "ejemplo.csv", content: "nrc;asignatura" }}
        fileLabel="Archivo CSV"
        templateLabel="Plantilla CSV"
        downloadLabel="Descargar ejemplo"
        cancelLabel="Cancelar"
        submitLabel="Importar"
        submittingLabel="Importando"
        closeLabel="Cerrar"
        fileSizeError="El archivo es demasiado grande."
        fileTypeError="Selecciona un archivo CSV."
        importError="No fue posible importar."
        maxFileSizeBytes={2_000_000}
        onClose={vi.fn()}
        onImport={vi.fn(async () => ({ imported: 1 }))}
        onImported={vi.fn()}
      />,
      ["ACADEMIC_SECRETARY"],
    );

    expect(
      screen.getByText(
        "Formato aceptado: archivo CSV (.csv), hasta 2 MB. Usa la plantilla para conservar las columnas y el separador.",
      ),
    ).toBeDefined();

    fireEvent.change(screen.getByLabelText("Archivo CSV"), {
      target: {
        files: [new File(["contenido"], "datos.xlsx", { type: "text/csv" })],
      },
    });

    expect(screen.getByRole("alert").textContent).toBe(
      "Selecciona un archivo CSV.",
    );
    expect(screen.getByRole("button", { name: "Importar" })).toHaveProperty(
      "disabled",
      true,
    );
  });

  it("reads an Excel workbook as base64 and invokes its import handler", async () => {
    const importWorkbook = vi.fn(async () => ({ imported: 1 }));
    const readAsDataUrl = vi
      .spyOn(FileReader.prototype, "readAsDataURL")
      .mockImplementation(function (this: FileReader) {
        Object.defineProperty(this, "result", {
          value: "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,eA==",
        });
        queueMicrotask(() => this.dispatchEvent(new ProgressEvent("load")));
      });
    renderAs(
      <AcademicCsvImportDialog
        title="Importar datos"
        description="Carga los datos"
        format="nrc;asignatura"
        template={{ fileName: "ejemplo.csv", content: "nrc;asignatura" }}
        fileLabel="Archivo CSV o Excel"
        templateLabel="Plantilla CSV"
        downloadLabel="Descargar ejemplo"
        cancelLabel="Cancelar"
        submitLabel="Importar datos"
        submittingLabel="Importando"
        closeLabel="Cerrar"
        fileSizeError="El archivo es demasiado grande."
        fileTypeError="Selecciona un archivo CSV o Excel."
        importError="No fue posible importar."
        maxFileSizeBytes={2_000_000}
        maxWorkbookFileSizeBytes={12_000_000}
        onClose={vi.fn()}
        onImport={vi.fn(async () => ({ imported: 1 }))}
        onImportWorkbook={importWorkbook}
        onImported={vi.fn()}
      />,
      ["ACADEMIC_SECRETARY"],
    );

    fireEvent.change(screen.getByLabelText("Archivo CSV o Excel"), {
      target: {
        files: [new File(["contenido"], "datos.xlsx")],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Importar datos" }));

    await waitFor(() => expect(importWorkbook).toHaveBeenCalledWith("eA=="));
    readAsDataUrl.mockRestore();
  });
});
