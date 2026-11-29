"use client";

import { ClipboardCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";

const STEPS = ["review", "complete", "confirm"] as const;

export default function AssistantshipWorkflowGuide({
  onReview,
}: {
  onReview: () => void;
}) {
  const t = useTranslations("AssistantshipApplications.workflow");

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <ClipboardCheck aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">{t("title")}</h2>
          </div>
          <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex min-w-0 items-start gap-2 rounded-xl bg-muted p-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-selection text-xs font-bold text-foreground">
                  {index + 1}
                </span>
                <span className="text-sm leading-relaxed text-foreground">{t(`steps.${step}`)}</span>
              </li>
            ))}
          </ol>
        </div>
        <Button type="button" variant="primary" onClick={onReview} className="shrink-0">
          {t("open")}
        </Button>
      </div>
    </section>
  );
}
