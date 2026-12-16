"use client";

import { useEffect, useId, useState } from "react";
import {
  MetricsSkeleton,
  PageSkeleton,
  TableSkeleton,
} from "@/components/ui/LoadingSkeletons";
import { AssistantshipBudgetSkeleton } from "@/components/ui/DashboardPageSkeletonSections";
import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import { ApolloProvider, useQuery } from "@apollo/client/react";
import {
  CalendarDays,
  ClipboardList,
  Download,
  DollarSign,
  Plus,
  UsersRound,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { apiFetch, apiFetchFile } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import { resolveApiBaseUrl } from "@/lib/runtime-config";
import {
  HISTORY,
  OPTIONS,
  ASSISTANTSHIP_BUDGET,
  type Filters,
  type Assistantship,
} from "../graphql";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Button from "@/components/ui/Button";
import PaginationControls from "@/components/ui/PaginationControls";
import AssistantshipHistoryFilters from "./AssistantshipHistoryFilters";
import {
  assistantshipHistoryExcelLabels,
  downloadAssistantshipHistory,
} from "../assistantship-history-csv";
import AssistantshipsTable from "./AssistantshipsTable";
import AssistantshipDetailModal from "./AssistantshipDetailModal";
import RegisterAssistantshipDialog from "./RegisterAssistantshipDialog";
import AssistantshipTariffsDialog from "./AssistantshipTariffsDialog";
import AssistantshipApplicationsDialog from "./AssistantshipApplicationsDialog";
import AssistantshipLoadReview from "./AssistantshipLoadReview";
import AssistantshipWorkflowGuide from "./AssistantshipWorkflowGuide";
import Modal from "@/components/ui/Modal";
import type { ApplicationDetail } from "../applications";

const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function createClient() {
  return new ApolloClient({
    cache: new InMemoryCache(),
    link: new HttpLink({
      uri: "/api/graphql",
      credentials: "include",
      fetch: async (_uri, options) => {
        const base = await resolveApiBaseUrl();
        if (!base) throw new Error("API_NOT_CONFIGURED");
        return fetch(`${base}/graphql`, options);
      },
    }),
  });
}

export default function AssistantshipsManager() {
  const t = useTranslations("AssistantshipsPage");
  const { activeRole } = useActiveRole();
  const [client] = useState(createClient);

  if (!activeRole) return <PageSkeleton label={t("loading")} layout="assistantships" actionCount={2} />;
  if (
    activeRole !== "TEACHING_SUPPORT_COORDINATOR" &&
    activeRole !== "SYSTEM_ADMIN" &&
    activeRole !== "ACADEMIC_SECRETARY" &&
    activeRole !== "ACADEMIC_PROCESS_ANALYST"
  )
    return (
      <p role="alert" className="py-12 text-center text-muted-foreground">
        {t("errors.ACCESS_DENIED")}
      </p>
    );

  const canManage =
    activeRole === "TEACHING_SUPPORT_COORDINATOR" ||
    activeRole === "SYSTEM_ADMIN" ||
    activeRole === "ACADEMIC_PROCESS_ANALYST";

  return (
    <ApolloProvider client={client}>
      <AssistantshipsWorkspace canManage={canManage} />
    </ApolloProvider>
  );
}

export function AssistantshipsWorkspace({ canManage }: { canManage: boolean }) {
  const t = useTranslations("AssistantshipsPage");
  const historyHeadingId = useId();
  const [filters, setFilters] = useState<Filters>({
    search: "",
    page: 1,
    pageSize: 20,
  });
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Assistantship | null>(null);
  const [detailItem, setDetailItem] = useState<Assistantship | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [loadReviewTarget, setLoadReviewTarget] = useState<{
    semesterId: string;
    studentId: string;
    studentName: string;
  } | null>(null);
  const [loadReviewBusy, setLoadReviewBusy] = useState(false);
  const [tariffSemesterId, setTariffSemesterId] = useState<string | null>(null);
  const [applicationsOpen, setApplicationsOpen] = useState(false);
  const [applicationReviewId, setApplicationReviewId] = useState<string | null>(null);
  const [registrationApplication, setRegistrationApplication] = useState<ApplicationDetail | null>(null);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const format = useFormatter();

  const options = useQuery(OPTIONS, { fetchPolicy: "network-only" });
  const history = useQuery(HISTORY, {
    variables: { filters },
    fetchPolicy: "network-only",
    notifyOnNetworkStatusChange: true,
  });
  const activeSemester = options.data?.assistantshipOptions.semesters.find((item) => item.isActive);
  const budgetSemesterId = filters.semesterId ?? activeSemester?.id;
  const assistantshipBudget = useQuery(ASSISTANTSHIP_BUDGET, {
    variables: { semesterId: budgetSemesterId ?? "" },
    skip: !budgetSemesterId,
    fetchPolicy: "network-only",
  });

  useEffect(() => {
    const timeout = setTimeout(
      () =>
        setFilters((current) =>
          current.search === search.trim()
            ? current
            : { ...current, search: search.trim(), page: 1 },
        ),
      300,
    );
    return () => clearTimeout(timeout);
  }, [search]);

  const update = (patch: Partial<Filters>) =>
    setFilters((current) => ({ ...current, ...patch, page: 1 }));

  const page = history.data?.assistantships;
  const failed = Boolean(history.error || options.error);
  const busy = history.loading || options.loading;
  const stats = [
    { key: "records", value: page?.total, icon: ClipboardList },
    { key: "assistants", value: page?.assistants, icon: UsersRound },
    { key: "semesters", value: page?.semesters, icon: CalendarDays },
  ];

  const retry = () => {
    void Promise.allSettled([history.refetch(), options.refetch()]);
  };

  const historyExportQuery = () => {
    const query = new URLSearchParams();
    for (const key of ["semesterId", "teacherId", "state", "search"] as const) {
      const value = filters[key];
      if (value) query.set(key, value);
    }
    return query;
  };

  const exportHistoryCsv = async () => {
    if (exportingCsv || exportingExcel || !page?.total) return;
    setExportingCsv(true);
    try {
      const { items } = await apiFetch<{ items: Assistantship[] }>(
        `/assistantships/export?${historyExportQuery()}`,
      );
      if (!items.length) return;
      downloadAssistantshipHistory(
        items,
        options.data?.assistantshipOptions.blocks ?? [],
        t,
      );
      toast.success(t("history.exportSuccess"));
    } catch {
      toast.error(t("history.exportError"));
    } finally {
      setExportingCsv(false);
    }
  };

  const exportHistoryExcel = async () => {
    if (exportingCsv || exportingExcel || !page?.total) return;
    setExportingExcel(true);
    try {
      const query = historyExportQuery();
      query.set("labels", JSON.stringify(assistantshipHistoryExcelLabels(t)));
      query.set(
        "stateLabels",
        JSON.stringify([
          t("states.SCHEDULED"),
          t("states.ACTIVE"),
          t("states.COMPLETED"),
        ]),
      );
      query.set(
        "dayLabels",
        JSON.stringify(Array.from({ length: 7 }, (_, index) => t(`days.${index + 1}`))),
      );
      query.set("noSchedule", t("table.noSchedule"));
      const file = await apiFetchFile(
        `/assistantships/export.xlsx?${query}`,
        XLSX_MIME,
      );
      const date = new Date().toISOString().slice(0, 10);
      downloadBlob(`historial_ayudantias_fcm_${date}.xlsx`, file);
      toast.success(t("history.exportSuccess"));
    } catch {
      toast.error(t("history.exportError"));
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <section className="min-w-0 space-y-6">
      <DashboardPageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            {canManage && budgetSemesterId && (
              <Button
                variant="secondary"
                onClick={() => setTariffSemesterId(budgetSemesterId)}
              >
                <DollarSign className="size-4" aria-hidden="true" />
                {t("tariffs.configure")}
              </Button>
            )}
            {canManage && (
              <Button
                variant="secondary"
                disabled={!options.data || failed}
                onClick={() => {
                  setEditing(null);
                  setRegistrationApplication(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {t("register")}
              </Button>
            )}
          </>
        }
      />

      {canManage && (
        <AssistantshipWorkflowGuide
          onReview={() => {
            setApplicationReviewId(null);
            setApplicationsOpen(true);
          }}
        />
      )}

      {busy ? (
        <MetricsSkeleton
          count={3}
          compact
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          label={t("loading")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map(({ key, value, icon: Icon }) => (
            <div
              key={key}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4"
            >
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  {failed ? "—" : (value ?? 0)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(`stats.${key}`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {budgetSemesterId && assistantshipBudget.loading && !assistantshipBudget.data?.assistantshipBudgetSummary ? (
        <AssistantshipBudgetSkeleton label={t("loading")} />
      ) : null}
      {budgetSemesterId && assistantshipBudget.data?.assistantshipBudgetSummary && (() => {
        const budget = assistantshipBudget.data.assistantshipBudgetSummary;
        const progress = Math.min(Math.max(budget.percentage, 0), 100);
        return (
          <section className="rounded-2xl border border-border bg-card p-4" aria-label={t("budget.title")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-foreground">{t("budget.title")} · {budget.semesterName}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t("budget.amounts", {
                  occupied: format.number(budget.occupiedAmountClp, { style: "currency", currency: "CLP", maximumFractionDigits: 0 }),
                  allocated: format.number(budget.allocatedAmountClp, { style: "currency", currency: "CLP", maximumFractionDigits: 0 }),
                })}</p>
              </div>
              <p className={`text-xl font-black tabular-nums ${budget.percentage > 100 ? "text-destructive" : "text-primary"}`}>{budget.percentage.toLocaleString(undefined, { maximumFractionDigits: 1 })}%</p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={t("budget.title")}>
              <div className={`h-full rounded-full ${budget.percentage > 100 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${progress}%` }} />
            </div>
            {!budget.allocatedAmountClp ? <p className="mt-2 text-sm text-warning">{t("budget.notConfigured")}</p> : null}
            {budget.unpricedCount > 0 ? <p className="mt-2 text-sm text-warning">{t("budget.unpriced", { count: budget.unpricedCount })}</p> : null}
          </section>
        );
      })()}
      {budgetSemesterId && assistantshipBudget.error ? <p role="alert" className="text-sm text-destructive">{t("budget.loadError")}</p> : null}

      <section
        className="overflow-hidden rounded-3xl border border-border bg-card"
        aria-labelledby={historyHeadingId}
      >
        <div className="space-y-5 border-b border-border p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={historyHeadingId} className="text-lg font-bold text-foreground">
                {t("history.title")}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("history.subtitle")}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                loading={exportingCsv}
                disabled={busy || failed || !page?.total || exportingExcel}
                onClick={() => void exportHistoryCsv()}
              >
                {!exportingCsv && <Download className="size-4" aria-hidden="true" />}
                {t("history.exportCsv")}
              </Button>
              <Button
                variant="secondary"
                loading={exportingExcel}
                disabled={busy || failed || !page?.total || exportingCsv}
                onClick={() => void exportHistoryExcel()}
              >
                {!exportingExcel && <Download className="size-4" aria-hidden="true" />}
                {t("history.exportExcel")}
              </Button>
            </div>
          </div>
          <AssistantshipHistoryFilters
            search={search}
            filters={filters}
            options={options.data?.assistantshipOptions}
            onSearchChange={setSearch}
            onFilterChange={update}
          />
        </div>

        {failed ? (
          <div role="alert" className="space-y-3 p-10 text-center">
            <p className="text-sm text-danger">{t("errors.load")}</p>
            <Button variant="secondary" onClick={retry}>
              {t("retry")}
            </Button>
          </div>
        ) : busy ? (
          <TableSkeleton
            columns={6}
            label={t("loading")}
            className="rounded-none border-0"
          />
        ) : page?.items.length ? (
          <>
            <AssistantshipsTable
              items={page.items}
              blocks={options.data?.assistantshipOptions.blocks ?? []}
              onView={(item) => {
                setDetailItem(item);
                setDetailOpen(true);
              }}
              onEdit={canManage ? (item) => {
                setEditing(item);
                setDialogOpen(true);
              } : undefined}
            />
            <PaginationControls
              page={page.page}
              totalPages={page.totalPages}
              onPageChange={(nextPage) =>
                setFilters((current) => ({ ...current, page: nextPage }))
              }
              summary={t("pagination.summary", {
                page: page.page,
                pages: page.totalPages,
                count: page.total,
              })}
              variant="tableFooter"
              showSinglePage
            />
          </>
        ) : (
          <div role="status" className="px-6 py-16 text-center">
            <ClipboardList
              className="mx-auto h-8 w-8 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="mt-4 text-sm font-semibold text-foreground">
              {t("history.empty")}
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs text-muted-foreground">
              {t("history.emptyDescription")}
            </p>
            <Button
              variant="secondary"
              className="mt-4"
              onClick={() => {
                setSearch("");
                setFilters({ search: "", page: 1, pageSize: 20 });
              }}
            >
              {t("filters.clear")}
            </Button>
          </div>
        )}
      </section>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">{t("stats.scope")}</p>
      </div>

      {detailOpen && detailItem && (
        <AssistantshipDetailModal
          isOpen={detailOpen}
          item={detailItem}
          blocks={options.data?.assistantshipOptions.blocks ?? []}
          onClose={() => {
            setDetailOpen(false);
            setDetailItem(null);
          }}
          onEdit={canManage ? (item) => {
            setDetailOpen(false);
            setEditing(item);
            setDialogOpen(true);
          } : undefined}
          onReviewLoad={canManage ? (item) => {
            if (!item.studentId || !item.semesterId) return;
            setDetailOpen(false);
            setDetailItem(null);
            setLoadReviewTarget({
              semesterId: item.semesterId,
              studentId: item.studentId,
              studentName: item.assistantName,
            });
          } : undefined}
        />
      )}

      {canManage && loadReviewTarget && (
        <Modal
          isOpen
          onClose={() => {
            if (!loadReviewBusy) setLoadReviewTarget(null);
          }}
          closeOnEscape={!loadReviewBusy}
          closeOnBackdropClick={!loadReviewBusy}
          showCloseButton={!loadReviewBusy}
          size="2xl"
          title={loadReviewTarget.studentName}
          closeLabel={t("form.close")}
          footer={
            <Button
              variant="tertiary"
              disabled={loadReviewBusy}
              onClick={() => setLoadReviewTarget(null)}
            >
              {t("form.close")}
            </Button>
          }
        >
          <AssistantshipLoadReview
            semesterId={loadReviewTarget.semesterId}
            studentId={loadReviewTarget.studentId}
            onBusy={setLoadReviewBusy}
          />
        </Modal>
      )}

      {canManage && applicationsOpen && (
        <AssistantshipApplicationsDialog
          onClose={() => setApplicationsOpen(false)}
          semesters={options.data?.assistantshipOptions.semesters ?? []}
          initialApplicationId={applicationReviewId}
          canComplete={Boolean(options.data?.assistantshipOptions.semesters.length)}
          onComplete={(application) => {
            setApplicationsOpen(false);
            setEditing(null);
            setRegistrationApplication(application);
            setDialogOpen(true);
          }}
        />
      )}
      {canManage && dialogOpen && options.data && (
        <RegisterAssistantshipDialog
          key={editing?.id ?? registrationApplication?.id ?? "new"}
          initialRecord={editing ?? undefined}
          application={registrationApplication ?? undefined}
          semesters={options.data.assistantshipOptions.semesters}
          careers={options.data.assistantshipOptions.careers}
          blocks={options.data.assistantshipOptions.blocks}
          initialSemesterId={registrationApplication ? undefined : filters.semesterId}
          onClose={() => { setDialogOpen(false); setRegistrationApplication(null); }}
          onRegistered={(semesterId) => {
            if (registrationApplication) {
              setApplicationReviewId(registrationApplication.id);
              setApplicationsOpen(true);
            }
            setDialogOpen(false);
            setRegistrationApplication(null);
            setSearch("");
            const nextFilters = { semesterId, search: "", page: 1, pageSize: 20 };
            // Apollo fetches changed variables automatically. Refresh unchanged queries explicitly.
            if (
              filters.semesterId === semesterId && !filters.teacherId &&
              !filters.state && !filters.search && filters.page === 1 &&
              filters.pageSize === nextFilters.pageSize
            ) {
              void history.refetch().catch(() => undefined);
            } else {
              setFilters(nextFilters);
            }
            if (budgetSemesterId === semesterId) {
              void assistantshipBudget.refetch().catch(() => undefined);
            }
          }}
        />
      )}
      {canManage && tariffSemesterId && options.data && (
        <AssistantshipTariffsDialog
          semesterId={tariffSemesterId}
          semesterName={options.data.assistantshipOptions.semesters.find((item) => item.id === tariffSemesterId)?.name ?? ""}
          onClose={() => setTariffSemesterId(null)}
        />
      )}
    </section>
  );
}
