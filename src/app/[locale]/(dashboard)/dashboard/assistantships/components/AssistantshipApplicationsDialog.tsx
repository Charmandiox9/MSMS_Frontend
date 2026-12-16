"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import FormModal from "@/components/ui/FormModal";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import { apiFetch } from "@/lib/api";
import {
  applicationEndpoint,
  applicationStatuses,
  type ApplicationDetail,
  type ApplicationPage,
  type ApplicationStatus,
} from "../applications";
import ApplicationExports from "./ApplicationExports";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import AssistantshipApplicationReview from "./AssistantshipApplicationReview";
import AssistantshipApplicantReport from "./AssistantshipApplicantReport";
import type { SemesterOption } from "../graphql";

export default function AssistantshipApplicationsDialog({
  onClose,
  onComplete,
  canComplete,
  semesters,
  initialApplicationId,
}: {
  onClose: () => void;
  onComplete: (application: ApplicationDetail) => void;
  canComplete: boolean;
  semesters: readonly SemesterOption[];
  initialApplicationId?: string | null;
}) {
  const t = useTranslations("AssistantshipApplications");
  const format = useFormatter();
  const [status, setStatus] = useState<ApplicationStatus>(initialApplicationId ? "APPROVED" : "PENDING");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(initialApplicationId ?? null);
  const [showReport, setShowReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formRevision, setFormRevision] = useState(0);
  const [loadKey, setLoadKey] = useState(0);
  const [savedApplication, setSavedApplication] =
    useState<ApplicationDetail | null>(null);
  const [result, setResult] = useState<ApplicationPage | "error" | null>(null);

  useEffect(() => {
    if (selectedId || showReport) return;
    let current = true;
    apiFetch<ApplicationPage>(
      `${applicationEndpoint}?status=${status}&page=${page}`,
    )
      .then((data) => {
        if (current) setResult(data);
      })
      .catch(() => {
        if (current) setResult("error");
      });
    return () => {
      current = false;
    };
  }, [status, page, selectedId, loadKey, showReport]);

  async function getSheet() {
    const rows: string[][] = [];
    for (let index = 1; ; index++) {
      const data = await apiFetch<ApplicationPage>(
        applicationEndpoint + "?status=" + status + "&page=" + index,
        { cache: "no-store" },
      );
      for (const item of data.items) {
        const link = item.assignment;
        rows.push([
          item.name, item.subject, t(`statuses.${item.status}`),
          format.dateTime(new Date(item.submittedAt), { dateStyle: "short", timeZone: "America/Santiago" }),
          semesters.find(s => s.id === item.semesterId)?.name ?? "",
          link?.courseName ?? "", link?.nrc ?? "", link?.teacherName ?? "",
        ]);
      }
      if (!data.hasMore) break;
    }
    return {
      filename: t("listFilename") + "-" + status.toLowerCase(),
      headers: [t("report.applicant"), t("fields.subject"), t("filter"), t("submitted"),
        t("report.semester"), t("report.course"), t("report.nrc"), t("report.teacher")],
      rows,
    };
  }

  function goToPage(next: number) {
    setResult(null);
    setPage(next);
  }

  return (
    <FormModal
      key={`${showReport ? "report" : selectedId ?? "applications"}-${formRevision}`}
      isOpen
      title={t(showReport ? "report.title" : selectedId ? "detailTitle" : "title")}
      size="4xl"
      closeLabel={t("close")}
      closeOnEscape={!busy}
      closeOnBackdropClick={!busy}
      showCloseButton={!busy}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      {showReport ? (
        <AssistantshipApplicantReport semesters={semesters} onBack={() => setShowReport(false)} />
      ) : selectedId ? (
        <AssistantshipApplicationReview
          key={selectedId}
          id={selectedId}
          onBack={() => {
            setSelectedId(null);
            setSavedApplication(null);
            setResult(null);
          }}
          savedApplication={savedApplication}
          onSaved={(application) => {
            setSavedApplication(application);
            setFormRevision((revision) => revision + 1);
          }}
          onBusy={setBusy}
          canComplete={canComplete}
          onComplete={onComplete}
          semesters={semesters}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
          <FormField id="application-status" label={t("filter")} className="max-w-xs">
            {(field) => (
              <Select
                {...field}
                value={status}
                onChange={(event) => {
                  const selection = applicationStatuses.find(
                    (value) => value === event.target.value,
                  );
                  if (!selection) return;
                  setStatus(selection);
                  goToPage(1);
                }}
              >
                {applicationStatuses.map((value) => (
                  <option key={value} value={value}>
                    {t(`filters.${value}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
            <ApplicationExports
              disabled={!result || result === "error" || !result.items.length}
              getSheet={getSheet}
              print={{ title: t("title"), context: t(`filters.${status}`) }}
            />
            <Button variant="secondary" onClick={() => setShowReport(true)}>
              {t("report.title")}
            </Button>
          </div>
          {result === null ? (
            <SkeletonStatus label={t("loading")}>
              <ul className="space-y-2" aria-hidden="true">
                <li><Skeleton className="h-16 w-full rounded-xl" /></li>
                <li><Skeleton className="h-16 w-full rounded-xl" /></li>
                <li><Skeleton className="h-16 w-full rounded-xl" /></li>
              </ul>
            </SkeletonStatus>
          ) : result === "error" ? (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-2 text-sm text-destructive"
            >
              {t("loadError")}
              <Button
                variant="secondary"
                onClick={() => {
                  setResult(null);
                  setLoadKey((key) => key + 1);
                }}
              >
                {t("retry")}
              </Button>
            </div>
          ) : (
            <>
              {result.items.length === 0 ? (
                <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
                  {t("empty")}
                </p>
              ) : (
                <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
                  {result.items.map((item) => (
                    <li key={item.id}>
                      <Button
                        variant="tertiary"
                        onClick={() => {
                          setSavedApplication(null);
                          setSelectedId(item.id);
                        }}
                        className="flex w-full flex-wrap justify-between rounded-none py-3 text-start focus-visible:-outline-offset-2"
                      >
                        <span className="min-w-0">
                          <span className="block wrap-anywhere text-sm font-bold">
                            {item.name}
                          </span>
                          <span className="block wrap-anywhere text-sm text-muted-foreground">
                            {item.subject}
                          </span>
                          <span className="block wrap-anywhere text-xs text-muted-foreground">
                            {item.assignment ? t("assignment.option", {
                              course: item.assignment.courseName,
                              nrc: item.assignment.nrc,
                              teacher: item.assignment.teacherName,
                            }) : t("unlinked")}
                          </span>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {item.status === "APPROVED" && (
                            <span className="block font-semibold text-primary">
                              {t(
                                item.assistantshipId
                                  ? "completed"
                                  : "awaitingSchedule",
                              )}
                            </span>
                          )}
                          {format.dateTime(new Date(item.submittedAt), {
                            dateStyle: "medium",
                            timeZone: "America/Santiago",
                          })}
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {(page > 1 || result.hasMore) && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    disabled={page === 1}
                    onClick={() => goToPage(page - 1)}
                  >
                    {t("previous")}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {t("page", { page })}
                  </span>
                  <Button
                    variant="secondary"
                    disabled={!result.hasMore}
                    onClick={() => goToPage(page + 1)}
                  >
                    {t("next")}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </FormModal>
  );
}
