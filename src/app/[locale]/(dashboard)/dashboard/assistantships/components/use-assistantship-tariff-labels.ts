import { useFormatter, useTranslations } from "next-intl";
import type { AssistantshipTariffBasis } from "../schema-types";

export const assistantshipTariffBases = [
  "SCHEDULED_HOURLY",
  "SCHEDULED_MONTHLY_REFERENCE",
  "LEGACY_MONTHLY_WEEKLY_HOUR",
] as const satisfies readonly AssistantshipTariffBasis[];

export function useAssistantshipTariffLabels() {
  const t = useTranslations("AssistantshipsPage.tariffs");
  const format = useFormatter();

  return {
    amountLabel: (basis: AssistantshipTariffBasis) =>
      t(basis === "SCHEDULED_HOURLY" ? "scheduledHourlyRate" : "monthlyRate"),
    calculation: (basis: AssistantshipTariffBasis) =>
      t(
        basis === "SCHEDULED_HOURLY"
          ? "scheduledHourlyBasis"
          : basis === "SCHEDULED_MONTHLY_REFERENCE"
            ? "scheduledMonthlyBasis"
            : "basis",
      ),
    price: (
      amount: number,
      basis: AssistantshipTariffBasis,
      referenceMonthlyHours: number | null,
    ) => {
      const rate = format.number(amount, {
        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 2,
      });
      if (basis === "SCHEDULED_HOURLY")
        return t("hourlyPrice", { rate });
      if (basis === "SCHEDULED_MONTHLY_REFERENCE" && referenceMonthlyHours)
        return t("monthlyReferencePrice", { rate, hours: referenceMonthlyHours });
      return t("legacyPrice", { rate });
    },
  };
}
