"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Button from "@/components/ui/Button";
import { useEffect, useState } from "react";
import { CalendarDays, Plus } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { apiFetch } from "@/lib/api";
import { PageSkeleton, SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import SemesterEditor, { type Semester } from "./SemesterEditor";
import SemesterBudgetDialog from "./SemesterBudgetDialog";
import SemesterBudgetSummary from "./SemesterBudgetSummary";

export default function SettingsPage() {
  const t = useTranslations("SemesterSettingsPage");
  const format = useFormatter();
  const { activeRole } = useActiveRole();
  const canManageSemesters =
    activeRole === "SYSTEM_ADMIN" || activeRole === "ACADEMIC_SECRETARY";
  const canManageBudget =
    canManageSemesters || activeRole === "ACADEMIC_PROCESS_ANALYST";
  const [semesters, setSemesters] = useState<Semester[] | "error" | null>(null);
  const [reload, setReload] = useState(0);
  const [budgetRevision, setBudgetRevision] = useState(0);
  const [editor, setEditor] = useState<{ semester: Semester | null } | null>(
    null,
  );
  const [budgetSemester, setBudgetSemester] = useState<Semester | null>(null);

  useEffect(() => {
    if (!canManageBudget) return;
    let current = true;
    apiFetch<Semester[]>("/academic/semesters")
      .then((data) => {
        if (current) setSemesters(data);
      })
      .catch(() => {
        if (current) setSemesters("error");
      });
    return () => {
      current = false;
    };
  }, [canManageBudget, reload]);

  if (activeRole === null) return <PageSkeleton layout="settings" actionCount={1} />;
  if (!canManageBudget)
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        {t("errors.access")}
      </p>
    );

  const active = Array.isArray(semesters)
    ? semesters.find((semester) => semester.isActive)
    : undefined;
  const history = Array.isArray(semesters)
    ? semesters.filter((semester) => !semester.isActive)
    : [];
  const date = (value: string) =>
    format.dateTime(new Date(value), { dateStyle: "medium", timeZone: "UTC" });
  const period = ({ startsOn, endsOn }: Semester) =>
    t("period", { start: date(startsOn), end: date(endsOn) });
  const refresh = () => {
    setReload((key) => key + 1);
  };

  return (
    <div className="max-w-6xl space-y-6">
      <DashboardPageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={canManageSemesters ? (
          <Button
            disabled={semesters === null}
            onClick={() => setEditor({ semester: null })}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("activate")}
          </Button>
        ) : undefined}
      />

      {semesters === null && (
        <SemesterSettingsSkeleton
          label={t("loading")}
          canManageSemesters={canManageSemesters}
        />
      )}
      {semesters === "error" && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-x-3 rounded-xl border border-destructive/30 px-4 py-2 text-sm text-destructive"
        >
          {t("errors.load")}
          <Button
            variant="tertiary"
            onClick={() => {
              setSemesters(null);
              refresh();
            }}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {Array.isArray(semesters) && (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <section
            aria-labelledby="active-semester-title"
            className="min-w-0 rounded-2xl border border-border bg-card"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0">
                <h2
                  id="active-semester-title"
                  className="text-sm font-semibold text-muted-foreground"
                >
                  {t("activeTitle")}
                </h2>
                {active ? (
                  <>
                    <p className="mt-1 wrap-anywhere text-2xl font-bold tracking-tight text-foreground">
                      {active.name}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarDays
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                      {period(active)}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-foreground">
                    {t("noActive")}
                  </p>
                )}
              </div>
              {active && canManageSemesters && (
                <Button
                  variant="secondary"
                  onClick={() => setEditor({ semester: active })}
                >
                  {t("edit")}
                </Button>
              )}
            </div>
            {active && (
              <SemesterBudgetSummary
                key={active.id}
                semesterId={active.id}
                revision={budgetRevision}
                onConfigure={() => setBudgetSemester(active)}
              />
            )}
          </section>

          <section
            aria-labelledby="semester-history-title"
            className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
          >
            <h2
              id="semester-history-title"
              className="px-4 pt-4 text-base font-bold text-foreground sm:px-5"
            >
              {t("history")}
            </h2>
            {history.length ? (
              <ul className="mt-2 divide-y divide-border">
                {history.map((semester) => (
                  <li
                    key={semester.id}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="wrap-anywhere text-sm font-semibold text-foreground">
                        {semester.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {period(semester)}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={() => setBudgetSemester(semester)}
                      aria-label={t("configureHistoryBudget", {
                        name: semester.name,
                      })}
                    >
                      {t("historyBudget")}
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 pb-4 pt-2 text-sm text-muted-foreground sm:px-5">
                {t(active ? "emptyHistory" : "empty")}
              </p>
            )}
          </section>
        </div>
      )}

      {canManageSemesters && editor && (
        <SemesterEditor
          semester={editor.semester}
          onClose={() => setEditor(null)}
          onSaved={refresh}
        />
      )}
      {budgetSemester && (
        <SemesterBudgetDialog
          semesterId={budgetSemester.id}
          semesterName={budgetSemester.name}
          onClose={() => setBudgetSemester(null)}
          onSaved={() => {
            if (budgetSemester.id === active?.id)
              setBudgetRevision((revision) => revision + 1);
          }}
        />
      )}
    </div>
  );
}

function SemesterSettingsSkeleton({
  label,
  canManageSemesters,
}: {
  label: string;
  canManageSemesters: boolean;
}) {
  return (
    <SkeletonStatus label={label}>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
            <div className="min-w-0 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-48 max-w-full" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
            {canManageSemesters && <Skeleton className="h-11 w-24 rounded-lg" />}
          </div>
          <div className="space-y-3 border-t border-border p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-40 max-w-full" />
              <Skeleton className="h-11 w-32 rounded-lg" />
            </div>
            <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="space-y-2 bg-muted px-3 py-2.5">
                  <Skeleton className="h-3 w-24 max-w-full" />
                  <Skeleton className="h-5 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="px-4 pt-4 sm:px-5">
            <Skeleton className="h-5 w-36 max-w-full" />
          </div>
          <ul className="mt-2 divide-y divide-border">
            {Array.from({ length: 3 }, (_, index) => (
              <li
                key={index}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
              >
                <div className="min-w-0 space-y-2">
                  <Skeleton className="h-4 w-24 max-w-full" />
                  <Skeleton className="h-3 w-40 max-w-full" />
                </div>
                <Skeleton className="h-11 w-32 rounded-lg" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </SkeletonStatus>
  );
}
