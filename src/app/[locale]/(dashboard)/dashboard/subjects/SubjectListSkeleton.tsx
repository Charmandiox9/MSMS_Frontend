import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";

export default function SubjectListSkeleton({
  label,
}: {
  label: string;
}) {
  return (
    <SkeletonStatus
      label={label}
      className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
    >
      <div className="border-b border-border px-5 py-3">
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1.5fr)] gap-4 border-b border-border bg-muted/40 px-5 py-3 lg:grid">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-3 w-24 max-w-full" />
        ))}
      </div>
      <ul className="divide-y divide-border">
        {Array.from({ length: 5 }, (_, index) => (
          <li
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
            <div className="ms-11 space-y-2 lg:ms-0">
              <Skeleton className="h-4 w-2/3 max-w-full" />
              <Skeleton className="h-3 w-1/2 max-w-full" />
            </div>
            <div className="ms-11 flex flex-wrap gap-2 lg:ms-0">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <div className="ms-11 flex flex-wrap gap-2 lg:ms-0">
              {Array.from({ length: 4 }, (_, action) => (
                <Skeleton key={action} className="h-11 w-24 rounded-lg" />
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4">
        <Skeleton className="h-4 w-40 max-w-full" />
        <Skeleton className="h-11 w-32 rounded-lg" />
      </div>
    </SkeletonStatus>
  );
}
