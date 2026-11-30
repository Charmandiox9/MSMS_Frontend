import { FormFieldSkeleton, SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import type { RepositoryKind } from "@/types/academic-repository";
import { groupsFor } from "./repository-fields";

export default function RepositoryEditorSkeleton({
  kind,
  participantCount,
  label,
}: {
  kind: RepositoryKind;
  participantCount: number;
  label: string;
}) {
  const participantRows = Math.min(participantCount, 2);

  return (
    <SkeletonStatus label={label}>
      <div className="space-y-5">
        {kind === "projects" && <FormFieldSkeleton labelWidthClassName="w-28" />}
        {groupsFor(kind).map((group) => (
          <section key={group.key} className="rounded-2xl border border-border p-4 sm:p-5">
            <div className="mb-4 px-2">
              <Skeleton className="h-4 w-28" />
            </div>
            {group.key === "amounts" && (
              <Skeleton className="mb-4 h-3 w-2/3 max-w-full" />
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {group.fields.map((field) => {
                const isLongField = field.key === "title" || field.type === "textarea";
                return (
                  <FormFieldSkeleton
                    key={field.key}
                    className={isLongField ? "sm:col-span-2" : ""}
                    labelWidthClassName={isLongField ? "w-32" : "w-24"}
                    controlClassName={
                      field.type === "textarea"
                        ? "h-28 w-full rounded-xl"
                        : "h-11 w-full rounded-xl"
                    }
                  />
                );
              })}
            </div>
          </section>
        ))}
        {kind === "research" && (
          <section className="rounded-2xl border border-border p-4 sm:p-5">
            <div className="mb-4 px-2">
              <Skeleton className="h-4 w-32" />
            </div>
            <FormFieldSkeleton labelWidthClassName="w-24" />
            <Skeleton className="mt-3 h-3 w-2/3 max-w-full" />
          </section>
        )}
        <section className="rounded-2xl border border-border p-4 sm:p-5">
          <div className="mb-4 px-2">
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="mb-4 h-3 w-2/3 max-w-full" />
          {participantRows > 0 && (
            <div className="space-y-4">
              {Array.from({ length: participantRows }, (_, index) => (
                <div key={index} className="grid gap-3 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
                  {Array.from({ length: kind === "projects" ? 5 : 3 }, (_, field) => (
                    <FormFieldSkeleton key={field} />
                  ))}
                  <Skeleton className="h-11 w-24 rounded-lg" />
                </div>
              ))}
            </div>
          )}
          <Skeleton className="mt-4 h-11 w-36 rounded-lg" />
        </section>
      </div>
    </SkeletonStatus>
  );
}
