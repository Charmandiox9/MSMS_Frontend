import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";

export default function PreloadedUsersSkeleton({
  label,
}: {
  label: string;
}) {
  return (
    <SkeletonStatus label={label}>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {Array.from({ length: 3 }, (_, index) => (
          <li
            key={index}
            className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <Skeleton className="size-9 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-56 max-w-full" />
                <Skeleton className="h-3 w-32" />
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
            </div>
            <Skeleton className="ms-auto h-11 w-28 rounded-lg sm:ms-0" />
          </li>
        ))}
      </ul>
    </SkeletonStatus>
  );
}
