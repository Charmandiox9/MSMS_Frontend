"use client";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import PaginationControls from "@/components/ui/PaginationControls";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, Download, FileDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { apiFetch, apiFetchFile } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { renderPrintableReport } from "@/lib/print-report";
import {
  renderPrintablePduReport,
  waitForPrintableReportImages,
} from "@/lib/pdu-report-document";
import {
  summarizePduCohorts,
  summarizePduIndicators,
} from "@/lib/pdu-analysis";
import { PDU_REPORT_BRANDING } from "@/config/pdu-report-branding";
import { withBasePath } from "@/lib/base-path";
import { createApiGraphqlClient } from '@/lib/graphql-client';
import { ACADEMIC_REPORT, REPORT_SEMESTERS, unpackReport, type ReportFilters } from '@/lib/academic-analytics';
import { createCsv, downloadCsv } from "@/lib/csv";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { useRouter } from "@/i18n/routing";
import {
  PageSkeleton,
  SkeletonStatus,
  TableSkeleton,
} from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";

const datasets = [
  "assistantships",
  "assistants",
  "teachers",
  "courses",
  "assignments",
  "semesters",
  "projects",
  "research",
  "researchOutputs",
  "hourlyContracts",
  "pduIndicators",
] as const;
type ReportDataset = (typeof datasets)[number];
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
type Report = {
  columns: string[];
  rows: Record<string, string | number | null>[];
  totalRows?: number;
};

const reportColumns = {
  outcomes: [
    "career",
    "admissionPeriod",
    "admittedStudents",
    "retainedNextYearStudents",
    "retentionRatePercent",
    "graduatedStudents",
    "graduationRatePercent",
    "averageAcademicYearsToGraduation",
  ],
  curriculum: [
    "career",
    "admissionPeriod",
    "graduatesMeasuredForCurriculumDuration",
    "graduatesWithinCurriculumDuration",
    "graduationWithinCurriculumDurationPercent",
    "graduatesWithoutDefenseDate",
  ],
} as const;

function normalizedCareerName(value: unknown) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("es");
}

function PduAnalysisSkeleton() {
  const t = useTranslations("ReportsPage");
  return (
    <section className="space-y-4" aria-labelledby="pdu-chart-section-title">
      <header className="space-y-2">
        <h2
          id="pdu-chart-section-title"
          className="text-xl font-bold text-foreground"
        >
          {t("pduChartSectionTitle")}
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {t("pduNote")}
        </p>
      </header>
      <SkeletonStatus label={t("pduChartsLoading")}>
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1, 2].map((chart) => (
            <div
              key={chart}
              className={`space-y-5 rounded-2xl border border-border bg-card p-5 ${chart === 2 ? "lg:col-span-2" : ""}`}
            >
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-72 w-full" />
            </div>
          ))}
        </div>
      </SkeletonStatus>
    </section>
  );
}

const PduAnalysisCharts = dynamic(() => import("./PduAnalysisCharts"), {
  loading: PduAnalysisSkeleton,
  ssr: false,
});

export default function AcademicReports({
  initialDataset,
  pduAnalysisOnly = false,
}: {
  initialDataset?: ReportDataset;
  pduAnalysisOnly?: boolean;
}) {
  const t = useTranslations("ReportsPage");
  const locale = useLocale();
  const router = useRouter();
  const { activeRole } = useActiveRole();
  const [graphqlClient] = useState(createApiGraphqlClient);
  const allowed =
    activeRole === "SYSTEM_ADMIN" ||
    activeRole === "ACADEMIC_SECRETARY" ||
    activeRole === "ACADEMIC_PROCESS_ANALYST";
  const [dataset, setDataset] = useState<ReportDataset>(
    initialDataset ?? "assistantships",
  );
  const [semesterId, setSemesterId] = useState("");
  const [reportingYear, setReportingYear] = useState("");
  const [pduYears, setPduYears] = useState<string[]>([]);
  const [semesters, setSemesters] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [search, setSearch] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const baseQuery = new URLSearchParams({
    dataset,
    ...(semesterId && dataset !== "pduIndicators" ? { semesterId } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(reportingYear ? { reportingYear } : {}),
  }).toString();
  const isDatabasePaged = ["projects", "research", "researchOutputs"].includes(
    dataset,
  );
  const query = new URLSearchParams(baseQuery);
  if (isDatabasePaged) {
    query.set("page", String(page));
    query.set("pageSize", "20");
  }
  const queryString = query.toString();
  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    const params = new URLSearchParams(queryString);
    const filters: ReportFilters = { dataset: params.get('dataset') ?? 'assistantships' };
    for (const key of ['semesterId', 'search'] as const) {
      const value = params.get(key);
      if (value) filters[key] = value;
    }
    for (const key of ['reportingYear', 'page', 'pageSize'] as const) {
      const value = params.get(key);
      if (value) filters[key] = Number(value);
    }
    const timer = setTimeout(() => {
      setLoading(true);
      setError(false);
      void Promise.all([
        graphqlClient.query({ query: ACADEMIC_REPORT, variables: { filters }, fetchPolicy: 'no-cache', context: { fetchOptions: { signal: controller.signal } } }),
        graphqlClient.query({ query: REPORT_SEMESTERS, fetchPolicy: 'cache-first', context: { fetchOptions: { signal: controller.signal } } }),
      ])
        .then(([data, options]) => {
          if (!controller.signal.aborted) {
            if (!data.data || !options.data) throw new Error('EMPTY_RESPONSE');
            const nextReport = unpackReport(data.data.academicReport);
            setReport(nextReport);
            if (
              params.get("dataset") === "pduIndicators" &&
              !params.has("reportingYear") &&
              !params.get("search")
            ) {
              setPduYears(
                [
                  ...new Set(
                    nextReport.rows.flatMap((row) => {
                      const period = row.admissionPeriod;
                      if (typeof period !== "string" && typeof period !== "number")
                        return [];
                      const match = /^(\d{4})(?:10|20)$/.exec(String(period));
                      return match ? [match[1]] : [];
                    }),
                  ),
                ].sort((left, right) => right.localeCompare(left)),
              );
            }
            setSemesters(options.data.academicReportSemesters);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setError(true);
            setReport(null);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [allowed, graphqlClient, queryString, retry]);
  const value = (row: Report["rows"][number], column: string) => {
    const raw = row[column];
    if (raw === null || raw === undefined) return "—";
    if (
      [
        "totalAmount",
        "vraContribution",
        "vridtContribution",
        "recoveryAmount",
        "facultyContribution",
        "depreciationAmount",
        "profitabilityAmount",
        "hourlyRateClp",
        "monthlyAmountClp",
        "estimatedPaymentClp",
      ].includes(column)
    ) {
      const currency = column.endsWith("Clp")
        ? "CLP"
        : String(row.currency ?? "CLP");
      const amount = Number(raw);
      if (Number.isFinite(amount))
        return new Intl.NumberFormat("es-CL", {
          style: "currency",
          currency,
          maximumFractionDigits: currency === "CLP" ? 0 : 2,
        }).format(amount);
    }
    return column === "status" && (raw === "ACTIVE" || raw === "INACTIVE")
      ? t(`statuses.${raw}`)
      : String(raw ?? "—");
  };
  const exportReport = async () => {
    if (exporting || exportingExcel) return;
    setExporting(true);
    try {
      const operation = apiFetch<Report>(
        `/academic/reports/export?${baseQuery}`,
      ).then((data) => {
        const translated = data.rows.map((row) =>
          Object.fromEntries(
            data.columns.map((column) => [
              column,
              row[column] === null ? "" : value(row, column),
            ]),
          ),
        );
        downloadCsv(
          `${dataset}-${semesterId || "all"}.csv`,
          createCsv(
            data.columns,
            translated,
            data.columns.map((column) => t(`columns.${column}`)),
          ),
        );
      });
      toast.promise(operation, {
        loading: t("exporting"),
        success: t("exported"),
        error: t("error"),
      });
      await operation;
    } catch {
      /* Feedback is supplied by the toast. */
    } finally {
      setExporting(false);
    }
  };
  const exportReportExcel = async () => {
    if (exporting || exportingExcel || !report) return;
    setExportingExcel(true);
    try {
      const params = new URLSearchParams(baseQuery);
      params.set(
        "labels",
        JSON.stringify(report.columns.map((column) => t(`columns.${column}`))),
      );
      const file = await apiFetchFile(
        `/academic/reports/export.xlsx?${params}`,
        XLSX_MIME,
      );
      downloadBlob(`${dataset}-${semesterId || "all"}.xlsx`, file);
      toast.success(t("exported"));
    } catch {
      toast.error(t("error"));
    } finally {
      setExportingExcel(false);
    }
  };
  const exportReportPdf = async () => {
    if (exporting || exportingExcel || exportingPdf) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(t("pdfPopupBlocked"));
      return;
    }
    printWindow.opener = null;
    setExportingPdf(true);
    try {
      const data = await apiFetch<Report>(
        `/academic/reports/export?${baseQuery}`,
      );
      const isPduReport = dataset === "pduIndicators";
      const title = isPduReport
        ? t("pduDocumentTitle")
        : `${t("title")} · ${t(`datasets.${dataset}`)}`;
      const headers = data.columns.map((column) => t(`columns.${column}`));
      const rows = data.rows.map((row) =>
        data.columns.map((column) =>
          row[column] === null ? "" : value(row, column),
        ),
      );
      if (isPduReport) {
        const summary = summarizePduIndicators(data.rows);
        const numberFormatter = new Intl.NumberFormat(locale, {
          maximumFractionDigits: 0,
        });
        const percentage = (metric: number | null) =>
          metric === null
            ? t("pduMetricUnavailable")
            : `${new Intl.NumberFormat(locale, {
                maximumFractionDigits: 1,
              }).format(metric)}%`;
        const table = (columns: readonly string[], sectionTitle: string) => ({
          title: sectionTitle,
          headers: columns.map((column) => t(`columns.${column}`)),
          rows: data.rows.map((row) =>
            columns.map((column) =>
              row[column] === null ? "" : value(row, column),
            ),
          ),
        });
        const includedCareers = new Set(
          data.rows.map((row) => normalizedCareerName(row.career)),
        );
        const resolveLogo = (logo: (typeof PDU_REPORT_BRANDING.careerLogos)[number]) => ({
          ...logo,
          src: new URL(withBasePath(logo.src), window.location.origin).toString(),
        });
        const careerLogos = PDU_REPORT_BRANDING.careerLogos
          .filter(
            (logo) =>
              logo.careerName &&
              includedCareers.has(normalizedCareerName(logo.careerName)),
          )
          .map(resolveLogo);
        const facultyLogo = PDU_REPORT_BRANDING.facultyLogo
          ? resolveLogo(PDU_REPORT_BRANDING.facultyLogo)
          : undefined;

        renderPrintablePduReport(printWindow.document, {
          locale,
          metadata: [
            reportingYear
              ? t("pduYearPeriod", { year: reportingYear })
              : t("pduAllPeriods"),
            ...(search.trim()
              ? [t("pduCareerFilter", { search: search.trim() })]
              : []),
            t("pduGeneratedAt", {
              date: new Intl.DateTimeFormat(locale, {
                dateStyle: "long",
                timeStyle: "short",
              }).format(new Date()),
            }),
          ],
          copy: {
            platformDescriptor: t("pduReportPlatformDescriptor"),
            eyebrow: t("pduEyebrow"),
            title,
            subtitle: t("pduDocumentSubtitle"),
            summary: t("pduDocumentSummary"),
            facultyLogoPlaceholder: t("pduReportFacultyPlaceholder"),
            careerLogosLabel: t("pduReportCareerLogos"),
            careerLogosPlaceholder: t("pduReportCareersPlaceholder"),
            scopeNote: t("pduNote"),
            metricsHeading: t("pduReportMetricsHeading"),
            admittedMetric: t("pduAdmittedSeries"),
            retentionMetric: t("pduRetentionMetric"),
            graduationMetric: t("pduGraduationSeries"),
            curriculumMetric: t("pduCurriculumMetric"),
            chartsHeading: t("pduChartSectionTitle"),
            admittedChartTitle: t("pduAdmittedChartTitle"),
            admittedSeries: t("pduAdmittedSeries"),
            retentionChartTitle: t("pduRetentionChartTitle"),
            retentionSeries: t("pduRetentionSeries"),
            retentionUnavailable: t("pduRetentionUnavailable"),
            graduationChartTitle: t("pduGraduationChartTitle"),
            graduationSeries: t("pduGraduationSeries"),
            curriculumSeries: t("pduCurriculumDurationSeries"),
            dataHeading: t("pduReportDataHeading"),
            dataDescription: t("pduTableDescription"),
            methodologyTitle: t("pduMethodologyTitle"),
            methodologyParagraphs: [
              t("pduMethodologyCohort"),
              t("pduMethodologyRetention"),
              t("pduMethodologyGraduation"),
              t("pduMethodologyDuration"),
              t("pduMethodologyCurriculum"),
            ],
            limitationsTitle: t("pduLimitationsTitle"),
            limitationParagraphs: [
              t("pduDocumentLimitations"),
              t("pduNote"),
            ],
            empty: t("empty"),
          },
          metrics: [
            {
              label: t("pduAdmittedSeries"),
              value: numberFormatter.format(summary.admittedStudents),
            },
            {
              label: t("pduRetentionMetric"),
              value: percentage(summary.retentionPercent),
            },
            {
              label: t("pduGraduationSeries"),
              value: percentage(summary.graduationPercent),
            },
            {
              label: t("pduCurriculumMetric"),
              value: percentage(summary.curriculumDurationPercent),
            },
          ],
          cohorts: summarizePduCohorts(data.rows),
          outcomeTable: table(
            reportColumns.outcomes,
            t("pduReportOutcomesTable"),
          ),
          curriculumTable: table(
            reportColumns.curriculum,
            t("pduReportCurriculumTable"),
          ),
          facultyLogo,
          careerLogos,
        });
        await waitForPrintableReportImages(printWindow.document);
      } else {
        renderPrintableReport(
          printWindow.document,
          title,
          headers,
          rows,
        );
      }
      printWindow.focus();
      printWindow.print();
    } catch {
      printWindow.close();
      toast.error(t("error"));
    } finally {
      setExportingPdf(false);
    }
  };
  if (!activeRole) return <PageSkeleton label={t("loading")} layout="table" actionCount={1} filterCount={4} filterColumnsClassName="md:grid-cols-4" tableColumns={6} />;
  if (!allowed)
    return (
      <p role="alert" className="py-12 text-muted-foreground">
        {t("access")}
      </p>
    );
  const rowCount = report?.totalRows ?? report?.rows.length ?? 0;
  const pages = Math.max(1, Math.ceil(rowCount / 20));
  const visibleRows = isDatabasePaged
    ? (report?.rows ?? [])
    : (report?.rows.slice((page - 1) * 20, page * 20) ?? []);
  const supportsYear = [
    "projects",
    "research",
    "researchOutputs",
    "hourlyContracts",
    "pduIndicators",
  ].includes(dataset);
  const supportsSemester = dataset !== "pduIndicators";
  const isPduReport = dataset === "pduIndicators";
  return (
    <section className="space-y-6">
      <DashboardPageHeader
        eyebrow={isPduReport ? t("pduEyebrow") : undefined}
        title={isPduReport ? t("pduPageTitle") : t("title")}
        subtitle={isPduReport ? t("pduPageSubtitle") : t("subtitle")}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
            {isPduReport && (
              <Button
                variant="tertiary"
                onClick={() => router.push("/dashboard/charts")}
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
                {t("pduBackToCharts")}
              </Button>
            )}
            <Button
              variant={isPduReport ? "secondary" : "primary"}
              loading={exporting}
              disabled={loading || error || !report?.rows.length || exportingExcel || exportingPdf}
              onClick={() => void exportReport()}
            >
              {!exporting && <Download aria-hidden="true" className="size-4" />}
              {t("export")}
            </Button>
            <Button
              variant="secondary"
              loading={exportingExcel}
              disabled={loading || error || !report?.rows.length || exporting || exportingPdf}
              onClick={() => void exportReportExcel()}
            >
              {!exportingExcel && <Download aria-hidden="true" className="size-4" />}
              {t("exportExcel")}
            </Button>
            <Button
              variant={isPduReport ? "primary" : "secondary"}
              loading={exportingPdf}
              disabled={loading || error || !report?.rows.length || exporting || exportingExcel}
              onClick={() => void exportReportPdf()}
            >
              {!exportingPdf && <FileDown aria-hidden="true" className="size-4" />}
              {dataset === "pduIndicators"
                ? t("pduDocumentAction")
                : t("exportPdf")}
            </Button>
          </div>
        }
      />
      <div
        className={`grid gap-3 rounded-2xl border border-border bg-card p-4 ${pduAnalysisOnly ? "sm:grid-cols-2" : "md:grid-cols-4"}`}
      >
        {!pduAnalysisOnly && (
          <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
            {t("dataset")}
            <Select
              value={dataset}
              onChange={(event) => {
                setPage(1);
                setDataset(event.target.value as typeof dataset);
              }}
            >
              {datasets.map((item) => (
                <option key={item} value={item}>
                  {t(`datasets.${item}`)}
                </option>
              ))}
            </Select>
          </label>
        )}
        {supportsSemester && (
          <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
            {t("semester")}
            <Select
              value={semesterId}
              onChange={(event) => {
                setPage(1);
                setSemesterId(event.target.value);
              }}
            >
              <option value="">{t("allSemesters")}</option>
              {semesters.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </label>
        )}
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("search")}
          <Input
            type="search"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
          />
        </label>
        {supportsYear && (
          <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
            {isPduReport ? t("pduYearFilter") : t("year")}
            {isPduReport ? (
              <Select
                value={reportingYear}
                onChange={(event) => {
                  setPage(1);
                  setReportingYear(event.target.value);
                }}
              >
                <option value="">{t("pduAllYears")}</option>
                {pduYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                type="number"
                min={1900}
                max={2200}
                value={reportingYear}
                onChange={(event) => {
                  setPage(1);
                  setReportingYear(event.target.value);
                }}
              />
            )}
          </label>
        )}
      </div>
      {isPduReport && !error && !loading && !!report?.rows.length && (
        <PduAnalysisCharts rows={report.rows} />
      )}
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 p-5 text-destructive"
        >
          {t("error")}
          <Button
            variant="tertiary"
            onClick={() => setRetry((current) => current + 1)}
          >
            {t("retry")}
          </Button>
        </div>
      ) : loading ? (
        <>
          {isPduReport && <PduAnalysisSkeleton />}
          <TableSkeleton columns={6} label={t("loading")} />
        </>
      ) : !report?.rows.length ? (
        <p className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <>
          {isPduReport && (
            <header className="space-y-1">
              <h2 className="text-xl font-bold text-foreground">
                {t("pduTableTitle")}
              </h2>
              <p className="max-w-prose text-sm text-muted-foreground">
                {t("pduTableDescription")}
              </p>
            </header>
          )}
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{t(`datasets.${dataset}`)}</caption>
                <thead className="bg-muted text-xs text-muted-foreground">
                  <tr>
                    {report.columns.map((column) => (
                      <th
                        key={column}
                        scope="col"
                        className="whitespace-nowrap px-4 py-3"
                      >
                        {t(`columns.${column}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleRows.map((row, index) => (
                    <tr key={index}>
                      {report.columns.map((column) => (
                        <td
                          key={column}
                          className="min-w-32 px-4 py-3 text-foreground"
                        >
                          {value(row, column)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls
              variant="tableFooter"
              page={page}
              totalPages={pages}
              onPageChange={setPage}
              totalItems={rowCount}
              showSinglePage
            />
          </div>
        </>
      )}
    </section>
  );
}
