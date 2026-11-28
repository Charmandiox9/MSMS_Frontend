"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import { apiFetch } from "@/lib/api";
import { applicationEndpoint, type AssistantshipLoadPreview } from "../applications";

export default function AssistantshipLoadReview({
  semesterId,
  studentId,
  onBusy,
}: {
  semesterId: string;
  studentId: string;
  onBusy: (busy: boolean) => void;
}) {
  const t = useTranslations("AssistantshipApplications.load");
  const format = useFormatter();
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const inProgress = useRef(false);
  const [result, setResult] = useState<AssistantshipLoadPreview | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [action, setAction] = useState<"confirm" | "send" | null>(null);
  const [actionFailed, setActionFailed] = useState(false);
  const endpoint = `${applicationEndpoint}/loads/${semesterId}/${studentId}`;

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<AssistantshipLoadPreview>(endpoint, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((value) => {
        if (!controller.signal.aborted) setResult(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult("error");
      });
    return () => controller.abort();
  }, [endpoint, attempt]);
  useEffect(() => heading.current?.focus(), []);

  function reload() {
    setResult(null);
    setAttempt((value) => value + 1);
  }

  const data = result && result !== "error" ? result : null;
  async function submit(next: "confirm" | "send") {
    if (!data || inProgress.current) return;
    inProgress.current = true;
    setAction(next);
    setActionFailed(false);
    onBusy(true);
    try {
      setResult(await apiFetch<AssistantshipLoadPreview>(`${endpoint}/${next}`, {
        method: "POST",
        body: JSON.stringify({ revision: data.revision }),
      }));
      heading.current?.focus();
    } catch {
      setActionFailed(true);
      reload();
    } finally {
      setAction(null);
      inProgress.current = false;
      onBusy(false);
    }
  }

  const canConfirm = data?.state === "READY" || data?.state === "STALE";
  const canSend = data?.state === "CONFIRMED" || data?.state === "FAILED";
  const money = (value: number) => format.number(value, {
    style: "currency", currency: "CLP", maximumFractionDigits: 0,
  });
  const date = (value: string) => format.dateTime(new Date(value), {
    dateStyle: "medium", timeZone: "UTC",
  });

  return (
    <section aria-labelledby={id} aria-busy={action !== null} className="space-y-4 border-t border-border pt-4">
      <div>
        <h4 ref={heading} id={id} tabIndex={-1} className="font-semibold">
          {t("title")}
        </h4>
        <p className="mt-1 text-sm text-muted-foreground">
          {data ? t("semester", { semester: data.semesterName }) : t("description")}
        </p>
      </div>
      {result === null && (
        <SkeletonStatus label={t("loading")}>
          <div className="space-y-2" aria-hidden="true">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </SkeletonStatus>
      )}
      {result === "error" && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-danger">
          {t("loadError")}
          <Button onClick={reload} variant="secondary">{t("retry")}</Button>
        </div>
      )}
      {actionFailed && <p role="alert" className="text-sm text-danger">{t("actionError")}</p>}
      {data && (
        <>
          <p role="status" className="rounded-xl border border-border bg-muted/50 p-3 text-sm">
            {t(`states.${data.state}`, {
              pending: data.pendingCount,
              incomplete: data.incompleteCount,
            })}
            {data.state === "SENT" && data.sentAt &&
              ` ${t("sentOn", { date: format.dateTime(new Date(data.sentAt), {
                dateStyle: "medium", timeStyle: "short", timeZone: "America/Santiago",
              }) })}`}
            {!data.hasRecipient && data.state === "INCOMPLETE" && ` ${t("missingEmail")}`}
          </p>
          {data.state !== "SENT" && data.rows.map((row) => (
            <article key={row.id} className="space-y-2 rounded-xl border border-border p-3 sm:p-4">
              <h5 className="wrap-anywhere font-semibold">{t("course", { course: row.course, nrc: row.nrc })}</h5>
              <p className="text-sm text-muted-foreground">
                {t("period", { start: date(row.startsOn), end: date(row.endsOn) })}
              </p>
              <dl className="divide-y divide-border text-sm">
                {row.months.map((item) => (
                  <div key={item.month} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
                    <dt>
                      {format.dateTime(new Date(`${item.month}-01`), { month: "long", year: "numeric", timeZone: "UTC" })}
                    </dt>
                    <dd className="tabular-nums">
                      {t("monthLine", {
                        hours: format.number(item.scheduledMinutes / 60, { maximumFractionDigits: 2 }),
                        amount: money(item.amountClp),
                      })}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="text-end text-sm font-semibold tabular-nums">{t("courseTotal", { amount: money(row.totalAmountClp) })}</p>
            </article>
          ))}
          {data.state !== "SENT" && data.rows.length > 0 && (
            <p className="text-end font-bold tabular-nums">{t("total", { amount: money(data.totalAmountClp) })}</p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {data.state === "SENDING" && <Button variant="secondary" onClick={reload}>{t("refresh")}</Button>}
            {canConfirm && (
              <Button onClick={() => void submit("confirm")} loading={action === "confirm"}>
                {t("confirm")}
              </Button>
            )}
            {canSend && (
              <Button onClick={() => void submit("send")} loading={action === "send"}>
                {t(data.state === "FAILED" ? "retrySend" : "send")}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
