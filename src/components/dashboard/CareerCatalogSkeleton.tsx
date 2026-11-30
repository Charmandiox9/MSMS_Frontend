import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";

export default function CareerCatalogSkeleton({
  label,
  canManage,
}: {
  label: string;
  canManage: boolean;
}) {
  return (
    <SkeletonStatus label={label}>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-6 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          {canManage && <Skeleton className="ms-auto h-11 w-32 rounded-lg" />}
        </header>
        <ul className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 3 }, (_, index) => (
            <li
              key={index}
              className="space-y-4 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Skeleton className="size-5 shrink-0 rounded-full" />
                  <Skeleton className="h-5 w-48 max-w-full" />
                  <Skeleton className="h-5 w-12 rounded-md" />
                </div>
                {canManage && (
                  <div className="ms-auto flex flex-wrap justify-end gap-2">
                    <Skeleton className="h-11 w-11 rounded-lg" />
                    <Skeleton className="h-11 w-28 rounded-lg" />
                  </div>
                )}
              </div>
              <Skeleton className="h-3 w-48 max-w-full" />
              <Skeleton className="h-11 w-32 rounded-lg" />
              <div className="space-y-3 rounded-xl border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-40 max-w-full" />
                </div>
              </div>
              {canManage && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Skeleton className="h-11 w-32 rounded-lg" />
                  <Skeleton className="h-11 w-36 rounded-lg" />
                  <Skeleton className="ms-auto h-11 w-32 rounded-lg" />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </SkeletonStatus>
  );
}
