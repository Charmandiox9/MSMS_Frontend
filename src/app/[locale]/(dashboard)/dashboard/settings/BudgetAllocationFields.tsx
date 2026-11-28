import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import {
  BUDGET_CATEGORY_CODES,
  BUDGET_CATEGORY_LABELS,
  type BudgetAllocation,
  type BudgetCategoryCode,
} from "./budget-types";

type Props = {
  allocations: BudgetAllocation[];
  formatAmount: (value: number) => string;
  onUpdate: (index: number, changes: Partial<BudgetAllocation>) => void;
  onRemove: (index: number) => void;
  onAdd: (code: BudgetCategoryCode | null) => void;
};

export default function BudgetAllocationFields({
  allocations,
  formatAmount,
  onUpdate,
  onRemove,
  onAdd,
}: Props) {
  const t = useTranslations("SemesterBudgetDialog");

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("moduleHint")}</p>
      {allocations.map((item, index) => (
        <div
          key={`${item.code ?? "custom"}-${index}`}
          className="grid min-w-0 gap-3 rounded-xl border border-border p-3 sm:grid-cols-2"
        >
          <label
            htmlFor={`budget-category-${index}`}
            className="min-w-0 text-sm font-semibold text-foreground"
          >
            {t("category")}
            <Input
              id={`budget-category-${index}`}
              className="mt-2 w-full"
              maxLength={80}
              value={item.name}
              onChange={(event) =>
                onUpdate(index, { name: event.target.value })
              }
            />
          </label>
          <label
            htmlFor={`budget-amount-${index}`}
            className="min-w-0 text-sm font-semibold text-foreground"
          >
            {t("amount")}
            <Input
              id={`budget-amount-${index}`}
              className="mt-2 w-full"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={formatAmount(item.amountClp)}
              onChange={(event) =>
                onUpdate(index, {
                  amountClp: Number(event.target.value.replace(/\D/g, "")) || 0,
                })
              }
            />
          </label>
          <label
            htmlFor={`budget-linked-module-${index}`}
            className="min-w-0 text-sm font-semibold text-foreground sm:col-span-2"
          >
            {t("linkedModule")}
            <Select
              id={`budget-linked-module-${index}`}
              className="mt-2 w-full"
              value={item.code ?? ""}
              onChange={(event) =>
                onUpdate(index, {
                  code:
                    BUDGET_CATEGORY_CODES.find(
                      (code) => code === event.target.value,
                    ) ?? null,
                })
              }
            >
              <option value="">{t("noModule")}</option>
              {BUDGET_CATEGORY_CODES.map((code) => (
                <option
                  key={code}
                  value={code}
                  disabled={
                    item.code !== code &&
                    allocations.some((allocation) => allocation.code === code)
                  }
                >
                  {t(BUDGET_CATEGORY_LABELS[code])}
                </option>
              ))}
            </Select>
          </label>
          <Button
            type="button"
            variant="danger"
            size="icon"
            className="sm:col-span-2 sm:justify-self-end"
            aria-label={t("removeCategory")}
            onClick={() => onRemove(index)}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => onAdd(null)}>
          <Plus size={16} aria-hidden="true" />
          {t("addCategory")}
        </Button>
        {BUDGET_CATEGORY_CODES.filter(
          (code) => !allocations.some((item) => item.code === code),
        ).map((code) => (
          <Button
            key={code}
            type="button"
            variant="secondary"
            onClick={() => onAdd(code)}
          >
            <Plus size={16} aria-hidden="true" />
            {t("addPreset", { category: t(BUDGET_CATEGORY_LABELS[code]) })}
          </Button>
        ))}
      </div>
    </div>
  );
}
