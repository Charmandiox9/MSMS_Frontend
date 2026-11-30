"use client";

import { useTranslations } from "next-intl";
import Skeleton from "./Skeleton";
import {
  CardsSkeleton,
  FormFieldSkeleton,
  MetricsSkeleton,
  TableSkeleton,
} from "./BasicSkeletons";
import {
  AssistantshipBudgetSkeleton,
  AssistantshipHistorySkeleton,
  DashboardChartsSkeleton,
  JustificationHistorySkeleton,
  SemesterSettingsSkeleton,
} from "./DashboardPageSkeletonSections";

export type PageSkeletonLayout =
  | "dashboard"
  | "list"
  | "table"
  | "cards"
  | "analytics"
  | "settings"
  | "profile"
  | "progress"
  | "assistantships"
  | "justificationHistory"
  | "subjects"
  | "repository";

export function PageSkeleton({
  label,
  layout = "list",
  actionCount = 1,
  filterCount = 2,
  filterColumnsClassName = "",
  tableColumns = 4,
  tableColumnsAtXl,
}: {
  label?: string;
  layout?: PageSkeletonLayout;
  actionCount?: number;
  filterCount?: number;
  filterColumnsClassName?: string;
  tableColumns?: 3 | 4 | 5 | 6 | 7;
  tableColumnsAtXl?: 3 | 4 | 5 | 6 | 7;
}) {
  const t = useTranslations("Loading");

  return (
    <div aria-busy="true">
      <span role="status" className="sr-only">
        {label ?? t("content")}
      </span>
      <div aria-hidden="true" className="space-y-6">
        <PageHeaderSkeleton actionCount={actionCount} />
        <PageSkeletonBody
          layout={layout}
          filterCount={filterCount}
          filterColumnsClassName={filterColumnsClassName}
          tableColumns={tableColumns}
          tableColumnsAtXl={tableColumnsAtXl}
        />
      </div>
    </div>
  );
}

function PageHeaderSkeleton({ actionCount }: { actionCount: number }) {
  return (
    <header className="flex flex-wrap items-end gap-4">
      <div className="min-w-0 grow basis-full space-y-2 lg:basis-md">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      {actionCount > 0 && (
        <div className="ms-auto flex min-w-0 max-w-full flex-wrap justify-end gap-2">
          {Array.from({ length: actionCount }, (_, index) => (
            <Skeleton key={index} className="h-11 w-28 rounded-lg" />
          ))}
        </div>
      )}
    </header>
  );
}

function PageFilterSkeleton({
  fields = 2,
  columnsClassName = "",
}: {
  fields?: number;
  columnsClassName?: string;
}) {
  return (
    <div className={`grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 ${columnsClassName}`}>
      {Array.from({ length: fields }, (_, index) => (
        <FormFieldSkeleton key={index} />
      ))}
    </div>
  );
}

function PageSkeletonBody({
  layout,
  filterCount,
  filterColumnsClassName,
  tableColumns,
  tableColumnsAtXl,
}: {
  layout: PageSkeletonLayout;
  filterCount: number;
  filterColumnsClassName: string;
  tableColumns: 3 | 4 | 5 | 6 | 7;
  tableColumnsAtXl?: 3 | 4 | 5 | 6 | 7;
}) {
  if (layout === "table") {
    return (
      <div className="space-y-4">
        <PageFilterSkeleton
          fields={filterCount}
          columnsClassName={filterColumnsClassName}
        />
        <TableSkeleton columns={tableColumns} xlColumns={tableColumnsAtXl} />
      </div>
    );
  }

  if (layout === "cards") {
    return (
      <div className="space-y-4">
        <TabListSkeleton />
        <CardsSkeleton count={3} />
      </div>
    );
  }

  if (layout === "analytics") {
    return (
      <div className="space-y-6">
        <PageFilterSkeleton fields={4} columnsClassName="lg:grid-cols-4" />
        <MetricsSkeleton
          count={4}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        />
        <DashboardChartsSkeleton />
      </div>
    );
  }

  if (layout === "settings") {
    return <SemesterSettingsSkeleton />;
  }

  if (layout === "profile") {
    return (
      <div className="space-y-5 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-48 max-w-full" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <FormFieldSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (layout === "dashboard") {
    return (
      <div className="space-y-5">
        <MetricsSkeleton
          count={3}
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        />
        <CardsSkeleton count={3} grid />
      </div>
    );
  }

  if (layout === "progress") {
    return (
      <div className="space-y-5">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <Skeleton className="h-5 w-48 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
          <Skeleton className="h-3 w-full rounded-full" />
        </div>
        <CardsSkeleton count={4} grid />
      </div>
    );
  }

  if (layout === "assistantships") {
    return (
      <div className="space-y-5">
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <header className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 grow basis-sm space-y-2">
              <Skeleton className="h-6 w-72 max-w-full" />
              <Skeleton className="h-4 w-96 max-w-full" />
              <Skeleton className="h-4 w-64 max-w-full" />
            </div>
            <Skeleton className="ms-auto h-11 w-44 max-w-full shrink-0 rounded-lg" />
          </header>
          <div className="grid gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        </section>
        <MetricsSkeleton
          count={3}
          compact
          className="grid gap-3 sm:grid-cols-3"
        />
        <AssistantshipBudgetSkeleton />
        <AssistantshipHistorySkeleton />
      </div>
    );
  }

  if (layout === "justificationHistory") {
    return <JustificationHistorySkeleton />;
  }

  if (layout === "subjects") {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:w-2/3">
            <FormFieldSkeleton />
            <FormFieldSkeleton />
          </div>
        </div>
        <SubjectRowsSkeleton />
      </div>
    );
  }

  if (layout === "repository") {
    return (
      <div className="space-y-4">
        <PageFilterSkeleton
          fields={filterCount}
          columnsClassName={filterColumnsClassName}
        />
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className="flex flex-col gap-4 border-b border-border p-5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-5 w-2/3 max-w-full" />
                <Skeleton className="h-4 w-1/2 max-w-full" />
              </div>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: 3 }, (_, action) => (
                  <Skeleton key={action} className="h-11 w-20 rounded-lg" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageFilterSkeleton />
      <CardsSkeleton count={4} />
    </div>
  );
}

function TabListSkeleton() {
  return (
    <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} className="h-11 w-28 rounded-lg" />
      ))}
    </div>
  );
}

function SubjectRowsSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="divide-y divide-border">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="grid gap-2.5 px-4 py-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1.5fr)] lg:items-center lg:gap-4 lg:px-5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-3/4 max-w-full" />
              </div>
            </div>
            <Skeleton className="ms-11 h-4 w-2/3 max-w-full lg:ms-0" />
            <div className="ms-11 flex flex-wrap gap-2 lg:ms-0">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="ms-11 flex flex-wrap gap-2 lg:ms-0">
              <Skeleton className="h-11 w-28 rounded-lg" />
              <Skeleton className="h-11 w-24 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-11 w-28 rounded-lg" />
      </div>
    </div>
  );
}
