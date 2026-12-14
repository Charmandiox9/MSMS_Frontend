"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { Link } from "@/i18n/routing";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import { applicationEndpoint, type ApplicationDetail } from "../applications";
import Button from "@/components/ui/Button";
import { Select, Textarea } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import type { SemesterOption } from "../graphql";
import AssistantshipApplicationAssignment from "./AssistantshipApplicationAssignment";
import AssistantshipLoadReview from "./AssistantshipLoadReview";

export default function AssistantshipApplicationReview({
  id,
  savedApplication,
  onBack,
  onBusy,
  onSaved,
  onComplete,
  canComplete,
  semesters,
}: {
  id: string;
  savedApplication: ApplicationDetail | null;
  onBack: () => void;
  onBusy: (busy: boolean) => void;
  onSaved: (application: ApplicationDetail) => void;
  onComplete: (application: ApplicationDetail) => void;
  canComplete: boolean;
  semesters: readonly SemesterOption[];
}) {
  const t = useTranslations("AssistantshipApplications");
  const format = useFormatter();
  const formId = useId();
  const backButton = useRef<HTMLButtonElement>(null);
  const [application, setApplication] = useState<
    ApplicationDetail | "error" | null
  >(savedApplication?.id === id ? savedApplication : null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [confirmingBack, setConfirmingBack] = useState(false);
  const [decision, setDecision] = useState<"" | "APPROVED" | "REJECTED">("");
  const [reviewNote, setReviewNote] = useState("");
  const [confirmingRejection, setConfirmingRejection] = useState(false);
  const [auxiliaryBusy, setAuxiliaryBusy] = useState(false);
  const [showLoad, setShowLoad] = useState(false);

  useEffect(() => {
    backButton.current?.focus();
  }, []);

  useEffect(() => {
    if (savedApplication?.id === id) return;
    let current = true;
    apiFetch<ApplicationDetail>(`${applicationEndpoint}/${id}`)
      .then((data) => {
        if (current) setApplication(data);
      })
      .catch(() => {
        if (current) setApplication("error");
      });
    return () => {
      current = false;
    };
  }, [id, attempt, savedApplication]);

  function retry() {
    setApplication(null);
    setAttempt((value) => value + 1);
  }

  async function saveDecision(status: "APPROVED" | "REJECTED") {
    if (saving || auxiliaryBusy || (status === "APPROVED" && !(application && application !== "error" && application.teachingAssignmentId))) return;
    setSaving(true);
    onBusy(true);
    const operation = apiFetch<ApplicationDetail>(
      `${applicationEndpoint}/${id}/decision`,
      {
        method: "PATCH",
        body: JSON.stringify({
          status,
          reviewNote,
        }),
      },
    );
    toast.promise(operation, {
      loading: t("saving"),
      success: t(status === "APPROVED" ? "approved" : "rejected"),
      error: (error: unknown) =>
        t(
          error instanceof ApiError && error.status === 409
            ? "alreadyReviewed"
            : "saveError",
        ),
    });
    try {
      const updatedApplication = await operation;
      setApplication(updatedApplication);
      onSaved(updatedApplication);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) retry();
    } finally {
      setSaving(false);
      onBusy(false);
    }
  }

  function decide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !decision) return;
    if (decision === "REJECTED") {
      setConfirmingRejection(true);
      return;
    }
    void saveDecision(decision);
  }

  const date = (value: string) =>
    format.dateTime(new Date(value), {
      dateStyle: "medium",
      timeZone: "America/Santiago",
    });
  const detail = application === "error" ? null : application;
  const setChildBusy = (busy: boolean) => {
    setAuxiliaryBusy(busy);
    onBusy(busy);
  };

  const [certificateBusy, setCertificateBusy] = useState(false);

  const openStoredCertificate = async (mode: "PREVIEW" | "DOWNLOAD") => {
    if (!detail || certificateBusy) return;
    setCertificateBusy(true);
    try {
      const { downloadUrl } = await apiFetch<{ downloadUrl: string }>(
        `${applicationEndpoint}/${detail.id}/certificate-url?mode=${mode}`,
      );
      if (mode === "PREVIEW") {
        window.open(downloadUrl, "_blank", "noopener,noreferrer");
      } else {
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.rel = "noopener noreferrer";
        link.click();
      }
    } catch {
      toast.error(t("certificateError"));
    } finally {
      setCertificateBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Button
        ref={backButton}
        variant="secondary"
        disabled={saving || auxiliaryBusy}
        onClick={() => {
          if (hasChanges) setConfirmingBack(true);
          else onBack();
        }}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("back")}
      </Button>
      {confirmingBack && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-warning/30 bg-warning-surface p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-foreground">
            {t("unsavedReviewDescription")}
          </p>
          <div className="flex flex-wrap gap-2 sm:shrink-0">
            <Button
              variant="secondary"
              onClick={() => setConfirmingBack(false)}
            >
              {t("continueReview")}
            </Button>
            <Button
              variant="danger"
              onClick={onBack}
            >
              {t("discardAndBack")}
            </Button>
          </div>
        </div>
      )}
      {application === null && (
        <SkeletonStatus label={t("loading")}>
          <div className="space-y-4" aria-hidden="true">
            <Skeleton className="h-16 w-full rounded-xl" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          </div>
        </SkeletonStatus>
      )}
      {application === "error" && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 text-sm text-destructive"
        >
          {t("loadError")}
          <Button variant="secondary" onClick={retry}>
            {t("retry")}
          </Button>
        </div>
      )}
      {detail && (
        <>
          <header className="border-b border-border pb-3">
            <h3 className="wrap-anywhere text-xl font-bold">{detail.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(`statuses.${detail.status}`)} · {date(detail.submittedAt)}
            </p>
          </header>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {(
              [
                ["email", detail.studentEmail],
                ["rut", detail.rut],
                ["phone", detail.phone],
                ["career", detail.submittedCareer],
                ["address", detail.address],
                ["subject", detail.subject],
                ["ppa", detail.ppa],
                ["motivation", detail.motivation],
              ] as const
            ).map(([label, value]) => (
              <div
                key={label}
                className={label === "motivation" ? "sm:col-span-2" : ""}
              >
                <dt className="text-xs font-semibold text-muted-foreground">
                  {t(`fields.${label}`)}
                </dt>
                <dd className="mt-1 whitespace-pre-wrap wrap-anywhere text-sm">
                  {value}
                </dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-muted-foreground">
                {t("inductionCertificate")}
              </dt>
              <dd className="mt-1 text-sm">
                {detail.inductionCertificateStored ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {["application/pdf", "image/jpeg", "image/png"].includes(
                      detail.inductionCertificateContentType ?? "",
                    ) && (
                      <Button
                        variant="secondary"
                        disabled={certificateBusy}
                        onClick={() => void openStoredCertificate("PREVIEW")}
                      >
                        {t("viewStoredCertificate")}
                        <ExternalLink aria-hidden="true" className="size-4" />
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      disabled={certificateBusy}
                      onClick={() => void openStoredCertificate("DOWNLOAD")}
                    >
                      {t("downloadStoredCertificate")}
                    </Button>
                  </div>
                ) : detail.inductionCertificateUrl ? (
                  <a
                    href={detail.inductionCertificateUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline"
                  >
                    {t("openInductionCertificate")}
                    <ExternalLink aria-hidden="true" className="size-4" />
                  </a>
                ) : (
                  t("noInductionCertificate")
                )}
              </dd>
            </div>
          </dl>
          <div className="space-y-1 rounded-xl border border-border bg-muted/50 p-3 text-sm">
            <p className="font-semibold">{t("studentRecord")}</p>
            {detail.student ? (
              <>
                <p className="wrap-anywhere text-muted-foreground">
                  {detail.student.name}
                  {detail.student.career
                    ? ` · ${detail.student.career.name}`
                    : ""}
                </p>
                <Link
                  href={`/dashboard/students/${detail.student.id}/progress`}
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline"
                >
                  {t("openStudent")}{" "}
                  <ExternalLink aria-hidden="true" className="size-4" />
                </Link>
              </>
            ) : (
              <p className="text-muted-foreground">{t("noStudent")}</p>
            )}
          </div>
          <AssistantshipApplicationAssignment
            application={detail}
            semesters={semesters}
            disabled={saving}
            onSaved={(value) => {
              setApplication(value);
              onSaved(value);
            }}
            onBusy={setChildBusy}
          />
          {detail.status === "PENDING" ? (
            <form
              method="post"
              onSubmit={(event) => void decide(event)}
              aria-busy={saving}
              className="space-y-3 rounded-xl border border-border p-4"
            >
              <FormField id={`${formId}-decision`} label={t("decision")}>
                {(field) => (
                  <Select
                    {...field}
                    name="decision"
                    required
                    disabled={saving || auxiliaryBusy}
                    value={decision}
                    onChange={(event) => {
                      setDecision(event.target.value as "" | "APPROVED" | "REJECTED");
                      setHasChanges(true);
                      setConfirmingRejection(false);
                    }}
                  >
                    <option value="" disabled>{t("chooseDecision")}</option>
                    <option value="APPROVED" disabled={!detail.teachingAssignmentId}>{t("approve")}</option>
                    <option value="REJECTED">{t("reject")}</option>
                  </Select>
                )}
              </FormField>
              <FormField id={`${formId}-note`} label={t("reviewNote")}>
                {(field) => (
                  <Textarea
                    {...field}
                    name="reviewNote"
                    rows={3}
                    maxLength={1000}
                    disabled={saving || auxiliaryBusy}
                    value={reviewNote}
                    onChange={(event) => {
                      setReviewNote(event.target.value);
                      setHasChanges(true);
                      setConfirmingRejection(false);
                    }}
                  />
                )}
              </FormField>
              {detail.assignment && (
                <p className="text-sm text-muted-foreground">
                  {t("assignment.teacherDecision", { teacher: detail.assignment.teacherName })}
                </p>
              )}
              {confirmingRejection && (
                <div
                  role="alert"
                  className="space-y-3 rounded-xl border border-danger/30 bg-danger-surface p-4"
                >
                  <p className="text-sm text-foreground">
                    {t("confirmRejectionDescription")}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setConfirmingRejection(false)}
                    >
                      {t("continueReview")}
                    </Button>
                    <Button
                      variant="danger"
                      disabled={saving}
                      onClick={() => void saveDecision("REJECTED")}
                    >
                      {t("confirmReject")}
                    </Button>
                  </div>
                </div>
              )}
              <Button
                type="submit"
                disabled={!decision || auxiliaryBusy || (decision === "APPROVED" && !detail.teachingAssignmentId)}
                loading={saving}
              >
                {t(saving ? "saving" : "saveDecision")}
              </Button>
            </form>
          ) : (
            <div className="space-y-2 rounded-xl border border-border p-4 text-sm">
              {detail.reviewedAt && (
                <p className="text-muted-foreground">
                  {t("reviewedOn", { date: date(detail.reviewedAt) })}
                </p>
              )}
              {detail.reviewNote && (
                <p className="whitespace-pre-wrap wrap-anywhere">
                  {detail.reviewNote}
                </p>
              )}
              {detail.notification !== "NOT_REQUESTED" && (
                <p className="text-muted-foreground">{t(`notification.${detail.notification}`)}</p>
              )}
              {detail.selectionTeacherId && detail.assignment && (
                <p className="text-muted-foreground">{t("assignment.teacherRecorded", { teacher: detail.assignment.teacherName })}</p>
              )}
              {detail.status === "APPROVED" && (
                <>
                  <p className="font-semibold">
                    {t(
                      detail.assistantshipId ? "completed" : "awaitingSchedule",
                    )}
                  </p>
                  {!detail.assistantshipId && (
                    <Button
                      disabled={!canComplete || !detail.teachingAssignmentId || auxiliaryBusy}
                      onClick={() => onComplete(detail)}
                    >
                      {t("complete")}
                    </Button>
                  )}
                  {detail.semesterId && detail.studentId && (
                    showLoad ? (
                      <AssistantshipLoadReview semesterId={detail.semesterId} studentId={detail.studentId} onBusy={setChildBusy} />
                    ) : (
                      <Button variant="secondary" onClick={() => setShowLoad(true)}>
                        {t("load.open")}
                      </Button>
                    )
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
