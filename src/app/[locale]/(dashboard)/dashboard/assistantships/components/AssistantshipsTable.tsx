"use client";

import { useState } from "react";
import AssistantshipResendDialog, { type ResendTarget } from "./AssistantshipResendDialog";
import { Eye, Mail, Pencil } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { formatScheduleTime } from "../assistantship-schedule";
import type { Assistantship } from "../graphql";
import type { AssistantshipBlockOption } from "../schema-types";

const stateClass = {
  ACTIVE:
    "border border-success/40 bg-success-surface text-success font-semibold",
  SCHEDULED:
    "border border-primary/30 bg-primary/10 text-primary font-semibold",
  COMPLETED:
    "border border-border bg-muted/60 text-muted-foreground font-semibold",
};

export default function AssistantshipsTable({
  items,
  blocks,
  onView,
  onEdit,
}: {
  items: Assistantship[];
  blocks: AssistantshipBlockOption[];
  onView?: (item: Assistantship) => void;
  onEdit?: (item: Assistantship) => void;
}) {
  const t = useTranslations("AssistantshipsPage");
  const format = useFormatter();
  const [target, setTarget] = useState<ResendTarget | null>(null);

  const blockLabel = (startsAtMinute: number, endsAtMinute: number) => {
    const code = blocks.find(
      (block) =>
        block.startsAtMinute === startsAtMinute &&
        block.endsAtMinute === endsAtMinute,
    )?.code;
    return code ? `${code} · ` : "";
  };

  const date = (value: string) =>
    format.dateTime(new Date(`${value}T00:00:00Z`), {
      dateStyle: "medium",
      timeZone: "UTC",
    });

  const hasActions = Boolean(onView || onEdit);

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-sm">
        <caption className="sr-only">{t("history.title")}</caption>
        <thead className="bg-muted/40 text-xs text-muted-foreground">
          <tr>
            {[
              "assistant",
              "course",
              "semester",
              "period",
              "schedule",
              "state",
              ...(hasActions ? ["actions"] : []),
            ].map((column) => (
              <th key={column} scope="col" className="px-5 py-3 font-semibold">
                {t(`table.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => (
            <tr
              key={item.id}
              className="align-top transition-colors hover:bg-muted/25"
            >
              <td className="px-5 py-4">
                {onView ? (
                  <Button
                    variant="tertiary"
                    onClick={() => onView(item)}
                    className="justify-start px-0 text-start enabled:hover:bg-transparent enabled:hover:underline"
                  >
                    {item.assistantName}
                  </Button>
                ) : (
                  <p className="font-semibold text-foreground">
                    {item.assistantName}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.assistantEmail}
                </p>
                {item.studentCode && (
                  <p className="mt-0.5 text-xs text-muted-foreground font-mono">
                    {item.studentCode}
                  </p>
                )}
              </td>
              <td className="px-5 py-4">
                <p className="font-semibold text-foreground">
                  {item.courseName}
                </p>
                <p className="mt-1 text-xs tabular-nums text-primary font-medium">
                  {t("nrc", { nrc: item.nrc ?? "—" })}
                  {item.courseCode && ` · ${item.courseCode}`}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.teacherName ?? "—"}
                </p>
              </td>
              <td className="px-5 py-4 font-medium text-foreground">
                {item.semesterName}
              </td>
              <td className="px-5 py-4 text-xs text-muted-foreground">
                <p className="mb-2 font-semibold text-foreground">
                  {t("form.assistantshipNrc")}: {item.assistantshipNrc ?? "—"}
                </p>
                <p>{date(item.startsOn)}</p>
                <p className="mt-1">
                  {item.endsOn ? date(item.endsOn) : t("table.noEnd")}
                </p>
                {item.weeklyHours !== null && (
                  <p className="mt-2 tabular-nums text-foreground font-medium">
                    {t("table.hours", { hours: item.weeklyHours })}
                  </p>
                )}
              </td>
              <td className="px-5 py-4 text-xs text-muted-foreground">
                {item.schedules.length ? (
                  <ul className="space-y-2">
                    {item.schedules.map((schedule, index) => (
                      <li key={index}>
                        <p className="font-medium text-foreground">
                          {t(`days.${schedule.weekday}`)} ·{" "}
                          <span className="tabular-nums">
                            {blockLabel(
                              schedule.startsAtMinute,
                              schedule.endsAtMinute,
                            )}
                            {formatScheduleTime(schedule.startsAtMinute)}–
                            {formatScheduleTime(schedule.endsAtMinute)}
                          </span>
                        </p>
                        {schedule.location && (
                          <p className="mt-0.5 text-muted-foreground">{schedule.location}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="italic text-muted-foreground">{t("table.noSchedule")}</span>
                )}
              </td>
              <td className="px-5 py-4">
                <span
                  className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${stateClass[item.state]}`}
                >
                  {t(`states.${item.state}`)}
                </span>
              </td>
              {hasActions && (
                <td className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {onView && (
                      <Button
                        variant="secondary"
                        onClick={() => onView(item)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t("detail.viewDetail")}</span>
                      </Button>
                    )}
                    {onEdit && (
                      <Button
                        variant="secondary"
                        onClick={() => onEdit(item)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t("edit")}</span>
                      </Button>
                    )}
                    {onEdit && (
                      <div className="flex w-full flex-wrap gap-1">
                        <span className="w-full text-xs text-muted-foreground">{t("resend.confirm")}</span>
                        {(["STUDENT", "TEACHER"] as const).map(recipient => {
                          const unavailable = !item.schedules.length || !item.endsOn
                            ? t("resend.incomplete")
                            : recipient === "TEACHER" && (!item.teachingAssignmentId || !item.teacherName || !item.nrc)
                              ? t("resend.noTeacher")
                              : undefined;
                          return (
                            <Button
                              key={recipient}
                              variant="secondary"
                              className="px-2 text-xs"
                              disabled={Boolean(unavailable)}
                              title={unavailable ?? t(`resend.action.${recipient}`)}
                              aria-label={t(`resend.action.${recipient}`)}
                              onClick={() => setTarget({ item, recipient })}
                            >
                              <Mail className="size-3.5" aria-hidden="true" />
                              {t(`resend.label.${recipient}`)}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {target && <AssistantshipResendDialog {...target} onClose={() => setTarget(null)} />}
    </div>
  );
}
