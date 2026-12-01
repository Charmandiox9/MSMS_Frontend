import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";

export default function TitulationCasesSkeleton({
  label,
  showActions,
}: {
  label: string;
  showActions: boolean;
}) {
  return (
    <SkeletonStatus label={label}>
      <section className="titulation-workspace-grid grid items-start gap-5">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="space-y-3 border-b border-border bg-muted/20 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="size-11 rounded-xl" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Skeleton className="h-4 w-36" />
              <div className="flex gap-2">
                <Skeleton className="size-11 rounded-xl" />
                <Skeleton className="size-11 rounded-xl" />
                <Skeleton className="size-11 rounded-xl" />
              </div>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {Array.from({ length: 4 }, (_, index) => (
              <li key={index} className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="flex min-w-0 items-start gap-3">
                  <Skeleton className="mt-0.5 size-10 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Skeleton className="h-4 w-40 max-w-full" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-4 w-full max-w-sm" />
                    <Skeleton className="h-3 w-48 max-w-full" />
                  </div>
                </div>
                <div className="ms-13 flex flex-wrap items-center gap-2 sm:ms-0 sm:justify-end">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <aside className="min-w-0 rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-44 max-w-full" />
              <Skeleton className="h-4 w-28" />
            </div>
            {showActions && (
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-11 w-28 rounded-lg" />
                <Skeleton className="h-11 w-28 rounded-lg" />
              </div>
            )}
          </div>
          <div className="space-y-5 p-5">
            <Skeleton className="h-3 w-24" />
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="space-y-2 rounded-xl border border-border p-3">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-4 w-3/4 max-w-full" />
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-xl border border-border p-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-2/3 max-w-full" />
              <Skeleton className="h-11 w-32 rounded-lg" />
            </div>
          </div>
        </aside>
      </section>
    </SkeletonStatus>
  );
}
