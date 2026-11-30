import { fireEvent, screen } from "@testing-library/react";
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
});
