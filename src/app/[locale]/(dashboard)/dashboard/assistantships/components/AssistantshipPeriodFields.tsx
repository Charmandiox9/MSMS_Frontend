import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import type { Assistantship, SemesterOption } from "../graphql";

function offsetDate(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function todayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AssistantshipPeriodFields({
  semester,
  initialRecord,
}: {
  semester?: SemesterOption;
  initialRecord?: Assistantship;
}) {
  const t = useTranslations("AssistantshipsPage");
  const suggestedStart = semester && offsetDate(semester.startsOn, 7);
  const suggestedEnd = semester && offsetDate(semester.endsOn, -7);
  const hasSuggestedPeriod = suggestedStart && suggestedEnd && suggestedStart <= suggestedEnd;
  const existingPeriod = initialRecord?.semesterId === semester?.id ? initialRecord : undefined;
  const defaultStart = existingPeriod?.startsOn ?? (hasSuggestedPeriod ? suggestedStart : undefined);
  const defaultEnd = existingPeriod
    ? existingPeriod.endsOn ?? semester?.endsOn
    : hasSuggestedPeriod ? suggestedEnd : undefined;
  const defaultApprovedOn = initialRecord?.approvedOn ?? todayDateString();

  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold text-foreground">
        {t("form.periodSection")}
      </legend>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="register-approval" label={t("form.approvedOn")}>
          {(field) => (
            <Input
              {...field}
              name="approvedOn"
              defaultValue={defaultApprovedOn}
              type="date"
              required
            />
          )}
        </FormField>
        <FormField id="register-start" label={t("form.startsOn")}>
          {(field) => (
            <Input
              key={`start-${semester?.id}`}
              {...field}
              name="startsOn"
              type="date"
              min={semester?.startsOn}
              max={semester?.endsOn}
              defaultValue={defaultStart}
              required
            />
          )}
        </FormField>
        <FormField id="register-end" label={t("form.endsOn")}>
          {(field) => (
            <Input
              key={`end-${semester?.id}`}
              {...field}
              name="endsOn"
              type="date"
              min={semester?.startsOn}
              max={semester?.endsOn}
              defaultValue={defaultEnd}
              required
            />
          )}
        </FormField>
      </div>
    </fieldset>
  );
}
