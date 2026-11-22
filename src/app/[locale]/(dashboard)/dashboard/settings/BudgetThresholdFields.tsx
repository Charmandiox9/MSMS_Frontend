import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";

export type BudgetRoleOption = { code: string; name: string };
export type BudgetThreshold = { percentage: number; roleCodes: string[] };

type Props = {
  thresholds: BudgetThreshold[];
  roleOptions: BudgetRoleOption[];
  onChange: (thresholds: BudgetThreshold[]) => void;
};

export default function BudgetThresholdFields({
  thresholds,
  roleOptions,
  onChange,
}: Props) {
  const t = useTranslations("SemesterBudgetDialog");
  const updateThreshold = (index: number, changes: Partial<BudgetThreshold>) =>
    onChange(thresholds.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...changes } : item,
    ));

  return (
    <section className="space-y-3" aria-labelledby="budget-thresholds-title">
      <div>
        <h3
          id="budget-thresholds-title"
          className="text-base font-semibold text-foreground"
        >
          {t("thresholds")}
        </h3>
        <p className="text-sm text-muted-foreground">
          {t("thresholdHint")}
        </p>
      </div>
      {thresholds.map((item, index) => (
        <fieldset
          key={`threshold-${index}`}
          className="rounded-xl border border-border p-3"
        >
          <legend className="px-1 text-sm font-semibold text-foreground">
            {t("threshold", { number: index + 1 })}
          </legend>
          <div className="grid gap-3 md:grid-cols-[8rem_1fr]">
            <label
              htmlFor={`budget-threshold-${index}`}
              className="text-sm font-semibold text-foreground"
            >
              {t("percentage")}
              <Input
                id={`budget-threshold-${index}`}
                className="mt-2"
                type="number"
                min="1"
                max="100"
                value={item.percentage}
                onChange={(event) =>
                  updateThreshold(index, {
                    percentage: Number(event.target.value),
                  })
                }
              />
            </label>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-foreground">
                {t("recipientRoles")}
              </legend>
              <div className="flex flex-wrap gap-2">
                {roleOptions.map((role) => (
                  <label
                    key={role.code}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-foreground hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      checked={item.roleCodes.includes(role.code)}
                      onChange={(event) =>
                        updateThreshold(index, {
                          roleCodes: event.target.checked
                            ? [...item.roleCodes, role.code]
                            : item.roleCodes.filter(
                                (code) => code !== role.code,
                              ),
                        })
                      }
                      className="size-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
                    />
                    {role.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <Button
              type="button"
              aria-label={t("removeThreshold")}
              onClick={() =>
                onChange(thresholds.filter((_, itemIndex) => itemIndex !== index))
              }
              variant="tertiary"
              className="justify-self-start text-danger"
            >
              {t("remove")}
            </Button>
          </div>
        </fieldset>
      ))}
      <Button
        type="button"
        onClick={() =>
          onChange([...thresholds, { percentage: 90, roleCodes: [] }])
        }
        variant="secondary"
      >
        <Plus size={16} aria-hidden="true" />
        {t("addThreshold")}
      </Button>
    </section>
  );
}
