import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderAs } from "@/test/render";
import PduAnalysisCharts from "./PduAnalysisCharts";

describe("PDU analysis charts", () => {
  it("shows cohort metrics, image downloads, and the calculation note", () => {
    renderAs(
      <PduAnalysisCharts
        rows={[
          {
            career: "Oceanografía",
            admissionPeriod: "202410",
            admittedStudents: 12,
            retainedNextYearStudents: 8,
            graduatedStudents: 2,
            graduatesMeasuredForCurriculumDuration: 2,
            graduatesWithinCurriculumDuration: 1,
          },
        ]}
      />,
      ["ACADEMIC_PROCESS_ANALYST"],
    );

    expect(
      screen.getByRole("heading", {
        name: "Indicadores por período de admisión",
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", {
        name: "Estudiantes admitidos por período",
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", { name: "Retención al año siguiente" }),
    ).toBeDefined();
    expect(
      screen.getByRole("heading", {
        name: "Titulación registrada y duración curricular",
      }),
    ).toBeDefined();
    expect(
      screen.getByRole("button", {
        name: "Descargar Estudiantes admitidos por período como PNG de alta resolución",
      }),
    ).toBeDefined();
    expect(
      screen.getByText(/indicadores descriptivos calculados/i),
    ).toBeDefined();
  });

  it("explains when cohort retention has no observed follow-up data", () => {
    renderAs(
      <PduAnalysisCharts
        rows={[
          {
            career: "Oceanografía",
            admissionPeriod: "202510",
            admittedStudents: 4,
            retainedNextYearStudents: null,
            graduatedStudents: 0,
            graduatesMeasuredForCurriculumDuration: 0,
            graduatesWithinCurriculumDuration: 0,
          },
        ]}
      />,
      ["ACADEMIC_PROCESS_ANALYST"],
    );

    expect(
      screen.getByText(
        "No hay matrículas del año siguiente para calcular la retención de estas cohortes.",
      ),
    ).toBeDefined();
  });
});
