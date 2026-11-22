"use client";

import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import FormModal from "@/components/ui/FormModal";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import BudgetThresholdFields, { type BudgetThreshold, type BudgetRoleOption } from "./BudgetThresholdFields";
import { apiFetch } from "@/lib/api";

type Allocation = {
  code?: "HOURLY_TEACHERS" | "ASSISTANTSHIPS" | null;
  name: string;
  amountClp: number;
};
export type BudgetData = {
  totalAmountClp: number;
  allocations: Allocation[];
  thresholds: BudgetThreshold[];
  roleOptions: BudgetRoleOption[];
};

type Props = {
  semesterId: string;
  semesterName: string;
  onClose: () => void;
  onSaved?: () => void;
};

const MAX_CLP = 1_000_000_000_000;

function parseClp(value: string): number {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

function formatClp(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === "es" ? "es-CL" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

function defaultBudget(data: BudgetData, t: ReturnType<typeof useTranslations>): BudgetData {
  return {
    ...data,
    allocations: data.allocations.length
      ? data.allocations
      : [
          {
            code: "HOURLY_TEACHERS",
            name: t("defaultTeacher"),
            amountClp: 0,
          },
          {
            code: "ASSISTANTSHIPS",
            name: t("defaultAssistantship"),
            amountClp: 0,
          },
        ],
    thresholds: data.thresholds.length
      ? data.thresholds
      : [
          { percentage: 80, roleCodes: [] },
          { percentage: 100, roleCodes: [] },
        ],
  };
}

export default function SemesterBudgetDialog({
  semesterId,
  semesterName,
  onClose,
  onSaved,
}: Props) {
  const t = useTranslations("SemesterBudgetDialog");
  const locale = useLocale();
  const [budget, setBudget] = useState<BudgetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void apiFetch<BudgetData>(`/academic/semesters/${semesterId}/budget`)
      .then((data) => {
        if (active) setBudget(defaultBudget(data, t));
      })
      .catch(() => {
        if (active) {
          setError(t("loadError"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [semesterId, loadAttempt, t]);

  const allocated = useMemo(
    () =>
      budget?.allocations.reduce(
        (sum, item) => sum + (Number(item.amountClp) || 0),
        0,
      ) ?? 0,
    [budget],
  );
  const currency = useMemo(
    () =>
      new Intl.NumberFormat(locale === "es" ? "es-CL" : "en-US", {
        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 0,
      }),
    [locale],
  );

  const updateAllocation = (index: number, changes: Partial<Allocation>) =>
    setBudget((current) =>
      current
        ? {
            ...current,
            allocations: current.allocations.map((item, itemIndex) =>
              itemIndex === index ? { ...item, ...changes } : item,
            ),
          }
        : current,
    );

  const save = async () => {
    if (!budget || saving) return;
    if (
      Number(budget.totalAmountClp) < 1 ||
      Number(budget.totalAmountClp) > MAX_CLP
    ) {
      setError(t("totalError"));
      document.getElementById("budget-total")?.focus();
      return;
    }
    const invalidAllocationIndex = budget.allocations.findIndex(
      (item) =>
        !item.name.trim() ||
        Number(item.amountClp) < 0 ||
        Number(item.amountClp) > MAX_CLP,
    );
    if (invalidAllocationIndex !== -1) {
      const allocation = budget.allocations[invalidAllocationIndex];
      setError(t("categoryError"));
      document
        .getElementById(
          `budget-${allocation.name.trim() ? "amount" : "category"}-${invalidAllocationIndex}`,
        )
        ?.focus();
      return;
    }
    const duplicateThresholdIndex = budget.thresholds.findIndex(
      (item, index, thresholds) =>
        thresholds.some(
          (candidate, candidateIndex) =>
            candidateIndex !== index &&
            Number(candidate.percentage) === Number(item.percentage),
        ),
    );
    const invalidThresholdIndex = budget.thresholds.findIndex(
      (item) => Number(item.percentage) < 1 || Number(item.percentage) > 100,
    );
    const thresholdIndex =
      invalidThresholdIndex !== -1
        ? invalidThresholdIndex
        : duplicateThresholdIndex;
    if (thresholdIndex !== -1) {
      setError(t("thresholdError"));
      document.getElementById(`budget-threshold-${thresholdIndex}`)?.focus();
      return;
    }
    if (allocated > Number(budget.totalAmountClp)) {
      setError(t("allocationError"));
      document.getElementById("budget-total")?.focus();
      return;
    }

    setSaving(true);
    setError("");
    const payload = {
      totalAmountClp: Number(budget.totalAmountClp),
      allocations: budget.allocations.map(
        ({ code, name, amountClp }) => ({
          code,
          name: name.trim(),
          amountClp: Number(amountClp),
        }),
      ),
      thresholds: budget.thresholds.map(({ percentage, roleCodes }) => ({
        percentage: Number(percentage),
        roleCodes,
      })),
    };
    const operation = apiFetch<BudgetData>(
      `/academic/semesters/${semesterId}/budget`,
      { method: "PUT", body: JSON.stringify(payload) },
    );
    toast.promise(operation, {
      loading: t("saving"),
      success: t("saved"),
      error: (cause) =>
        cause instanceof Error ? cause.message : t("saveError"),
    });
    try {
      await operation;
      onSaved?.();
      onClose();
    } catch {
      setError(t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save();
  };

  return (
    <FormModal
      key={semesterId}
      isOpen
      onClose={() => {
        if (!saving) onClose();
      }}
      closeOnEscape={!saving}
      closeOnBackdropClick={!saving}
      showCloseButton={!saving}
      size="2xl"
      closeLabel={t("close")}
      title={t("title")}
      description={t("description", { semester: semesterName })}
      footer={
        <>
          <Button
            type="button"
            onClick={onClose}
            data-modal-dismiss
            disabled={saving}
            variant="secondary"
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form="semester-budget-form"
            disabled={loading || saving || !budget}
            loading={saving}
          >
            {saving ? t("saving") : t("save")}
          </Button>
        </>
      }
    >
      {loading ? (
        <SkeletonStatus label={t("loading")}>
          <div className="space-y-4" aria-hidden="true">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        </SkeletonStatus>
      ) : error && !budget ? (
        <div role="alert" className="space-y-3 text-sm text-danger">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setLoadAttempt((attempt) => attempt + 1);
            }}
            className="min-h-11 rounded-xl border border-border px-4 font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {t("retry")}
          </button>
        </div>
      ) : budget ? (
        <form
          id="semester-budget-form"
          onSubmit={handleSubmit}
          aria-busy={saving}
          className="space-y-5"
        >
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger-surface p-3 text-sm text-foreground"
            >
              {error}
            </p>
          )}

          <label
            htmlFor="budget-total"
            className="block text-sm font-semibold text-foreground"
          >
            {t("total")}
            <Input
              id="budget-total" className="mt-2"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={formatClp(Number(budget.totalAmountClp) || 0, locale)}
              onChange={(event) => {
                setError("");
                setBudget({
                  ...budget,
                  totalAmountClp: Math.min(
                    parseClp(event.target.value),
                    MAX_CLP,
                  ),
                });
              }}
            />
          </label>

          <section className="space-y-3" aria-labelledby="budget-allocations-title">
            <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h3
                id="budget-allocations-title"
                className="text-base font-semibold text-foreground"
              >
                {t("allocations")}
              </h3>
              <p className="text-sm text-muted-foreground tabular-nums">
                {t("allocated", {
                  amount: currency.format(allocated),
                  remaining: currency.format(
                    Number(budget.totalAmountClp) - allocated,
                  ),
                })}
              </p>
            </header>
            {budget.allocations.map((item, index) => (
              <div
                key={`${item.code ?? "custom"}-${index}`}
                className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.7fr)_auto] sm:items-end"
              >
                <label
                  htmlFor={`budget-category-${index}`}
                  className="text-sm font-semibold text-foreground"
                >
                  {t("category")}
                  <Input
                    id={`budget-category-${index}`} className="mt-2"
                    maxLength={80}
                    value={item.name}
                    onChange={(event) => {
                      setError("");
                      updateAllocation(index, { name: event.target.value });
                    }}
                  />
                </label>
                <label
                  htmlFor={`budget-amount-${index}`}
                  className="text-sm font-semibold text-foreground"
                >
                  {t("amount")}
                  <Input
                    id={`budget-amount-${index}`} className="mt-2"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={formatClp(Number(item.amountClp) || 0, locale)}
                    onChange={(event) => {
                      setError("");
                      updateAllocation(index, {
                        amountClp: Math.min(
                          parseClp(event.target.value),
                          MAX_CLP,
                        ),
                      });
                    }}
                  />
                </label>
                <button
                  type="button"
                  aria-label={t("removeCategory")}
                  onClick={() =>
                    setBudget({
                      ...budget,
                      allocations: budget.allocations.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    })
                  }
                  className="mt-1 inline-flex min-h-11 min-w-11 items-center justify-center justify-self-start rounded-xl text-danger hover:bg-danger-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus sm:justify-self-end"
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setBudget({
                  ...budget,
                  allocations: [
                    ...budget.allocations,
                    { name: "", amountClp: 0 },
                  ],
                })
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <Plus size={16} aria-hidden="true" />
              {t("addCategory")}
            </button>
          </section>

          <BudgetThresholdFields
            thresholds={budget.thresholds}
            roleOptions={budget.roleOptions}
            onChange={(thresholds) => {
              setError("");
              setBudget({ ...budget, thresholds });
            }}
          />
        </form>
      ) : null}
    </FormModal>
  );
}
