"use client";

import { useId, useState, type FormEvent } from "react";
import { useQuery } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import { apiFetch } from "@/lib/api";
import { applicationEndpoint, type ApplicationDetail } from "../applications";
import { ASSIGNMENTS, type SemesterOption } from "../graphql";

export default function AssistantshipApplicationAssignment({
  application,
  semesters,
  disabled,
  onSaved,
  onBusy,
}: {
  application: ApplicationDetail;
  semesters: readonly SemesterOption[];
  disabled: boolean;
  onSaved: (application: ApplicationDetail) => void;
  onBusy: (busy: boolean) => void;
}) {
  const t = useTranslations("AssistantshipApplications");
  const id = useId();
  const [editing, setEditing] = useState(!application.assignment);
  const [semesterId, setSemesterId] = useState(
    application.semesterId ?? semesters.find(({ isActive }) => isActive)?.id ?? "",
  );
  const [assignmentId, setAssignmentId] = useState(application.teachingAssignmentId ?? "");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const assignments = useQuery(ASSIGNMENTS, {
    variables: { semesterId },
    skip: !editing || !semesterId,
    fetchPolicy: "network-only",
  });
  const options = assignments.data?.assistantshipAssignments ?? [];
  const canEdit = application.status === "PENDING" ||
    (application.status === "APPROVED" && !application.assistantshipId && !application.assignment);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || disabled || !options.some(({ id }) => id === assignmentId)) return;
    setSaving(true);
    setFailed(false);
    onBusy(true);
    try {
      const updated = await apiFetch<ApplicationDetail>(
        `${applicationEndpoint}/${application.id}/assignment`,
        { method: "PATCH", body: JSON.stringify({ teachingAssignmentId: assignmentId }) },
      );
      setEditing(false);
      onSaved(updated);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
      onBusy(false);
    }
  }

  if (!canEdit && !application.assignment) return null;
  const label = (assignment: NonNullable<ApplicationDetail["assignment"]>) =>
    t("assignment.option", {
      course: assignment.courseName,
      nrc: assignment.nrc,
      teacher: assignment.teacherName,
    });

  return (
    <section className="space-y-3 rounded-xl border border-border p-4" aria-labelledby={id}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 id={id} className="font-semibold">{t("assignment.title")}</h4>
          {application.assignment && (
            <p className="mt-1 wrap-anywhere text-sm text-muted-foreground">
              {label(application.assignment)}
            </p>
          )}
        </div>
        {canEdit && !editing && (
          <Button variant="secondary" disabled={disabled} onClick={() => setEditing(true)}>
            {t("assignment.change")}
          </Button>
        )}
      </div>
      {canEdit && editing && (
        <form method="post" onSubmit={(event) => void save(event)} className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("assignment.description")}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField id={`${id}-semester`} label={t("assignment.semester")}>
              {(field) => (
                <Select
                  {...field}
                  value={semesterId}
                  disabled={disabled || saving}
                  onChange={(event) => {
                    setSemesterId(event.target.value);
                    setAssignmentId("");
                  }}
                >
                  <option value="">{t("assignment.chooseSemester")}</option>
                  {semesters.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </Select>
              )}
            </FormField>
            {assignments.loading && (
              <SkeletonStatus label={t("loading")}>
                <Skeleton className="h-5 w-24" />
                <Skeleton className="mt-2 h-11 w-full" />
              </SkeletonStatus>
            )}
            {!assignments.loading && (
              <FormField id={`${id}-assignment`} label={t("assignment.course")}>
                {(field) => (
                  <Select
                    {...field}
                    value={assignmentId}
                    disabled={disabled || saving || !options.length}
                    onChange={(event) => setAssignmentId(event.target.value)}
                  >
                    <option value="">{t("assignment.chooseCourse")}</option>
                    {options.map((option) => (
                      <option key={option.id} value={option.id}>
                        {label({ ...option, semesterId })}
                      </option>
                    ))}
                  </Select>
                )}
              </FormField>
            )}
          </div>
          {assignments.error && (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-danger">
              {t("assignment.loadError")}
              <Button variant="secondary" onClick={() => void assignments.refetch().catch(() => undefined)}>
                {t("retry")}
              </Button>
            </div>
          )}
          {!assignments.loading && !assignments.error && semesterId && !options.length && (
            <p role="status" className="text-sm text-muted-foreground">{t("assignment.empty")}</p>
          )}
          {failed && <p role="alert" className="text-sm text-danger">{t("assignment.saveError")}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            {application.assignment && (
              <Button variant="tertiary" disabled={disabled || saving} onClick={() => {
                setEditing(false);
                setSemesterId(application.semesterId ?? "");
                setAssignmentId(application.teachingAssignmentId ?? "");
                setFailed(false);
              }}>
                {t("assignment.cancel")}
              </Button>
            )}
            <Button variant="secondary" type="submit" loading={saving} disabled={disabled || !assignmentId || assignments.loading || Boolean(assignments.error)}>
              {t("assignment.save")}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
