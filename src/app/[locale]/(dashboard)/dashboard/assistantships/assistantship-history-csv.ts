import { createCsv, downloadCsv } from "@/lib/csv";
import { formatScheduleTime } from "./assistantship-schedule";
import type { Assistantship } from "./graphql";
import type { AssistantshipBlockOption } from "./schema-types";

export const ASSISTANTSHIP_HISTORY_COLUMNS = [
  ["assistantName", "table.assistant"],
  ["assistantEmail", "form.studentEmail"],
  ["studentCode", "form.studentCode"],
  ["courseName", "table.course"],
  ["courseCode", "history.courseCode"],
  ["nrc", "history.courseNrc"],
  ["assistantshipNrc", "form.assistantshipNrc"],
  ["teacherName", "filters.teacher"],
  ["semesterName", "filters.semester"],
  ["approvedOn", "form.approvedOn"],
  ["startsOn", "form.startsOn"],
  ["endsOn", "form.endsOn"],
  ["weeklyHours", "form.hours"],
  ["tariffName", "tariffs.selected"],
  ["estimatedAmountClp", "tariffs.estimatedTotal"],
  ["state", "filters.state"],
  ["schedule", "table.schedule"],
] as const;

export function assistantshipHistoryExcelLabels(
  translate: (key: string) => string,
) {
  return ASSISTANTSHIP_HISTORY_COLUMNS.map(([, label]) => translate(label));
}

function formatSchedule(
  schedules: Assistantship["schedules"],
  blocks: AssistantshipBlockOption[],
  translate: (key: string) => string,
) {
  if (!schedules.length) return translate("table.noSchedule");

  return schedules.map((schedule) => {
    const block = blocks.find(
      ({ startsAtMinute, endsAtMinute }) =>
        startsAtMinute === schedule.startsAtMinute &&
        endsAtMinute === schedule.endsAtMinute,
    )?.code;
    const day = translate(`days.${schedule.weekday}`);
    const period = `${formatScheduleTime(schedule.startsAtMinute)}-${formatScheduleTime(schedule.endsAtMinute)}`;
    return `${day} ${block ? `${block} · ` : ""}${period}${schedule.location ? ` (${schedule.location})` : ""}`;
  }).join(" | ");
}

export function downloadAssistantshipHistory(
  items: Assistantship[],
  blocks: AssistantshipBlockOption[],
  translate: (key: string) => string,
) {
  const rows = items.map((item) => {
    const state = translate(`states.${item.state}`);
    const schedule = formatSchedule(item.schedules, blocks, translate);
    return Object.fromEntries(ASSISTANTSHIP_HISTORY_COLUMNS.map(([key]) => [
      key,
      key === "state" ? state : key === "schedule" ? schedule : item[key],
    ]));
  });
  const csv = createCsv(
    ASSISTANTSHIP_HISTORY_COLUMNS.map(([key]) => key),
    rows,
    assistantshipHistoryExcelLabels(translate),
  );
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(`historial_ayudantias_fcm_${date}.csv`, csv);
}
