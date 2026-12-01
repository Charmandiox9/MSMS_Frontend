"use client";

import { useFormatter, useTranslations } from "next-intl";
import {
  calculatePaymentPreview,
  type PaymentPreviewSchedule,
  type PaymentPreviewTariff,
} from "./payment-preview";

export default function PaymentPreviewCard({
  tariff,
  startsOn,
  endsOn,
  schedules,
  weeklyHours,
}: {
  tariff: PaymentPreviewTariff;
  startsOn: string;
  endsOn: string;
  schedules: readonly PaymentPreviewSchedule[];
  weeklyHours: number;
}) {
  const t = useTranslations("AssistantshipsPage");
  const format = useFormatter();
  const formatClp = (value: number) =>
    format.number(value, {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    });

  const preview = calculatePaymentPreview({
    startsOn,
    endsOn,
    tariff,
    schedules,
    weeklyHours,
  });

  if (!preview) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-muted/30 p-3 text-xs text-muted-foreground sm:col-span-2">
        {t(
          tariff.basis === "LEGACY_MONTHLY_WEEKLY_HOUR"
            ? "form.paymentPreviewLegacyHint"
            : "form.paymentPreviewScheduledHint",
        )}
      </p>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-muted/30 p-3.5 text-sm sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-foreground">
          {t("form.paymentPreviewTitle")}
        </p>
        <p className="font-semibold tabular-nums text-foreground">
          {t("form.paymentPreviewTotal", {
            amount: formatClp(preview.totalAmountClp),
          })}
        </p>
      </div>
      <ul className="divide-y divide-border/60 text-xs">
        {preview.months.map((item) => {
          const monthLabel = format.dateTime(
            new Date(`${item.month}-01T00:00:00.000Z`),
            { month: "long", year: "numeric", timeZone: "UTC" },
          );
          return (
            <li
              key={item.month}
              className="flex items-center justify-between gap-3 py-1.5"
            >
              <span className="capitalize text-muted-foreground">
                {monthLabel}
              </span>
              <span className="flex items-center gap-3 tabular-nums">
                {item.scheduledMinutes !== null && (
                  <span className="text-muted-foreground">
                    {t("form.paymentPreviewHours", {
                      hours: Number((item.scheduledMinutes / 60).toFixed(2)),
                    })}
                  </span>
                )}
                <span className="font-medium text-foreground">
                  {formatClp(item.amountClp)}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
