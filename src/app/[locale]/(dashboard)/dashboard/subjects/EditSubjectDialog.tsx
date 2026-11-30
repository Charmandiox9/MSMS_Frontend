"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import { Input, Select } from "@/components/ui/FormControls";
import FormModal from "@/components/ui/FormModal";
import ScheduleFieldsSkeleton from "./ScheduleFieldsSkeleton";
import { apiFetch } from "@/lib/api";
import type { CurrentCourseCatalog } from "@/types/academic";

type Schedule = { day: string; block: string; location?: string | null };
type Options = {
  days: string[];
  blocks: { code: string; startsAtMinute: number; endsAtMinute: number }[];
};
export type EditableSubject = {
  nrc: string;
  name: string;
  entries: (Schedule & { kind?: string; course: { code: string | null } })[];
};
export default function EditSubjectDialog({
  subject,
  onClose,
  onSaved,
}: {
  subject?: EditableSubject;
  onClose: () => void;
  onSaved: (nrc: string) => void;
}) {
  const t = useTranslations("SubjectsPage");
  const format = useFormatter();
  const [name, setName] = useState(subject?.name ?? "");
  const [code, setCode] = useState(subject?.entries[0]?.course.code ?? "");
  const [nrc, setNrc] = useState(subject?.nrc ?? "");
  const [semesterId, setSemesterId] = useState<string | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>(
    subject?.entries
      .filter((entry) => entry.kind !== "ASSISTANTSHIP")
      .map(({ day, block, location }) => ({ day, block, location })) ?? [],
  );
  const [options, setOptions] = useState<Options | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);
  const loadError = t("errors.load");
  const creating = !subject;
  const noSemesterError = t("createForm.noSemester");
  const formatTime = (minute: number) =>
    format.dateTime(new Date(Date.UTC(2000, 0, 1, 0, minute)), {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    });
  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Options>("/academic/courses/options"),
      creating
        ? apiFetch<CurrentCourseCatalog>("/academic/courses/current")
        : Promise.resolve(null),
    ])
      .then(([value, catalog]) => {
        if (active) {
          setOptions(value);
          setSemesterId(catalog?.semester?.id ?? null);
          setError(creating && !catalog?.semester ? noSemesterError : null);
          if (creating && value.days[0] && value.blocks[0]) {
            setSchedules([
              { day: value.days[0], block: value.blocks[0].code, location: "" },
            ]);
          }
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : loadError);
      });
    return () => {
      active = false;
    };
  }, [loadError, noSemesterError, retry, creating]);
  const update = (index: number, value: Partial<Schedule>) =>
    setSchedules((current) =>
      current.map((schedule, position) =>
        position === index ? { ...schedule, ...value } : schedule,
      ),
    );
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || !options || (creating && !semesterId)) return;
    if (
      new Set(schedules.map((schedule) => `${schedule.day}|${schedule.block}`))
        .size !== schedules.length
    ) {
      setError(t("editForm.duplicate"));
      return;
    }
    setSaving(true);
    setError(null);
    const operation = apiFetch<{ nrc: string }>(
      subject
        ? `/academic/courses/${encodeURIComponent(subject.nrc)}`
        : "/academic/courses",
      {
        method: subject ? "PATCH" : "POST",
        body: JSON.stringify({
          name: name.trim(),
          code: code.trim() || null,
          nrc: nrc.trim(),
          ...(creating ? { semesterId } : {}),
          schedules: schedules.map((schedule) => ({
            ...schedule,
            location: schedule.location?.trim() || null,
          })),
        }),
      },
    );
    toast.promise(operation, {
      loading: t("editForm.saving"),
      success: t(creating ? "createForm.saved" : "editForm.saved"),
      error: (cause: unknown) =>
        cause instanceof Error ? cause.message : t("editForm.error"),
    });
    try {
      const result = await operation;
      onSaved(result.nrc);
    } catch {
      // El toast ya comunica el error de guardado.
    } finally {
      setSaving(false);
    }
  };
  return (
    <FormModal
      isOpen
      onClose={() => {
        if (!saving) onClose();
      }}
      title={t(creating ? "createForm.title" : "editForm.title")}
      description={t(
        creating ? "createForm.description" : "editForm.description",
      )}
      closeLabel={t("close")}
      size="4xl"
      closeOnEscape={!saving}
      closeOnBackdropClick={!saving}
      footer={
        <>
          <Button
            variant="tertiary"
            disabled={saving}
            data-modal-dismiss
            onClick={onClose}
          >
            {t("editForm.cancel")}
          </Button>
          <Button
            type="submit"
            form="edit-subject"
            loading={saving}
            disabled={
              !options ||
              !schedules.length ||
              (creating && !semesterId)
            }
          >
            {t(
              saving
                ? "editForm.saving"
                : creating
                  ? "createForm.save"
                  : "editForm.save",
            )}
          </Button>
        </>
      }
    >
      <form
        id="edit-subject"
        onSubmit={(event) => void submit(event)}
        className="space-y-5"
      >
        <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">{t("subjectColumn")}</legend>
          <FormField id="subject-name" label={t("editForm.name")} className="sm:col-span-2">
            {(field) => (
              <Input
                {...field}
                required
                maxLength={200}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            )}
          </FormField>
          <FormField id="subject-code" label={t("editForm.code")}>
            {(field) => (
              <Input {...field} maxLength={50} value={code} onChange={(event) => setCode(event.target.value)} />
            )}
          </FormField>
          <FormField id="subject-nrc" label={t("nrcLabel")}>
            {(field) => (
              <Input {...field} required maxLength={50} value={nrc} onChange={(event) => setNrc(event.target.value)} />
            )}
          </FormField>
        </fieldset>
        <p className="text-xs text-muted-foreground">
          {t(creating ? "createForm.catalogHint" : "editForm.catalogHint")}
        </p>
        {error && (
          <div className="space-y-2 rounded-lg bg-danger-surface p-3 text-sm text-danger">
            <p role="alert">{error}</p>
            {!options && (
              <Button
                variant="secondary"
                onClick={() => {
                  setError(null);
                  setRetry((value) => value + 1);
                }}
              >
                {t("editForm.retry")}
              </Button>
            )}
          </div>
        )}
        {!options ? (
          !error && <ScheduleFieldsSkeleton label={t("loading")} />
        ) : (
          <fieldset disabled={saving} className="space-y-3">
            <legend className="mb-3 text-sm font-bold">
              {t("scheduleColumn")}
            </legend>
            {schedules.map((schedule, index) => (
              <div
                key={index}
                className="grid items-end gap-3 rounded-xl border border-border bg-muted p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]"
              >
                <FormField id={`subject-day-${index}`} label={t("editForm.day")}>
                  {(field) => (
                    <Select {...field} value={schedule.day} onChange={(event) => update(index, { day: event.target.value })}>
                      {options.days.map((day) => (
                        <option key={day} value={day}>{t(`days.${day}`)}</option>
                      ))}
                    </Select>
                  )}
                </FormField>
                <FormField id={`subject-block-${index}`} label={t("block")}>
                  {(field) => (
                    <Select {...field} value={schedule.block} onChange={(event) => update(index, { block: event.target.value })}>
                      {options.blocks.map((block) => (
                        <option key={block.code} value={block.code}>
                          {t("editForm.blockOption", {
                            block: block.code,
                            start: formatTime(block.startsAtMinute),
                            end: formatTime(block.endsAtMinute),
                          })}
                        </option>
                      ))}
                    </Select>
                  )}
                </FormField>
                <FormField id={`subject-room-${index}`} label={t("room")}>
                  {(field) => (
                    <Input
                      {...field}
                      maxLength={200}
                      value={schedule.location ?? ""}
                      onChange={(event) => update(index, { location: event.target.value })}
                    />
                  )}
                </FormField>
                <Button
                  variant="secondary"
                  disabled={schedules.length <= 1}
                  aria-label={t("editForm.remove", { index: index + 1 })}
                  onClick={() =>
                    setSchedules((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                  className="text-danger not-disabled:hover:bg-danger-surface"
                >
                  {t("editForm.removeShort")}
                </Button>
              </div>
            ))}
            <Button
              variant="secondary"
              disabled={
                schedules.length >= options.days.length * options.blocks.length
              }
              onClick={() => {
                const free = options.days
                  .flatMap((day) =>
                    options.blocks.map(({ code: block }) => ({
                      day,
                      block,
                      location: "",
                    })),
                  )
                  .find(
                    (slot) =>
                      !schedules.some(
                        (schedule) =>
                          schedule.day === slot.day &&
                          schedule.block === slot.block,
                      ),
                  );
                if (free) setSchedules((current) => [...current, free]);
              }}
            >
              {t("editForm.add")}
            </Button>
          </fieldset>
        )}
      </form>
    </FormModal>
  );
}
