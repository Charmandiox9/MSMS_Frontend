import Skeleton from "./Skeleton";
import {
  FormFieldSkeleton,
  MetricsSkeleton,
  SkeletonStatus,
  TableSkeleton,
} from "./BasicSkeletons";

export function DashboardChartsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="space-y-5 rounded-2xl border border-border bg-card p-5"
        >
          <Skeleton className="h-5 w-48 max-w-full" />
          {index % 3 === 0 ? (
            <div className="flex h-40 items-end gap-3 border-b border-border pb-2">
              {["h-1/2", "h-3/4", "h-2/3", "h-full", "h-1/3", "h-4/5"].map(
                (height, bar) => (
                  <Skeleton key={bar} className={`min-w-0 flex-1 ${height}`} />
                ),
              )}
            </div>
          ) : (
            <div className="space-y-4 py-2">
              {["w-full", "w-4/5", "w-3/4", "w-2/3"].map((width, row) => (
                <div key={row} className="flex items-center gap-3">
                  <Skeleton className="size-3 shrink-0 rounded-full" />
                  <Skeleton className={`h-3 max-w-full ${width}`} />
                  <Skeleton className="ms-auto h-3 w-8" />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function AssistantshipHistorySkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card">
      <div className="space-y-5 border-b border-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-6 w-48 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-11 w-40 rounded-lg" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <FormFieldSkeleton key={index} />
          ))}
        </div>
      </div>
      <TableSkeleton columns={6} className="rounded-none border-0" />
    </div>
  );
}

export function AssistantshipBudgetSkeleton({ label }: { label?: string }) {
  const content = (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-48 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
    </div>
  );

  return label ? <SkeletonStatus label={label}>{content}</SkeletonStatus> : content;
}

export function JustificationHistorySkeleton() {
  return (
    <div className="space-y-6">
      <MetricsSkeleton
        count={4}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      />
      <JustificationFiltersSkeleton />
      <JustificationAnalyticsSkeleton />
      <TableSkeleton columns={7} />
    </div>
  );
}

export function SemesterSettingsSkeleton() {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-8 w-40 max-w-full" />
            <Skeleton className="h-4 w-56 max-w-full" />
          </div>
          <Skeleton className="h-11 w-24 rounded-lg" />
        </div>
        <div className="space-y-3 border-t border-border p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-5 w-40 max-w-full" />
            <Skeleton className="h-11 w-36 rounded-lg" />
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
        <Skeleton className="mx-4 mt-4 h-5 w-40 sm:mx-5" />
        <ul className="mt-2 divide-y divide-border">
          {Array.from({ length: 3 }, (_, index) => (
            <li
              key={index}
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-40 max-w-full" />
              </div>
              <Skeleton className="h-11 w-32 rounded-lg" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function JustificationFiltersSkeleton() {
  return (
    <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <FormFieldSkeleton className="sm:col-span-2 xl:col-span-2" />
        {Array.from({ length: 4 }, (_, index) => (
          <FormFieldSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

function JustificationAnalyticsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {Array.from({ length: 3 }, (_, card) => (
        <div
          key={card}
          className="space-y-5 rounded-3xl border border-border bg-card p-5 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-xl" />
            <Skeleton className="h-5 w-40 max-w-full" />
          </div>
          <div className="space-y-3.5">
            {Array.from({ length: 5 }, (_, row) => (
              <div key={row} className="space-y-1.5">
                <div className="flex justify-between gap-3">
                  <Skeleton className="h-3 w-2/3 max-w-full" />
                  <Skeleton className="h-3 w-8" />
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
