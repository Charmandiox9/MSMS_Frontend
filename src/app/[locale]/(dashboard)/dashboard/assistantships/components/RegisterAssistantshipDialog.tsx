"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { useTranslations } from "next-intl";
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
import AssistantshipPeriodFields, {
  todayDateString,
} from "./AssistantshipPeriodFields";
import PaymentPreviewCard from "./PaymentPreviewCard";
import { offsetIsoDate } from "./payment-preview";
import {
  assistantshipDraftKey,
  clearAssistantshipDraft,
  readAssistantshipDraft,
  writeAssistantshipDraft,
  type AssistantshipRegistrationDraft,
} from "./registration-draft";
import { useAssistantshipTariffLabels } from "./use-assistantship-tariff-labels";
import type {
  AssistantshipCareerOption,
  AssistantshipBlockOption,
} from "../schema-types";

function defaultPeriodForSemester(
  semester?: SemesterOption,
  initialRecord?: Assistantship,
): { startsOn: string; endsOn: string } {
  if (!semester) return { startsOn: "", endsOn: "" };
  const suggestedStart = offsetIsoDate(semester.startsOn, 7);
  const suggestedEnd = offsetIsoDate(semester.endsOn, -7);
  const hasSuggested = suggestedStart <= suggestedEnd;
  const existing = initialRecord?.semesterId === semester.id ? initialRecord : undefined;
  return {
    startsOn: existing?.startsOn ?? (hasSuggested ? suggestedStart : ""),
    endsOn: existing
      ? existing.endsOn ?? semester.endsOn
      : hasSuggested ? suggestedEnd : "",
  };
}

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
  const tariffLabels = useAssistantshipTariffLabels();
  const applicationsText = useTranslations("AssistantshipApplications");
  const linkedAssignment = application?.assignment;
  const savingRef = useRef(false);
  const [semesterId, setSemesterId] = useState(
    initialRecord?.semesterId ??
      application?.semesterId ??
      initialSemesterId ??
      semesters.find((semester) => semester.isActive)?.id ??
      semesters[0]?.id ??
      "",
  );
  const [assignmentId, setAssignmentId] = useState(
    initialRecord?.teachingAssignmentId ?? linkedAssignment?.id ?? "",
  );
  const [selectedCareerId, setSelectedCareerId] = useState(
    initialRecord?.careerId ?? "",
  );
  const [courseId, setCourseId] = useState(initialRecord?.courseId ?? "");
  const [courseNrc, setCourseNrc] = useState(initialRecord?.nrc ?? "");
  const [assistantshipNrc, setAssistantshipNrc] = useState(
    initialRecord?.assistantshipNrc ?? "",
  );
  const [tariffId, setTariffId] = useState(initialRecord?.tariffId ?? "");
  const [weeklyHours, setWeeklyHours] = useState(
    initialRecord?.weeklyHours != null ? String(initialRecord.weeklyHours) : "",
  );
  const [approvedOn, setApprovedOn] = useState(
    initialRecord?.approvedOn ?? todayDateString(),
  );
  const [approvalConfirmed, setApprovalConfirmed] = useState(
    Boolean(initialRecord),
  );
  const [notifySchedule, setNotifySchedule] = useState(false);
  const draftKey = assistantshipDraftKey(initialRecord?.id, application?.id);
  const [savedDraft, setSavedDraft] = useState<AssistantshipRegistrationDraft | null>(
    () => readAssistantshipDraft(draftKey),
  );
  const [hasEdited, setHasEdited] = useState(false);
  const initialSemesterIdValue =
    initialRecord?.semesterId ??
    application?.semesterId ??
    initialSemesterId ??
    semesters.find((semester) => semester.isActive)?.id ??
    semesters[0]?.id ??
    "";
  const initialPeriod = defaultPeriodForSemester(
    semesters.find((item) => item.id === initialSemesterIdValue),
    initialRecord,
  );
  const [startsOn, setStartsOn] = useState(initialPeriod.startsOn);
  const [endsOn, setEndsOn] = useState(initialPeriod.endsOn);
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
  const historical = !!semester && !semester.isActive && !linkedAssignment;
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
    skip: !semesterId || historical || Boolean(linkedAssignment),
    fetchPolicy: "network-only",
  });
  const tariffs = useQuery(TARIFFS, {
    variables: { semesterId },
    skip: !semesterId,
    fetchPolicy: "network-only",
  });
  const availableTariffs = (tariffs.data?.assistantshipTariffs ?? []).filter(
    (tariff) => !application || tariff.basis !== "LEGACY_MONTHLY_WEEKLY_HOUR",
  );
  const matchedTariff = availableTariffs.find((tariff) => tariff.id === tariffId);
  const selectedTariff =
    initialRecord?.tariffId === tariffId && initialRecord.tariffRateClp !== null
      ? {
          basis: initialRecord.tariffBasis,
          monthlyRateClp: initialRecord.tariffRateClp,
          referenceMonthlyHours: initialRecord.tariffReferenceMonthlyHours,
        }
      : matchedTariff
        ? {
            basis: matchedTariff.basis,
            monthlyRateClp: matchedTariff.monthlyRateClp,
            referenceMonthlyHours: matchedTariff.referenceMonthlyHours,
          }
        : undefined;
  const selectedTariffBasis = selectedTariff?.basis;
  const previewSchedules = schedules.flatMap((schedule) => {
    const block = effectiveBlocks.find((item) => item.code === schedule.block);
    if (!block) return [];
    return [
      {
        weekday: Number(schedule.weekday),
        startsAtMinute: block.startsAtMinute,
        endsAtMinute: block.endsAtMinute,
      },
    ];
  });
  const manualHours = selectedTariffBasis === "LEGACY_MONTHLY_WEEKLY_HOUR";
  const weeklyMinutes = previewSchedules.reduce(
    (total, block) => total + (block.endsAtMinute - block.startsAtMinute),
    0,
  );
  const effectiveWeeklyHours = manualHours
    ? Number(weeklyHours)
    : Number((weeklyMinutes / 60).toFixed(2));
  const [register, { loading: saving }] = useMutation(REGISTER);
  const [update, { loading: updating }] = useMutation(UPDATE);
  const busy = saving || updating;

  useEffect(() => {
    if (!hasEdited) return;
    writeAssistantshipDraft(draftKey, {
      semesterId,
      assignmentId,
      selectedCareerId,
      courseId,
      courseNrc,
      studentSearch: identity.search,
      studentId: student?.id ?? "",
      assistantshipNrc,
      tariffId,
      weeklyHours,
      approvedOn,
      startsOn,
      endsOn,
      approvalConfirmed,
      notifySchedule,
      schedules,
    });
  }, [
    hasEdited,
    draftKey,
    semesterId,
    assignmentId,
    selectedCareerId,
    courseId,
    courseNrc,
    identity.search,
    student?.id,
    assistantshipNrc,
    tariffId,
    weeklyHours,
    approvedOn,
    startsOn,
    endsOn,
    approvalConfirmed,
    notifySchedule,
    schedules,
  ]);

  const restoreDraft = () => {
    if (!savedDraft) return;
    if (!linkedAssignment && savedDraft.semesterId) {
      setSemesterId(savedDraft.semesterId);
      setAssignmentId(savedDraft.assignmentId);
    }
    setSelectedCareerId(savedDraft.selectedCareerId);
    setCourseId(savedDraft.courseId);
    setCourseNrc(savedDraft.courseNrc);
    if (savedDraft.studentSearch || savedDraft.studentId) {
      identity.restore({
        search: savedDraft.studentSearch,
        studentId: savedDraft.studentId,
      });
    }
    setAssistantshipNrc(savedDraft.assistantshipNrc);
    setTariffId(savedDraft.tariffId);
    setWeeklyHours(savedDraft.weeklyHours);
    if (savedDraft.approvedOn) setApprovedOn(savedDraft.approvedOn);
    setStartsOn(savedDraft.startsOn);
    setEndsOn(savedDraft.endsOn);
    setApprovalConfirmed(savedDraft.approvalConfirmed);
    setNotifySchedule(savedDraft.notifySchedule);
    setSchedules(savedDraft.schedules);
    setSavedDraft(null);
    setHasEdited(true);
  };

  const discardDraft = () => {
    clearAssistantshipDraft(draftKey);
    setSavedDraft(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingRef.current || !lookupReady || !selectedTariffBasis) return;
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const input: Registration = {
      ...(application ? { applicationId: application.id } : {}),
      semesterId,
      teachingAssignmentId: linkedAssignment?.id ?? (historical
        ? initialRecord?.semesterId === semesterId &&
          initialRecord.courseId === courseId
          ? (initialRecord.teachingAssignmentId ?? undefined)
          : undefined
        : assignmentId),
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
      weeklyHours: effectiveWeeklyHours,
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
      const notifySchedule =
        !initialRecord && form.get("notifySchedule") === "on";
      const notifyTeacher = !initialRecord && application && form.get("notifyTeacher") === "on";
      const operation = initialRecord
        ? update({ variables: { id: initialRecord.id, input } }).then(() => null)
        : register({ variables: { input: { ...input, ...(notifySchedule && { notifySchedule }), ...(notifyTeacher && { notifyTeacher }) } } })
            .then(({ data }) => data?.registerAssistantship);
      toast.promise(operation, {
        loading: t("form.saving"),
        success: (saved) => {
          if (initialRecord) return t("form.updated");
          const student = notifySchedule
            ? t(saved?.scheduleNotificationSent ? "form.scheduleEmailSent" : "form.scheduleEmailFailed")
            : t("form.success");
          if (!notifyTeacher) return student;
          return student + " " + t(saved?.teacherNotificationSent ? "form.teacherSent" : "form.teacherFailed");
        },
        error: (error: unknown) => t(`errors.${assistantshipErrorKey(error)}`),
      });
      await operation;
      clearAssistantshipDraft(draftKey);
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
      size="2xl"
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
              !selectedTariffBasis ||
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
        onChangeCapture={() => setHasEdited(true)}
        aria-busy={busy}
        inert={busy}
        className={`space-y-6 ${busy ? "opacity-60" : ""}`}
      >
        {savedDraft && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm"
          >
            <p className="text-foreground">{t("form.draftNotice")}</p>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={restoreDraft}>
                {t("form.restoreDraft")}
              </Button>
              <Button variant="tertiary" onClick={discardDraft}>
                {t("form.discardDraft")}
              </Button>
            </div>
          </div>
        )}
        {application && (
          <p className="rounded-xl border border-border bg-muted p-3 text-sm">
            {applicationsText("completionContext", { name: application.name, subject: application.subject })}
          </p>
        )}
        <RegistrationAcademicFields
          semesters={availableSemesters}
          semesterId={semesterId}
          locked={Boolean(linkedAssignment)}
          onSemesterChange={(value) => {
            setSemesterId(value);
            setAssignmentId("");
            setCourseId("");
            setTariffId("");
            const nextPeriod = defaultPeriodForSemester(
              semesters.find((item) => item.id === value),
              initialRecord,
            );
            setStartsOn(nextPeriod.startsOn);
            setEndsOn(nextPeriod.endsOn);
          }}
          selection={historical ? {
            historical: true,
            careerId,
            careers,
            courses: courses.data?.assistantshipCareerCourses ?? [],
            courseId,
            nrc: courseNrc,
            onNrcChange: setCourseNrc,
            onCareerChange: (value) => {
              setSelectedCareerId(value);
              setCourseId("");
            },
            onCourseChange: setCourseId,
          } : {
            historical: false,
            assignments: linkedAssignment
              ? [{ ...linkedAssignment, courseCode: null }]
              : (assignments.data?.assistantshipAssignments ?? []),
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
                  value={assistantshipNrc}
                  onChange={(event) => setAssistantshipNrc(event.target.value)}
                  required
                  maxLength={50}
                />
              )}
            </FormField>
          </div>
        </fieldset>

        <ScheduleFields
          value={schedules}
          onChange={(next) => {
            setHasEdited(true);
            setSchedules(next);
          }}
          blocks={effectiveBlocks}
        />

        <AssistantshipPeriodFields
          semester={semester}
          approvedOn={approvedOn}
          startsOn={startsOn}
          endsOn={endsOn}
          onApprovedOnChange={setApprovedOn}
          onStartsOnChange={setStartsOn}
          onEndsOnChange={setEndsOn}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="register-tariff"
            label={t("form.tariff")}
            description={
              selectedTariffBasis
                ? tariffLabels.calculation(selectedTariffBasis)
                : t("form.tariffBasis")
            }
          >
            {(field) => tariffs.loading ? (
              <SkeletonStatus label={t("loading")}>
                <Skeleton className="h-11 w-full rounded-lg" />
              </SkeletonStatus>
            ) : (
              <Select
                {...field}
                value={tariffId}
                required
                disabled={!availableTariffs.length}
                onChange={(event) => setTariffId(event.target.value)}
              >
                <option value="">{t("form.selectTariff")}</option>
                {availableTariffs.map((tariff) => {
                  const snapshot =
                    initialRecord?.tariffId === tariff.id &&
                    initialRecord.tariffRateClp !== null
                      ? initialRecord
                      : undefined;
                  return (
                    <option key={tariff.id} value={tariff.id}>
                      {t("tariffs.namedPrice", {
                        name: tariff.name,
                        price: tariffLabels.price(
                          snapshot?.tariffRateClp ?? tariff.monthlyRateClp,
                          snapshot?.tariffBasis ?? tariff.basis,
                          snapshot
                            ? snapshot.tariffReferenceMonthlyHours
                            : tariff.referenceMonthlyHours,
                        ),
                      })}
                    </option>
                  );
                })}
              </Select>
            )}
          </FormField>
          {manualHours ? (
            <FormField id="register-hours" label={t("form.hours")}>
              {(field) => (
                <Input
                  {...field}
                  name="weeklyHours"
                  value={weeklyHours}
                  onChange={(event) => setWeeklyHours(event.target.value)}
                  type="number"
                  min="0.01"
                  max="168"
                  step="0.01"
                  required
                />
              )}
            </FormField>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold">{t("form.hours")}</p>
              <output className="block text-sm text-muted-foreground" aria-live="polite">
                {weeklyMinutes > 0
                  ? t("form.calculatedHours", {
                      hours: Math.floor(weeklyMinutes / 60),
                      minutes: weeklyMinutes % 60,
                    })
                  : t("form.hoursPending")}
              </output>
            </div>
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
          {!tariffs.loading && !tariffs.error && !availableTariffs.length && (
            <p role="status" className="rounded-xl bg-muted p-3 text-xs text-muted-foreground sm:col-span-2">
              {t(application ? "form.noScheduledTariffs" : "form.noTariffs")}
            </p>
          )}
          {selectedTariff && (
            <PaymentPreviewCard
              tariff={selectedTariff}
              startsOn={startsOn}
              endsOn={endsOn}
              schedules={previewSchedules}
              weeklyHours={effectiveWeeklyHours}
            />
          )}
        </div>

        <div className="space-y-3">
          <fieldset className="rounded-xl border border-border bg-muted/40 px-4 py-3">
            <legend className="px-1 text-sm font-semibold text-foreground">
              {t("form.approvalSection")}
            </legend>
            <label className="flex min-h-11 items-start gap-3 text-sm font-medium leading-relaxed text-foreground">
              <input
                name="approvalConfirmed"
                checked={approvalConfirmed}
                onChange={(event) => setApprovalConfirmed(event.target.checked)}
                type="checkbox"
                required
                className="mt-1 size-4 shrink-0 accent-primary"
              />
              {t("form.confirmApproval")}
            </label>
          </fieldset>
          {!initialRecord && (
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm">
              <input
                type="checkbox"
                name="notifySchedule"
                checked={notifySchedule}
                onChange={(event) => setNotifySchedule(event.target.checked)}
                className="size-4 shrink-0 accent-primary"
              />
              {t("form.notifySchedule")}
            </label>
          )}
          {!initialRecord && application && linkedAssignment && (
            <label className="flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm">
              <input type="checkbox" name="notifyTeacher" className="size-4 shrink-0 accent-primary" />
              {t("form.notifyTeacher", { teacher: linkedAssignment.teacherName })}
            </label>
          )}
        </div>
      </form>
    </FormModal>
  );
}
