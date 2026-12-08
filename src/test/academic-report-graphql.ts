import type { FakeRequest, FakeResponse } from "./fake-api";

export type AcademicReportFilters = {
  dataset?: string;
  semesterId?: string;
  search?: string;
  reportingYear?: number;
  page?: number;
  pageSize?: number;
};

export type AcademicReportFixture = {
  columns: string[];
  rows: Record<string, string | number | null>[];
  totalRows?: number;
  page?: number;
  pageSize?: number;
};

type GraphqlRequestBody = {
  operationName?: string;
  variables?: { filters?: AcademicReportFilters };
};

export function academicReportGraphql(
  resolveReport: (filters: AcademicReportFilters) => AcademicReportFixture,
  semesters: { id: string; name: string }[] = [],
) {
  return ({ body }: Pick<FakeRequest, "body">): FakeResponse => {
    const request =
      typeof body === "object" && body !== null
        ? (body as GraphqlRequestBody)
        : {};

    if (request.operationName === "AcademicReportSemesters") {
      return { body: { data: { academicReportSemesters: semesters } } };
    }

    if (request.operationName !== "AcademicReport") {
      return { body: { errors: [{ message: "Operación GraphQL no simulada" }] } };
    }

    const report = resolveReport(request.variables?.filters ?? {});
    return {
      body: {
        data: {
          academicReport: {
            columns: report.columns,
            rows: report.rows.map((row) => ({
              values: report.columns.map((column) => row[column] ?? null),
            })),
            totalRows: report.totalRows ?? report.rows.length,
            page: report.page ?? null,
            pageSize: report.pageSize ?? null,
          },
        },
      },
    };
  };
}
