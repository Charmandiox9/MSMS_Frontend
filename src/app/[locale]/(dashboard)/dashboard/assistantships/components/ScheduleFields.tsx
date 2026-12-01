"use client";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import { formatScheduleTime } from "../assistantship-schedule";
import type { AssistantshipBlockOption } from "../schema-types";
export interface ScheduleDraft {
  id: string;
  weekday: string;
  block: string;
  location: string;
}
export default function ScheduleFields({
  value,
  onChange,
  blocks,
}: {
  value: ScheduleDraft[];
  onChange: (schedules: ScheduleDraft[]) => void;
  blocks: AssistantshipBlockOption[];
}) {
  const t = useTranslations("AssistantshipsPage");
  const update = (id: string, patch: Partial<ScheduleDraft>) =>
    onChange(
      value.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  return (
    <fieldset className="space-y-3">
      <legend className="text-base font-semibold text-foreground">
        {t("form.schedule")}
      </legend>
      <p className="text-sm text-muted-foreground">{t("form.scheduleHint")}</p>
      {value.map((item, index) => (
        <div
          key={item.id}
          className="grid gap-4 rounded-xl border border-border bg-muted/40 p-4 sm:grid-cols-2"
        >
          <FormField label={t("form.day")} id={`day-${item.id}`}>
            {(field) => (
              <Select
                {...field}
                required
                value={item.weekday}
                onChange={(event) =>
                  update(item.id, { weekday: event.target.value })
                }
              >
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <option key={day} value={day}>
                    {t(`days.${day}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField label={t("form.block")} id={`block-${item.id}`}>
            {(field) => (
              <Select
                {...field}
                required
                value={item.block}
                onChange={(event) => update(item.id, { block: event.target.value })}
              >
                <option value="">{t("form.selectBlock")}</option>
                {blocks.map((block) => (
                  <option key={block.code} value={block.code}>
                    {block.code.startsWith("legacy-") ? t("form.historicalBlock") : block.code} ·{" "}
                    {formatScheduleTime(block.startsAtMinute)}–{formatScheduleTime(block.endsAtMinute)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField label={t("form.location")} id={`location-${item.id}`}>
            {(field) => (
              <Input
                {...field}
                maxLength={200}
                value={item.location}
                onChange={(event) =>
                  update(item.id, { location: event.target.value })
                }
              />
            )}
          </FormField>
          <Button
            variant="tertiary"
            className="self-end text-danger sm:justify-self-end"
            onClick={() =>
              onChange(value.filter((schedule) => schedule.id !== item.id))
            }
            aria-label={t("form.removeSchedule", { number: index + 1 })}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            <span>{t("form.remove")}</span>
          </Button>
        </div>
      ))}
      <Button
        variant="secondary"
        disabled={value.length >= 14 || blocks.length === 0}
        onClick={() =>
          onChange([
            ...value,
            {
              id: crypto.randomUUID(),
              weekday: "1",
              block: "",
              location: "",
            },
          ])
        }
      >
        <Plus className="size-4" aria-hidden="true" />
        <span>{t("form.addSchedule")}</span>
      </Button>
    </fieldset>
  );
}
