"use client";

import Skeleton from "./Skeleton";
import { PageSkeleton } from "./PageSkeleton";

export function DashboardShellSkeleton({ label }: { label?: string }) {
  return (
    <div className="institutional-theme dashboard-workspace flex min-h-screen bg-background text-foreground">
      <aside
        aria-hidden="true"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col self-start border-e border-border bg-muted md:flex xl:w-72"
      >
        <div className="flex min-h-17 shrink-0 items-center border-b border-border px-5">
          <Skeleton className="h-8 w-32" />
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-hidden px-3 py-4">
          {Array.from({ length: 7 }, (_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
        <div className="shrink-0 border-t border-border p-3">
          <Skeleton className="h-11 w-full" />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div
          aria-hidden="true"
          className="flex min-h-14 items-center gap-2 border-b border-border bg-card px-4 py-1 md:px-8"
        >
          <Skeleton className="size-11 shrink-0 md:hidden" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="ms-auto h-4 w-24 md:hidden" />
        </div>
        <main className="flex-1 p-4 md:p-8">
          <div className="mx-auto max-w-7xl">
            <PageSkeleton label={label} />
          </div>
        </main>
      </div>
    </div>
  );
}
