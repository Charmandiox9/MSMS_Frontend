"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  FileText,
  FlaskConical,
  FolderKanban,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { createApiGraphqlClient } from "@/lib/graphql-client";
import { ACADEMIC_CHARTS, unpackReport } from "@/lib/academic-analytics";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { PageSkeleton } from "@/components/ui/LoadingSkeletons";
import {
  DepartmentChart,
  DistributionChart,
  PaymentChart,
  TrendChart,
} from "./AcademicChartPanels";

type Row = Record<string, string | number | null>;
type Dataset = { columns: string[]; rows: Row[] };
const CHART_RETRY_DELAY_MS = 350;
type ChartData = {
  projectsByDepartment: { label: string; value: number }[];
  publicationsByDepartment: { label: string; value: number }[];
  projects: Dataset;
  research: Dataset;
  researchOutputs: Dataset;
  hourlyContracts: Dataset;
};
type Semester = { id: string; name: string };
function aggregate(
  rows: Row[],
  key: string,
  amountKey?: string,
  includeZeroValues = false,
) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const label = String(row[key] ?? "Sin informar");
    const value = amountKey ? Number(row[amountKey] ?? 0) : 1;
    totals.set(
      label,
      (totals.get(label) ?? 0) + (Number.isFinite(value) ? value : 0),
    );
  }
  return [...totals]
    .map(([label, value]) => ({ label, value }))
    .filter(({ value }) => includeZeroValues || value > 0)
    .sort((a, b) => b.value - a.value);
}

export default function AcademicCharts() {
  const t = useTranslations("ChartsPage");
  const router = useRouter();
  const { activeRole } = useActiveRole();
  const [graphqlClient] = useState(createApiGraphqlClient);
  const allowed =
    activeRole === "SYSTEM_ADMIN" ||
    activeRole === "ACADEMIC_SECRETARY" ||
    activeRole === "ACADEMIC_PROCESS_ANALYST";
  const [year, setYear] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [projectStatusFilter, setProjectStatusFilter] = useState("");
  const [outputKindFilter, setOutputKindFilter] = useState("");
  const [hourlyComponentFilter, setHourlyComponentFilter] = useState("");
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [yearOptions, setYearOptions] = useState<string[]>([]);
  const [data, setData] = useState<ChartData | null>(null);
  const [retry, setRetry] = useState(0);
  const queryKey = JSON.stringify({
    allowed,
    year,
    startsOn,
    endsOn,
    semesterId,
    retry,
  });
  const [queryState, setQueryState] = useState<{
    key: string;
    status: "success" | "error";
  } | null>(null);
  const currentQueryState =
    queryState?.key === queryKey ? queryState : null;
  const loading = allowed && currentQueryState === null;
  const error = currentQueryState?.status === "error";
  const selectYear = (value: string) => {
    if (!/^\d{4}$/.test(value) || Number(value) < 1900 || Number(value) > 2200)
      return;
    setYear((current) => (current === value ? "" : value));
  };

  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    const requestCharts = () =>
      graphqlClient.query({
        query: ACADEMIC_CHARTS,
        variables: {
          filters: {
            ...(year ? { reportingYear: Number(year) } : {}),
            ...(startsOn ? { startsOn } : {}),
            ...(endsOn ? { endsOn } : {}),
            ...(semesterId ? { semesterId } : {}),
          },
        },
        fetchPolicy: "no-cache",
        context: { fetchOptions: { signal: controller.signal } },
      });
    const loadCharts = async () => {
      let result: Awaited<ReturnType<typeof requestCharts>>;
      try {
        try {
          result = await requestCharts();
        } catch {
          if (controller.signal.aborted) return;
          await new Promise<void>((resolve) => {
            const timeout = window.setTimeout(() => {
              controller.signal.removeEventListener("abort", cancelRetry);
              resolve();
            }, CHART_RETRY_DELAY_MS);
            const cancelRetry = () => {
              window.clearTimeout(timeout);
              resolve();
            };
            controller.signal.addEventListener("abort", cancelRetry, {
              once: true,
            });
          });
          if (controller.signal.aborted) return;
          result = await requestCharts();
        }
        if (controller.signal.aborted) return;
        if (!result.data?.academicCharts) throw new Error("EMPTY_RESPONSE");
        const summary = result.data.academicCharts;
        const projects = unpackReport(summary.projects);
        setData({
          projectsByDepartment: summary.projectsByDepartment
            .map((item) => ({
              label: item.label || t("unassignedDepartment"),
              value: Number(item.value),
            }))
            .filter(({ value }) => value > 0),
          publicationsByDepartment: summary.publicationsByDepartment.map(
            (item) => ({
              label: item.label || t("unassignedDepartment"),
              value: Number(item.value),
            }),
          ).filter(({ value }) => value > 0),
          projects,
          research: {
            columns: [],
            rows: summary.researchByYear.map(({ label, value }) => ({
              year: label || t("unknownDate"),
              count: Number(value),
            })),
          },
          researchOutputs: { columns: [], rows: summary.outputs },
          hourlyContracts: {
            columns: [],
            rows: summary.hourlyByComponent.map(({ label, value, count }) => ({
              component: label,
              estimatedPaymentClp: value,
              count,
            })),
          },
        });
        setSemesters(summary.semesters);
        if (!year) {
          const availableYears = new Set([
            ...summary.researchByYear.map(({ label }) => label),
            ...summary.outputs.map(({ reportingYear }) =>
              String(reportingYear),
            ),
            ...projects.rows.map((row) => String(row.reportingYear ?? "")),
          ]);
          setYearOptions(
            [...availableYears]
              .filter((value) => /^\d{4}$/u.test(value))
              .sort((a, b) => Number(b) - Number(a)),
          );
        }
        setQueryState({ key: queryKey, status: "success" });
      } catch {
        if (!controller.signal.aborted) {
          setData(null);
          setQueryState({ key: queryKey, status: "error" });
        }
      }
    };
    void loadCharts();
    return () => controller.abort();
  }, [allowed, graphqlClient, year, startsOn, endsOn, semesterId, retry, t, queryKey]);

  const visibleProjectRows = useMemo(
    () =>
      (data?.projects.rows ?? []).filter(
        (row) => !projectStatusFilter || row.status === projectStatusFilter,
      ),
    [data, projectStatusFilter],
  );
  const visibleOutputRows = useMemo(
    () =>
      (data?.researchOutputs.rows ?? []).filter(
        (row) => !outputKindFilter || row.kind === outputKindFilter,
      ),
    [data, outputKindFilter],
  );
  const visibleHourlyRows = useMemo(
    () =>
      (data?.hourlyContracts.rows ?? []).filter(
        (row) =>
          !hourlyComponentFilter || row.component === hourlyComponentFilter,
      ),
    [data, hourlyComponentFilter],
  );
  const charts = useMemo(() => {
    if (!data) return null;
    return {
      projectStatuses: aggregate(data.projects.rows, "status"),
      outputKinds: aggregate(data.researchOutputs.rows, "kind", "count"),
      outputsByYear: aggregate(visibleOutputRows, "reportingYear", "count"),
      researchByYear: aggregate(
        data.research.rows.filter((row) => /^\d{4}$/u.test(String(row.year))),
        "year",
        "count",
      ),
      hourlyByComponent: aggregate(
        data.hourlyContracts.rows,
        "component",
        "estimatedPaymentClp",
        true,
      ),
    };
  }, [data, visibleOutputRows]);
  const hasChartFilters = Boolean(
    year ||
      startsOn ||
      endsOn ||
      semesterId ||
      projectStatusFilter ||
      outputKindFilter ||
      hourlyComponentFilter,
  );
  const metrics: { Icon: LucideIcon; label: string; value: number }[] = data
    ? [
        {
          Icon: FolderKanban,
          label: t("projects"),
          value: visibleProjectRows.length,
        },
        {
          Icon: FlaskConical,
          label: t("research"),
          value: data.research.rows.reduce(
            (sum, row) => sum + Number(row.count ?? 0),
            0,
          ),
        },
        {
          Icon: BookOpen,
          label: t("outputs"),
          value: visibleOutputRows.reduce(
            (sum, row) => sum + Number(row.count ?? 0),
            0,
          ),
        },
        {
          Icon: Wallet,
          label: t("hourlyContracts"),
          value: visibleHourlyRows.reduce(
            (sum, row) => sum + Number(row.count ?? 0),
            0,
          ),
        },
      ]
    : [];

  if (!activeRole) return <PageSkeleton label={t("loading")} layout="analytics" actionCount={0} />;
  if (!allowed)
    return (
      <p role="alert" className="py-12 text-muted-foreground">
        {t("access")}
      </p>
    );
  return (
    <section className="space-y-6">
      <DashboardPageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        badge={<BarChart3 aria-hidden="true" className="size-7 text-primary" />}
        actions={
          <Button
            variant="secondary"
            onClick={() => router.push("/dashboard/reports?dataset=pduIndicators")}
          >
            <FileText aria-hidden="true" className="size-4" />
            {t("pduReport")}
          </Button>
        }
      />
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("year")}
          <Select value={year} onChange={(event) => setYear(event.target.value)}>
            <option value="">{t("allYears")}</option>
            {yearOptions.map((availableYear) => (
              <option key={availableYear} value={availableYear}>
                {availableYear}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("semester")}
          <Select
            value={semesterId}
            onChange={(event) => setSemesterId(event.target.value)}
          >
            <option value="">{t("allSemesters")}</option>
            {semesters.map((semester) => (
              <option key={semester.id} value={semester.id}>
                {semester.name}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("projectsFrom")}
          <Input
            type="date"
            max={endsOn || undefined}
            value={startsOn}
            onChange={(event) => setStartsOn(event.target.value)}
          />
        </label>
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("projectsTo")}
          <Input
            type="date"
            min={startsOn || undefined}
            value={endsOn}
            onChange={(event) => setEndsOn(event.target.value)}
          />
        </label>
      </div>
      {hasChartFilters && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm"
          role="status"
        >
          <span className="font-semibold">{t("activeChartFilters")}</span>
          {year && (
            <span className="rounded-full bg-background px-3 py-1">
              {t("year")}: {year}
            </span>
          )}
          {semesterId && (
            <span className="rounded-full bg-background px-3 py-1">
              {t("semester")}: {semesters.find((item) => item.id === semesterId)?.name}
            </span>
          )}
          {startsOn && (
            <span className="rounded-full bg-background px-3 py-1">
              {t("projectsFrom")}: {startsOn}
            </span>
          )}
          {endsOn && (
            <span className="rounded-full bg-background px-3 py-1">
              {t("projectsTo")}: {endsOn}
            </span>
          )}
          {projectStatusFilter && (
            <span className="rounded-full bg-background px-3 py-1">
              {t("statuses." + projectStatusFilter)}{" "}
            </span>
          )}
          {outputKindFilter && (
            <span className="rounded-full bg-background px-3 py-1">
              {t("kinds." + outputKindFilter)}
            </span>
          )}
          {hourlyComponentFilter && (
            <span className="rounded-full bg-background px-3 py-1">
              {t(`components.${hourlyComponentFilter}`)}
            </span>
          )}
          <Button
            variant="tertiary"
            className="sm:ml-auto"
            onClick={() => {
              setYear("");
              setStartsOn("");
              setEndsOn("");
              setSemesterId("");
              setProjectStatusFilter("");
              setOutputKindFilter("");
              setHourlyComponentFilter("");
            }}
          >
            {t("clearChartFilters")}
          </Button>
        </div>
      )}
      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 p-5 text-destructive"
        >
          {t("error")}{" "}
          <Button
            variant="tertiary"
            onClick={() => setRetry((value) => value + 1)}
          >
            {t("retry")}
          </Button>
        </div>
      ) : loading || !data || !charts ? (
        <div
          role="status"
          className="rounded-2xl border border-border bg-card p-10 text-center text-sm text-muted-foreground"
        >
          {t("loading")}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(({ Icon, label, value }) => (
              <article
                key={label}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <Icon className="h-5 w-5 text-primary" />
                  {label}
                </div>
                <p className="mt-4 text-3xl font-black tabular-nums">
                  {new Intl.NumberFormat("es-CL").format(value)}
                </p>
              </article>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <DepartmentChart
              title={t("projectsByDepartment")}
              values={data.projectsByDepartment}
              empty={t("empty")}
            />
            <DepartmentChart
              title={t("publicationsByDepartment")}
              values={data.publicationsByDepartment}
              empty={t("empty")}
            />
            <DistributionChart
              title={t("projectStatuses")}
              values={charts.projectStatuses}
              empty={t("empty")}
              formatLabel={(label) => t(`statuses.${label}`)}
              selectedLabel={projectStatusFilter}
              onSelect={(label) =>
                setProjectStatusFilter((current) =>
                  current === label ? "" : label,
                )
              }
            />
            <DistributionChart
              title={t("outputKinds")}
              values={charts.outputKinds}
              empty={t("empty")}
              formatLabel={(label) => t(`kinds.${label}`)}
              selectedLabel={outputKindFilter}
              onSelect={(label) =>
                setOutputKindFilter((current) =>
                  current === label ? "" : label,
                )
              }
            />
            <TrendChart
              title={t("researchAndOutputsTrend")}
              researchValues={charts.researchByYear}
              outputValues={charts.outputsByYear}
              researchLabel={t("research")}
              outputLabel={t("outputs")}
              empty={t("empty")}
              selectedYear={year}
              onYearSelect={selectYear}
            />
            <PaymentChart
              title={t("hourlyByComponent")}
              values={charts.hourlyByComponent}
              empty={t("empty")}
              formatLabel={(label) => t(`components.${label}`)}
              selectedComponent={hourlyComponentFilter}
              onSelect={(label) =>
                setHourlyComponentFilter((current) =>
                  current === label ? "" : label,
                )
              }
            />
          </div>
        </>
      )}
    </section>
  );
}
