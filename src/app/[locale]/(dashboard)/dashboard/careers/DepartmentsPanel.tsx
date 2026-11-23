"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { apiFetch } from "@/lib/api";
import DepartmentDialog, {
  type Department,
  type DepartmentAction,
} from "./DepartmentDialog";

export default function DepartmentsPanel() {
  const t = useTranslations("Departments");
  const { activeRole } = useActiveRole();
  const canManage =
    activeRole === "SYSTEM_ADMIN" || activeRole === "ACADEMIC_SECRETARY";
  const [result, setResult] = useState<Department[] | "error" | null>(null);
  const [version, setVersion] = useState(0);
  const [action, setAction] = useState<DepartmentAction | null>(null);

  useEffect(() => {
    let current = true;
    apiFetch<Department[]>("/academic/departments")
      .then((departments) => {
        if (current) setResult(departments);
      })
      .catch(() => {
        if (current) setResult("error");
      });
    return () => {
      current = false;
    };
  }, [version]);

  const reload = () => setVersion((previous) => previous + 1);

  return (
    <section className="space-y-4" aria-labelledby="departments-heading">
      <header className="flex flex-wrap items-end gap-3">
        <div>
          <h2
            id="departments-heading"
            className="text-xl font-bold text-foreground"
          >
            {t("title")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {canManage && (
          <Button
            onClick={() => setAction({ type: "create" })}
            className="ms-auto"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            {t("create")}
          </Button>
        )}
      </header>
      {result === null && (
        <DepartmentListSkeleton label={t("loading")} showActions={canManage} />
      )}
      {result === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive"
        >
          {t("loadError")}{" "}
          <Button
            variant="secondary"
            onClick={() => {
              setResult(null);
              reload();
            }}
          >
            {t("retry")}
          </Button>
        </div>
      )}
      {Array.isArray(result) &&
        (result.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {t("empty")}
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {result.map((department) => (
              <li
                key={department.id}
                className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4 sm:p-5"
              >
                <div className="min-w-0 flex-1 basis-56 wrap-anywhere">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <h3 className="font-bold text-foreground">
                      {department.name}
                    </h3>
                    {department.code && (
                      <span className="text-xs font-semibold text-muted-foreground">
                        {department.code}
                      </span>
                    )}
                  </div>
                  {department.description && (
                    <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                      {department.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {t("careerCount", { count: department._count.careers })}
                    {" · "}
                    {t("projectCount", { count: department._count.projects })}
                    {" · "}
                    {t("outputCount", { count: department._count.outputs })}
                  </p>
                </div>
                {canManage && (
                  <div className="ms-auto flex flex-wrap justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setAction({ type: "edit", department })}
                      aria-label={t("editTitle", { name: department.name })}
                    >
                      {t("edit")}
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => setAction({ type: "delete", department })}
                      aria-label={t("deleteTitle", { name: department.name })}
                    >
                      {t("delete")}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ))}
      {action && (
        <DepartmentDialog
          action={action}
          onClose={() => setAction(null)}
          onSaved={() => {
            setAction(null);
            reload();
          }}
        />
      )}
    </section>
  );
}

function DepartmentListSkeleton({
  label,
  showActions,
}: {
  label: string;
  showActions: boolean;
}) {
  return (
    <SkeletonStatus label={label}>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {Array.from({ length: 4 }, (_, index) => (
          <li
            key={index}
            className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4 sm:p-5"
          >
            <div className="min-w-0 flex-1 basis-56 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-48 max-w-full" />
                <Skeleton className="h-4 w-12" />
              </div>
              <Skeleton className="h-4 w-2/3 max-w-full" />
              <Skeleton className="h-3 w-40 max-w-full" />
            </div>
            {showActions && (
              <div className="ms-auto flex gap-2">
                <Skeleton className="h-11 w-24 rounded-lg" />
                <Skeleton className="h-11 w-24 rounded-lg" />
              </div>
            )}
          </li>
        ))}
      </ul>
    </SkeletonStatus>
  );
}
