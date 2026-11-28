"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { SkeletonStatus } from "@/components/ui/BasicSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";

type BudgetSummary = {
  semesterName: string;
  categoryName: string | null;
  allocatedClp: number | null;
  estimatedClp: number;
};

export default function HourlyTeachersBudget({
  semesterId,
}: {
  semesterId: string;
}) {
  const t = useTranslations("TeachersPage.budget");
  const format = useFormatter();
  const [request, setRequest] = useState<{
    semesterId: string;
    budget?: BudgetSummary;
    failed: boolean;
  }>();
  const [retry, setRetry] = useState(0);
  const currentRequest =
    request?.semesterId === semesterId ? request : undefined;
  const budget = currentRequest?.budget;
  const failed = currentRequest?.failed ?? false;

  useEffect(() => {
    let active = true;
    apiFetch<BudgetSummary>(
      `/academic/semesters/${semesterId}/budget/hourly-teachers`,
    )
      .then((summary) => {
        if (active) setRequest({ semesterId, budget: summary, failed: false });
      })
      .catch(() => {
        if (active) setRequest({ semesterId, failed: true });
      });
    return () => {
      active = false;
    };
  }, [semesterId, retry]);

  const money = (amount: number) =>
    format.number(amount, {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    });
  const ratio = budget?.allocatedClp
    ? budget.estimatedClp / budget.allocatedClp
    : null;

  return (
    <section
      aria-label={t("title")}
      className="rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-bold text-foreground">
          {budget ? t("semesterTitle", { semester: budget.semesterName }) : t("title")}
        </h2>
        {ratio !== null && (
          <p
            className={`font-bold tabular-nums ${ratio > 1 ? "text-destructive" : "text-primary"}`}
          >
            {t("usage", {
              percent: format.number(ratio, {
                style: "percent",
                maximumFractionDigits: 1,
              }),
            })}
          </p>
        )}
      </div>
      {failed ? (
        <div className="mt-3 space-y-3">
          <p role="alert" className="text-sm text-danger">
            {t("error")}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              setRequest(undefined);
              setRetry((attempt) => attempt + 1);
            }}
          >
            {t("retry")}
          </Button>
        </div>
      ) : budget ? (
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div>
            <dt className="text-muted-foreground">
              {budget.categoryName
                ? t("category", { name: budget.categoryName })
                : t("allocated")}
            </dt>
            <dd className="font-semibold">
              {budget.allocatedClp === null
                ? t("unassigned")
                : money(budget.allocatedClp)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("estimated")}</dt>
            <dd className="font-semibold">{money(budget.estimatedClp)}</dd>
          </div>
        </dl>
      ) : (
        <BudgetSummarySkeleton label={t("loading")} />
      )}
    </section>
  );
}

function BudgetSummarySkeleton({ label }: { label: string }) {
  return (
    <SkeletonStatus label={label} className="mt-3">
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        {[0, 1].map((item) => (
          <div key={item} className="min-w-32 space-y-2">
            <Skeleton className="h-4 w-24 max-w-full" />
            <Skeleton className="h-5 w-32 max-w-full" />
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}
