import { describe, expect, it } from "vitest";
import { summarizePduCohorts, summarizePduIndicators } from "./pdu-analysis";

describe("summarizePduCohorts", () => {
  it("groups cohorts using weighted denominators and keeps unavailable retention separate", () => {
    const summary = summarizePduCohorts([
      {
        admissionPeriod: "202410",
        admittedStudents: 10,
        retainedNextYearStudents: 5,
        graduatedStudents: 2,
        graduatesMeasuredForCurriculumDuration: 2,
        graduatesWithinCurriculumDuration: 1,
      },
      {
        admissionPeriod: "202410",
        admittedStudents: 30,
        retainedNextYearStudents: null,
        graduatedStudents: 3,
        graduatesMeasuredForCurriculumDuration: 4,
        graduatesWithinCurriculumDuration: 3,
      },
      {
        admissionPeriod: 202420,
        admittedStudents: "20",
        retainedNextYearStudents: "10",
        graduatedStudents: "0",
        graduatesMeasuredForCurriculumDuration: 0,
        graduatesWithinCurriculumDuration: 0,
      },
      {
        admissionPeriod: "invalid",
        admittedStudents: 100,
      },
    ]);

    expect(summary).toEqual([
      {
        period: "2024-1",
        admittedStudents: 40,
        retentionPercent: 50,
        graduationPercent: 12.5,
        curriculumDurationPercent: (4 / 6) * 100,
      },
      {
        period: "2024-2",
        admittedStudents: 20,
        retentionPercent: 50,
        graduationPercent: 0,
        curriculumDurationPercent: null,
      },
    ]);
  });

  it("omits retention when no cohort has an observed follow-up year", () => {
    expect(
      summarizePduCohorts([
        {
          admissionPeriod: "202510",
          admittedStudents: 4,
          retainedNextYearStudents: null,
        },
      ]),
    ).toEqual([
      {
        period: "2025-1",
        admittedStudents: 4,
        retentionPercent: null,
        graduationPercent: 0,
        curriculumDurationPercent: null,
      },
    ]);
  });
});

describe("summarizePduIndicators", () => {
  it("calculates weighted report metrics from observed cohort denominators", () => {
    expect(
      summarizePduIndicators([
        {
          admittedStudents: 10,
          retainedNextYearStudents: 5,
          graduatedStudents: 2,
          graduatesMeasuredForCurriculumDuration: 2,
          graduatesWithinCurriculumDuration: 1,
        },
        {
          admittedStudents: 30,
          retainedNextYearStudents: null,
          graduatedStudents: 3,
          graduatesMeasuredForCurriculumDuration: 4,
          graduatesWithinCurriculumDuration: 3,
        },
      ]),
    ).toEqual({
      admittedStudents: 40,
      retainedStudents: 5,
      studentsWithFollowUp: 10,
      graduatedStudents: 5,
      graduatesMeasuredForCurriculum: 6,
      graduatesWithinCurriculum: 4,
      retentionPercent: 50,
      graduationPercent: 12.5,
      curriculumDurationPercent: (4 / 6) * 100,
    });
  });
});
