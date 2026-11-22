"use client";
import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import FormModal from "@/components/ui/FormModal";
import Modal from "@/components/ui/Modal";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import {
  ASSIGNMENTS,
  CAREER_COURSES,
  TARIFFS,
  REGISTER,
  UPDATE,
  type Assistantship,
  type Registration,
  type SemesterOption,
} from "../graphql";
import { assistantshipErrorKey } from "../errors";
import type { ApplicationDetail } from "../applications";
import StudentIdentityFields, {
  useAssistantshipStudent,
} from "./StudentIdentityFields";
import ScheduleFields, { type ScheduleDraft } from "./ScheduleFields";
import RegistrationAcademicFields from "./RegistrationAcademicFields";
import AssistantshipPeriodFields from "./AssistantshipPeriodFields";
import type {
  AssistantshipCareerOption,
  AssistantshipBlockOption,
} from "../schema-types";

export default function RegisterAssistantshipDialog({
  semesters,
  careers = [],
  blocks,
  initialRecord,
  initialSemesterId,
  application,
  onClose,
  onRegistered,
}: {
  semesters: SemesterOption[];
  careers?: AssistantshipCareerOption[];
  blocks: AssistantshipBlockOption[];
  initialRecord?: Assistantship;
  initialSemesterId?: string;
  application?: ApplicationDetail;
  onClose: () => void;
  onRegistered: (semesterId: string) => void;
}) {
  const t = useTranslations("AssistantshipsPage");
  const modalText = useTranslations("Modal");
  const format = useFormatter();
  const applicationsText = useTranslations("AssistantshipApplications");
  const savingRef = useRef(false);
  const [semesterId, setSemesterId] = useState(
    initialRecord?.semesterId ??
      initialSemesterId ??
      semesters.find((semester) => semester.isActive)?.id ??
      semesters[0]?.id ??
      "",
  );
  const [assignmentId, setAssignmentId] = useState(
    initialRecord?.teachingAssignmentId ?? "",
  );
  const [selectedCareerId, setSelectedCareerId] = useState(
    initialRecord?.careerId ?? "",
  );
  const [courseId, setCourseId] = useState(initialRecord?.courseId ?? "");
  const [tariffId, setTariffId] = useState(initialRecord?.tariffId ?? "");
  const identity = useAssistantshipStudent(
    initialRecord ?? (application ? {
      assistantEmail: application.student?.email ?? application.studentEmail,
      studentId: application.student?.id ?? null,
    } : undefined),
  );
  const { student, lookupReady } = identity;
  const careerId = selectedCareerId || student?.careerId || "";
  const effectiveBlocks = [
    ...blocks,
    ...(initialRecord?.schedules ?? []).flatMap((schedule, index) =>
      blocks.some(
        (block) =>
          block.startsAtMinute === schedule.startsAtMinute &&
          block.endsAtMinute === schedule.endsAtMinute,
      )
        ? []
        : [
            {
              code: `legacy-${index}`,
              startsAtMinute: schedule.startsAtMinute,
              endsAtMinute: schedule.endsAtMinute,
            },
          ],
    ),
  ];
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(() =>
    (initialRecord?.schedules ?? []).map((schedule, index) => ({
      id: crypto.randomUUID(),
      weekday: String(schedule.weekday),
      location: schedule.location ?? "",
      block:
        effectiveBlocks.find(
          (block) =>
            block.startsAtMinute === schedule.startsAtMinute &&
            block.endsAtMinute === schedule.endsAtMinute,
        )?.code ?? `legacy-${index}`,
    })),
  );
  const semester = semesters.find((item) => item.id === semesterId);
  const historical = !!semester && !semester.isActive;
  const availableSemesters = semesters.filter(
    (item) =>
      item.isActive ||
      item.endsOn <
        (semesters.find((item) => item.isActive)?.startsOn ??
          new Date().toISOString().slice(0, 10)),
  );
  const courses = useQuery(CAREER_COURSES, {
    variables: { careerId },
    skip: !historical || !careerId,
    fetchPolicy: "network-only",
  });
  const assignments = useQuery(ASSIGNMENTS, {
    variables: { semesterId },
    skip: !semesterId || historical,
    fetchPolicy: "network-only",
  });
  const tariffs = useQuery(TARIFFS, {
    variables: { semesterId },
    skip: !semesterId,
    fetchPolicy: "network-only",
  });
  const [register, { loading: saving }] = useMutation(REGISTER);
  const [update, { loading: updating }] = useMutation(UPDATE);
  const busy = saving || updating;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingRef.current || !lookupReady) return;
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const input: Registration = {
      ...(application ? { applicationId: application.id } : {}),
      semesterId,
      teachingAssignmentId: historical
        ? initialRecord?.semesterId === semesterId &&
          initialRecord.courseId === courseId
          ? (initialRecord.teachingAssignmentId ?? undefined)
          : undefined
        : assignmentId,
      courseId: historical ? courseId : undefined,
      careerId: historical ? careerId : undefined,
      courseNrc: historical ? text("courseNrc") || undefined : undefined,
      studentId: student!.id,
      tariffId,
      assistantshipNrc: text("assistantshipNrc"),
      approvedOn: text("approvedOn"),
      startsOn: text("startsOn"),
      endsOn: text("endsOn"),
      approvalConfirmed: form.get("approvalConfirmed") === "on",
      weeklyHours: Number(text("weeklyHours")),
      schedules: schedules.map((schedule) => {
        const block = effectiveBlocks.find(
          (item) => item.code === schedule.block,
        )!;
        return {
          weekday: Number(schedule.weekday),
          startsAtMinute: block.startsAtMinute,
          endsAtMinute: block.endsAtMinute,
          location: schedule.location.trim() || undefined,
        };
      }),
    };
    savingRef.current = true;
    try {
      const notifySchedule = !initialRecord && form.get("notifySchedule") === "on";
      const operation = initialRecord
        ? update({ variables: { id: initialRecord.id, input } }).then(() => null)
        : register({ variables: { input: { ...input, ...(notifySchedule ? { notifySchedule } : {}) } } })
            .then(({ data }) => data?.registerAssistantship.scheduleNotificationSent);
      toast.promise(operation, {
        loading: t("form.saving"),
        success: (sent) => t(initialRecord ? "form.updated" : !notifySchedule
          ? "form.success"
          : sent === true ? "form.scheduleEmailSent" : "form.scheduleEmailFailed"),
        error: (error: unknown) => t(`errors.${assistantshipErrorKey(error)}`),
      });
      await operation;
      onRegistered(semesterId);
    } catch {
      /* The toast shows the translated error; retain the form for correction. */
    } finally {
      savingRef.current = false;
    }
  };

  if (!semesters.length) {
    return (
      <Modal
        isOpen={true}
        onClose={onClose}
        size="2xl"
        title={t(initialRecord ? "form.editTitle" : "form.title")}
        description={t("form.description")}
        closeLabel={modalText("close")}
        footer={
          <Button variant="secondary" onClick={onClose}>
            {t("form.close")}
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">{t("form.noSemesters")}</p>
      </Modal>
    );
  }

  return (
    <FormModal
      isOpen={true}
      onClose={() => {
        if (!savingRef.current && !busy) onClose();
      }}
      closeOnEscape={!busy}
      closeOnBackdropClick={!busy}
      showCloseButton={!busy}
      size="full"
      title={t(initialRecord ? "form.editTitle" : "form.title")}
      description={t("form.description")}
      closeLabel={t("form.close")}
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-3">
          <Button
            variant="tertiary"
            disabled={busy}
            data-modal-dismiss
            onClick={onClose}
          >
            {t("form.cancel")}
          </Button>
          <Button
            type="submit"
            form="assistantship-form"
            loading={busy}
            disabled={
              busy ||
              !lookupReady ||
              !student ||
              !schedules.length ||
              (historical
                ? !courseId ||
                  !careerId ||
                  courses.loading ||
                  Boolean(courses.error)
                : !assignmentId ||
                  assignments.loading ||
                  Boolean(assignments.error)) ||
              !tariffId ||
              tariffs.loading ||
              Boolean(tariffs.error)
            }
          >
            {t(
              busy
                ? "form.saving"
                : initialRecord
                  ? "form.update"
                  : "form.save",
            )}
          </Button>
        </div>
      }
    >
      <form
        id="assistantship-form"
        onSubmit={(event) => void submit(event)}
        aria-busy={busy}
        inert={busy}
        className={`space-y-6 ${busy ? "opacity-60" : ""}`}
      >
        {application && (
          <p className="rounded-xl border border-border bg-muted p-3 text-sm">
            {applicationsText("completionContext", { name: application.name, subject: application.subject })}
          </p>
        )}
        <RegistrationAcademicFields
          semesters={availableSemesters}
          semesterId={semesterId}
          onSemesterChange={(value) => {
            setSemesterId(value);
            setAssignmentId("");
            setCourseId("");
            setTariffId("");
          }}
          selection={historical ? {
            historical: true,
            careerId,
            careers,
            courses: courses.data?.assistantshipCareerCourses ?? [],
            courseId,
            nrc: initialRecord?.nrc ?? "",
            onCareerChange: (value) => {
              setSelectedCareerId(value);
              setCourseId("");
            },
            onCourseChange: setCourseId,
          } : {
            historical: false,
            assignments: assignments.data?.assistantshipAssignments ?? [],
            assignmentId,
            onAssignmentChange: setAssignmentId,
          }}
          loading={historical ? courses.loading : assignments.loading}
          failed={Boolean(historical ? courses.error : assignments.error)}
          onRetry={() => void (
            historical ? courses.refetch() : assignments.refetch()
          ).catch(() => undefined)}
        />

        <fieldset className="space-y-3">
          <legend className="text-base font-semibold text-foreground">
            {t("form.student")}
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <StudentIdentityFields
              identity={identity}
              onStudentChange={() => {
                setSelectedCareerId("");
                setCourseId("");
              }}
            />
            <FormField id="register-code" label={t("form.assistantshipNrc")}>
              {(field) => (
                <Input
                  {...field}
                  name="assistantshipNrc"
                  defaultValue={initialRecord?.assistantshipNrc ?? ""}
                  required
                  maxLength={50}
                />
              )}
            </FormField>
            <FormField id="register-hours" label={t("form.hours")}>
              {(field) => (
                <Input
                  {...field}
                  name="weeklyHours"
                  defaultValue={initialRecord?.weeklyHours ?? ""}
                  type="number"
                  min="0.01"
                  max="168"
                  step="0.01"
                  required
                />
              )}
            </FormField>
            <FormField id="register-tariff" label={t("form.tariff")} description={t("form.tariffBasis")}>
              {(field) => (
                <Select
                  {...field}
                  value={tariffId}
                  required
                  disabled={tariffs.loading || !tariffs.data?.assistantshipTariffs.length}
                  onChange={(event) => setTariffId(event.target.value)}
                >
                  <option value="">{t("form.selectTariff")}</option>
                  {tariffs.data?.assistantshipTariffs.map((tariff) => (
                    <option key={tariff.id} value={tariff.id}>
                      {tariff.name} · {format.number(tariff.monthlyRateClp, { style: "currency", currency: "CLP", maximumFractionDigits: 0 })}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            {tariffs.loading && (
              <SkeletonStatus label={t("loading")} className="sm:col-span-2">
                <Skeleton className="h-11 w-full rounded-xl" />
              </SkeletonStatus>
            )}
            {tariffs.error && (
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                <p role="alert" className="text-sm text-danger">{t("tariffs.loadError")}</p>
                <Button
                  variant="secondary"
                  onClick={() => void tariffs.refetch().catch(() => undefined)}
                >
                  {t("retry")}
                </Button>
              </div>
            )}
            {!tariffs.loading && !tariffs.error && !tariffs.data?.assistantshipTariffs.length && (
              <p role="status" className="rounded-xl bg-muted p-3 text-xs text-muted-foreground sm:col-span-2">
                {t("form.noTariffs")}
              </p>
            )}
          </div>
        </fieldset>

        <AssistantshipPeriodFields semester={semester} initialRecord={initialRecord} />

        <fieldset className="rounded-xl border border-border bg-muted/40 px-4 py-3">
          <legend className="px-1 text-sm font-semibold text-foreground">
            {t("form.approvalSection")}
          </legend>
          <label className="flex min-h-11 items-start gap-3 text-sm font-medium leading-relaxed text-foreground">
            <input
              name="approvalConfirmed"
              defaultChecked={Boolean(initialRecord)}
              type="checkbox"
              required
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            {t("form.confirmApproval")}
          </label>
        </fieldset>

        <ScheduleFields
          value={schedules}
          onChange={setSchedules}
          blocks={effectiveBlocks}
        />
        {!initialRecord && (
          <label className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm">
            <input type="checkbox" name="notifySchedule" className="size-4 shrink-0 accent-primary" />
            {t("form.notifySchedule")}
          </label>
        )}
      </form>
    </FormModal>
  );
}
