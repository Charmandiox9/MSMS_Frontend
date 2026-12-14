export type PduReportRow = Record<string, string | number | null>;

export type PduCohortChartRow = {
  period: string;
  admittedStudents: number;
  retentionPercent: number | null;
  graduationPercent: number;
  curriculumDurationPercent: number | null;
};

export type PduIndicatorSummary = {
  admittedStudents: number;
  retainedStudents: number;
  studentsWithFollowUp: number;
  graduatedStudents: number;
  graduatesMeasuredForCurriculum: number;
  graduatesWithinCurriculum: number;
  retentionPercent: number | null;
  graduationPercent: number | null;
  curriculumDurationPercent: number | null;
};

type CohortSummary = {
  admittedStudents: number;
  retainedStudents: number;
  studentsWithFollowUp: number;
  graduatedStudents: number;
  graduatesMeasuredForCurriculum: number;
  graduatesWithinCurriculum: number;
};

function numberValue(row: PduReportRow, key: string): number | null {
  const value = row[key];
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function admissionPeriod(row: PduReportRow): string | null {
  const value = row.admissionPeriod;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const period = String(value);
  return /^\d{4}(10|20)$/.test(period) ? period : null;
}

function periodLabel(period: string): string {
  const year = period.slice(0, 4);
  const term = period.slice(4) === "10" ? "1" : "2";
  return `${year}-${term}`;
}

export function summarizePduIndicators(
  rows: PduReportRow[],
): PduIndicatorSummary {
  const summary: PduIndicatorSummary = {
    admittedStudents: 0,
    retainedStudents: 0,
    studentsWithFollowUp: 0,
    graduatedStudents: 0,
    graduatesMeasuredForCurriculum: 0,
    graduatesWithinCurriculum: 0,
    retentionPercent: null,
    graduationPercent: null,
    curriculumDurationPercent: null,
  };

  for (const row of rows) {
    const admitted = numberValue(row, "admittedStudents") ?? 0;
    const retained = numberValue(row, "retainedNextYearStudents");
    summary.admittedStudents += admitted;
    summary.graduatedStudents += numberValue(row, "graduatedStudents") ?? 0;
    summary.graduatesMeasuredForCurriculum +=
      numberValue(row, "graduatesMeasuredForCurriculumDuration") ?? 0;
    summary.graduatesWithinCurriculum +=
      numberValue(row, "graduatesWithinCurriculumDuration") ?? 0;
    if (retained !== null) {
      summary.retainedStudents += retained;
      summary.studentsWithFollowUp += admitted;
    }
  }

  summary.retentionPercent = summary.studentsWithFollowUp
    ? (summary.retainedStudents / summary.studentsWithFollowUp) * 100
    : null;
  summary.graduationPercent = summary.admittedStudents
    ? (summary.graduatedStudents / summary.admittedStudents) * 100
    : null;
  summary.curriculumDurationPercent = summary.graduatesMeasuredForCurriculum
    ? (summary.graduatesWithinCurriculum /
        summary.graduatesMeasuredForCurriculum) *
      100
    : null;

  return summary;
}

export function summarizePduCohorts(
  rows: PduReportRow[],
): PduCohortChartRow[] {
  const cohorts = new Map<string, CohortSummary>();

  for (const row of rows) {
    const period = admissionPeriod(row);
    if (!period) continue;

    const summary = cohorts.get(period) ?? {
      admittedStudents: 0,
      retainedStudents: 0,
      studentsWithFollowUp: 0,
      graduatedStudents: 0,
      graduatesMeasuredForCurriculum: 0,
      graduatesWithinCurriculum: 0,
    };
    const admitted = numberValue(row, "admittedStudents") ?? 0;
    const retained = numberValue(row, "retainedNextYearStudents");
    const graduatesMeasured =
      numberValue(row, "graduatesMeasuredForCurriculumDuration") ?? 0;
    const graduatesWithin =
      numberValue(row, "graduatesWithinCurriculumDuration") ?? 0;

    summary.admittedStudents += admitted;
    summary.graduatedStudents += numberValue(row, "graduatedStudents") ?? 0;
    summary.graduatesMeasuredForCurriculum += graduatesMeasured;
    summary.graduatesWithinCurriculum += graduatesWithin;
    if (retained !== null) {
      summary.retainedStudents += retained;
      summary.studentsWithFollowUp += admitted;
    }
    cohorts.set(period, summary);
  }

  return [...cohorts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([period, cohort]) => ({
      period: periodLabel(period),
      admittedStudents: cohort.admittedStudents,
      retentionPercent:
        cohort.studentsWithFollowUp > 0
          ? (cohort.retainedStudents / cohort.studentsWithFollowUp) * 100
          : null,
      graduationPercent:
        cohort.admittedStudents > 0
          ? (cohort.graduatedStudents / cohort.admittedStudents) * 100
          : 0,
      curriculumDurationPercent:
        cohort.graduatesMeasuredForCurriculum > 0
          ? (cohort.graduatesWithinCurriculum /
              cohort.graduatesMeasuredForCurriculum) *
            100
          : null,
    }));
}
