"use client";

import { UsersRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Modal from "@/components/ui/Modal";
import {
  SCHEDULE_BLOCKS,
  SCHEDULE_DAYS,
  type Instructor,
  type ScheduleRow,
} from "./subject-schedules";

type ScheduleModalProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  teachers?: Instructor[];
  entries: ScheduleRow[];
  onClose: () => void;
};

export default function ScheduleModal({
  title,
  eyebrow,
  description,
  teachers = [],
  entries,
  onClose,
}: ScheduleModalProps) {
  const t = useTranslations("SubjectsPage");
  const format = useFormatter();
  const slots = new Map<string, ScheduleRow[]>();
  const historical: ScheduleRow[] = [];

  for (const entry of entries) {
    if (!SCHEDULE_BLOCKS.some((block) => block === entry.block)) {
      historical.push(entry);
      continue;
    }
    const key = `${entry.day}|${entry.block}`;
    const slot = slots.get(key) ?? [];
    slot.push(entry);
    slots.set(key, slot);
  }

  function formatTime(minutes: number | undefined) {
    if (minutes === undefined) return undefined;
    return format.dateTime(new Date(Date.UTC(2000, 0, 1, 0, minutes)), {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      eyebrow={eyebrow}
      title={title}
      description={description}
      closeLabel={t("close")}
      size="6xl"
    >
      <div className="space-y-4">
        {teachers.length > 0 && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground wrap-anywhere">
            <UsersRound className="mt-1 size-4 shrink-0" aria-hidden="true" />
            {format.list(teachers.map((teacher) => teacher.name))}
          </p>
        )}
        {entries.length === 0 && (
          <p className="text-sm text-muted-foreground">{t("noScheduleEntries")}</p>
        )}
        {slots.size > 0 && <WeeklySchedule slots={slots} />}
        {historical.length > 0 && (
          <section className="space-y-3 rounded-xl border border-border bg-muted p-4">
            <h3 className="font-semibold">{t("otherSchedules")}</h3>
            <ul className="space-y-2">
              {historical.map((entry) => {
                const start = formatTime(entry.startsAtMinute);
                const end = formatTime(entry.endsAtMinute);
                const times = start && end ? t("scheduleTimeRange", { start, end }) : start ?? end;
                return (
                  <li key={entry.id}>
                    <ScheduleEntry entry={entry} slotLabel={t(`days.${entry.day}`)} times={times} />
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </Modal>
  );
}

function WeeklySchedule({ slots }: { slots: Map<string, ScheduleRow[]> }) {
  const t = useTranslations("SubjectsPage");
  return (
    <div className="grid gap-4 xl:grid-cols-8 xl:gap-0 xl:overflow-hidden xl:rounded-xl xl:border xl:border-border">
      <div aria-hidden="true" className="hidden xl:row-span-10 xl:grid xl:grid-rows-subgrid">
        <div className="bg-muted p-2 text-sm font-semibold">{t("block")}</div>
        {SCHEDULE_BLOCKS.map((block) => (
          <div key={block} className="border-t border-border bg-muted p-2 text-xs font-medium">
            {t(`blocks.${block}`)}
          </div>
        ))}
      </div>
      {SCHEDULE_DAYS.map((day) => {
        const daySlots = SCHEDULE_BLOCKS.map((block) => ({
          block,
          entries: slots.get(`${day}|${block}`) ?? [],
        }));
        const hasEntries = daySlots.some((slot) => slot.entries.length > 0);

        return (
          <section
            key={day}
            className={`${hasEntries ? "grid" : "hidden"} min-w-0 gap-2 xl:row-span-10 xl:grid xl:grid-rows-subgrid xl:gap-0 xl:border-l xl:border-border`}
          >
            <h3 className="text-sm font-semibold xl:bg-muted xl:p-2">{t(`days.${day}`)}</h3>
            {daySlots.map(({ block, entries }) => (
              <div
                key={block}
                className={`${entries.length ? "grid" : "hidden"} content-start gap-2 xl:grid xl:border-t xl:border-border xl:p-1`}
              >
                {entries.map((entry) => (
                  <ScheduleEntry key={entry.id} entry={entry} slotLabel={t(`blocks.${block}`)} compact />
                ))}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function ScheduleEntry({
  entry,
  slotLabel,
  times,
  compact = false,
}: {
  entry: ScheduleRow;
  slotLabel: string;
  times?: string;
  compact?: boolean;
}) {
  const t = useTranslations("SubjectsPage");
  const format = useFormatter();
  const isAssistantship = entry.kind === "ASSISTANTSHIP";
  const nrc = isAssistantship ? (entry.assistantshipNrc ?? entry.nrc) : entry.nrc;
  const instructor = isAssistantship
    ? entry.assistant?.name
    : entry.teachers.length > 0
      ? format.list(entry.teachers.map((teacher) => teacher.name))
      : t("noTeacher");

  return (
    <article className={`space-y-1 rounded-lg border border-border bg-card p-3 text-sm wrap-anywhere ${compact ? "xl:p-2 xl:text-xs" : ""}`}>
      <p className={`text-xs text-muted-foreground ${compact ? "xl:sr-only" : ""}`}>{slotLabel}</p>
      {times && <p className="text-xs text-muted-foreground">{times}</p>}
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 font-semibold text-foreground">{entry.course.name}</p>
        {isAssistantship && (
          <span
            aria-label={t("assistantship")}
            title={t("assistantship")}
            className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-selection text-xs font-semibold text-primary"
          >
            {t("assistantshipMarker")}
          </span>
        )}
      </div>
      <p className="text-muted-foreground">{t("nrcLabel")} {nrc}</p>
      {instructor && <p className="text-muted-foreground">{instructor}</p>}
      {entry.location && <p className="text-muted-foreground">{t("room")}: {entry.location}</p>}
    </article>
  );
}
