"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import Skeleton from "./Skeleton";

export function SkeletonStatus({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("Loading");
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label ?? t("content")}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
export function MetricSkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl border border-border bg-card shadow-sm ${compact ? "flex items-center gap-4 p-4" : "space-y-4 p-6"}`}
    >
      {compact ? (
        <>
          <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-16" />
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          </div>
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-3 w-40 max-w-full" />
        </>
      )}
    </div>
  );
}

export function MetricsSkeleton({
  count = 4,
  compact = false,
  className,
  label,
}: {
  count?: number;
  compact?: boolean;
  className?: string;
  label?: string;
}) {
  const t = useTranslations("Loading");
  return (
    <SkeletonStatus label={label ?? t("metrics")}>
      <div className={className ?? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"}>
        {Array.from({ length: count }, (_, index) => (
          <MetricSkeleton key={index} compact={compact} />
        ))}
      </div>
    </SkeletonStatus>
  );
}

export function TableSkeleton({
  rows = 5,
  columns = 4,
  xlColumns,
  label,
  className = "",
}: {
  rows?: number;
  columns?: 3 | 4 | 5 | 6 | 7;
  xlColumns?: 3 | 4 | 5 | 6 | 7;
  label?: string;
  className?: string;
}) {
  const t = useTranslations("Loading");
  const grid = {
    3: "md:grid-cols-3",
    4: "md:grid-cols-4",
    5: "md:grid-cols-5",
    6: "md:grid-cols-6",
    7: "md:grid-cols-7",
  }[columns];
  const xlGrid = xlColumns
    ? {
        3: "xl:grid-cols-3",
        4: "xl:grid-cols-4",
        5: "xl:grid-cols-5",
        6: "xl:grid-cols-6",
        7: "xl:grid-cols-7",
      }[xlColumns]
    : "";
  const cellCount = Math.max(columns, xlColumns ?? columns);
  const xlOnlyCell = (index: number) =>
    index >= columns && xlColumns !== undefined ? "hidden xl:block" : "";
  return (
    <SkeletonStatus
      label={label ?? t("table")}
      className={`overflow-hidden rounded-2xl border border-border bg-card ${className}`}
    >
      <div
        className={`hidden gap-6 border-b border-border bg-muted/40 px-5 py-4 md:grid ${grid} ${xlGrid}`}
      >
        {Array.from({ length: cellCount }, (_, index) => (
          <Skeleton
            key={index}
            className={`h-3 w-20 max-w-full ${xlOnlyCell(index)}`}
          />
        ))}
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, row) => (
          <div
            key={row}
            className={`grid grid-cols-2 gap-x-6 gap-y-3 px-5 py-5 ${grid} ${xlGrid}`}
          >
            {Array.from({ length: cellCount }, (_, column) => (
              <div
                key={column}
                className={`min-w-0 space-y-2 ${xlOnlyCell(column)}`}
              >
                <Skeleton
                  className={column === 0 ? "h-4 w-4/5" : "h-4 w-3/5"}
                />
                {column < 2 && <Skeleton className="h-3 w-1/2" />}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex justify-between gap-6 border-t border-border px-5 py-4">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-24" />
      </div>
    </SkeletonStatus>
  );
}

export function CardsSkeleton({
  count = 3,
  grid = false,
  label,
  className = "",
}: {
  count?: number;
  grid?: boolean;
  label?: string;
  className?: string;
}) {
  return (
    <SkeletonStatus label={label} className={className}>
      <div className={grid ? "grid gap-3 md:grid-cols-2" : "space-y-3"}>
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-2xl border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

export function FormFieldSkeleton({
  labelWidthClassName = "w-24",
  controlClassName = "h-11 w-full rounded-xl",
  className = "",
}: {
  labelWidthClassName?: string;
  controlClassName?: string;
  className?: string;
}) {
  return (
    <div className={`min-w-0 space-y-2 ${className}`}>
      <Skeleton className={`h-3 max-w-full ${labelWidthClassName}`} />
      <Skeleton className={controlClassName} />
    </div>
  );
}

export function AnalyticsSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonStatus label={label}>
      <div className="grid gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="space-y-5 rounded-3xl border border-border bg-card p-5"
          >
            <Skeleton className="h-5 w-3/4" />
            {["w-full", "w-4/5", "w-3/4", "w-2/3", "w-1/2"].map((width) => (
              <div key={width} className="space-y-2">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className={`h-2 ${width}`} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}
