"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpen,
  FlaskConical,
  FolderKanban,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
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
type ChartData = {
  projectsByDepartment: { label: string; value: number }[];
  publicationsByDepartment: { label: string; value: number }[];
  projects: Dataset;
  research: Dataset;
  researchOutputs: Dataset;
  hourlyContracts: Dataset;
};
type Semester = { id: string; name: string };
function aggregate(rows: Row[], key: string, amountKey?: string) {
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
    .sort((a, b) => b.value - a.value);
}

export default function AcademicCharts() {
  const t = useTranslations("ChartsPage");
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
    void graphqlClient
      .query({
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
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        if (!result.data) throw new Error("EMPTY_RESPONSE");
        const summary = result.data.academicCharts;
        setData({
          projectsByDepartment: summary.projectsByDepartment.map((item) => ({
            label: item.label || t("unassignedDepartment"),
            value: Number(item.value),
          })),
          publicationsByDepartment: summary.publicationsByDepartment.map(
            (item) => ({
              label: item.label || t("unassignedDepartment"),
              value: Number(item.value),
            }),
          ),
          projects: unpackReport(summary.projects),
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
        setQueryState({ key: queryKey, status: "success" });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setData(null);
          setQueryState({ key: queryKey, status: "error" });
        }
      });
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
      researchByYear: aggregate(data.research.rows, "year", "count"),
      hourlyByComponent: aggregate(
        visibleHourlyRows,
        "component",
        "estimatedPaymentClp",
      ),
    };
  }, [data, visibleOutputRows, visibleHourlyRows]);
  const hasChartFilters = Boolean(
    year || projectStatusFilter || outputKindFilter || hourlyComponentFilter,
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
      />
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid gap-2 text-xs font-semibold text-muted-foreground">
          {t("year")}
          <Input
            type="number"
            min={1900}
            max={2200}
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />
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
