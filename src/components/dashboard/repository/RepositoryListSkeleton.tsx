import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";

export default function RepositoryListSkeleton({
  label,
  rows = 5,
}: {
  label: string;
  rows?: number;
}) {
  return (
    <SkeletonStatus
      label={label}
      className="overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="border-b border-border px-5 py-3">
        <Skeleton className="h-3 w-28" />
      </div>
      <ul className="divide-y divide-border" aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <li
            key={index}
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-20 rounded-full" />
                <Skeleton className="h-3 w-12" />
              </div>
              <Skeleton className="h-5 w-3/4 max-w-full" />
              <Skeleton className="h-4 w-2/5 max-w-full" />
              <Skeleton className="h-3 w-1/2 max-w-full" />
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Skeleton className="h-11 w-20 rounded-lg" />
              <Skeleton className="h-11 w-20 rounded-lg" />
              <Skeleton className="h-11 w-20 rounded-lg" />
            </div>
          </li>
        ))}
      </ul>
    </SkeletonStatus>
  );
}
