import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import type { Assistantship, SemesterOption } from "../graphql";

export function todayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AssistantshipPeriodFields({
  semester,
  approvedOn,
  startsOn,
  endsOn,
  onApprovedOnChange,
  onStartsOnChange,
  onEndsOnChange,
}: {
  semester?: SemesterOption;
  approvedOn: string;
  startsOn: string;
  endsOn: string;
  onApprovedOnChange: (value: string) => void;
  onStartsOnChange: (value: string) => void;
  onEndsOnChange: (value: string) => void;
}) {
  const t = useTranslations("AssistantshipsPage");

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
              value={approvedOn}
              onChange={(event) => onApprovedOnChange(event.target.value)}
              type="date"
              required
            />
          )}
        </FormField>
        <FormField id="register-start" label={t("form.startsOn")}>
          {(field) => (
            <Input
              {...field}
              name="startsOn"
              type="date"
              min={semester?.startsOn}
              max={semester?.endsOn}
              value={startsOn}
              onChange={(event) => onStartsOnChange(event.target.value)}
              required
            />
          )}
        </FormField>
        <FormField id="register-end" label={t("form.endsOn")}>
          {(field) => (
            <Input
              {...field}
              name="endsOn"
              type="date"
              min={semester?.startsOn}
              max={semester?.endsOn}
              value={endsOn}
              onChange={(event) => onEndsOnChange(event.target.value)}
              required
            />
          )}
        </FormField>
      </div>
    </fieldset>
  );
}
