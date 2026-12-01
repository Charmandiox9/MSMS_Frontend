import Skeleton from "@/components/ui/Skeleton";
import { FormFieldSkeleton, SkeletonStatus } from "@/components/ui/LoadingSkeletons";

export default function ScheduleFieldsSkeleton({ label }: { label: string }) {
  return (
    <SkeletonStatus label={label}>
      <div className="space-y-3">
        <div className="px-1">
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-3 w-2/3 max-w-full" />
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            className="grid items-end gap-3 rounded-xl border border-border bg-muted p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]"
          >
            <FormFieldSkeleton />
            <FormFieldSkeleton labelWidthClassName="w-16" />
            <FormFieldSkeleton labelWidthClassName="w-20" />
            <div className="flex min-h-11 items-center">
              <Skeleton className="h-11 w-24 rounded-lg" />
            </div>
          </div>
        ))}
        <Skeleton className="h-11 w-36 rounded-lg" />
      </div>
    </SkeletonStatus>
  );
}
