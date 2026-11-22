"use client";

import { useState } from "react";
import {
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  Hash,
  Loader2,
  Mail,
  User,
  UserRound,
} from "lucide-react";
import { useTranslations } from "next-intl";
import FormModal from "@/components/ui/FormModal";
import JustificationStatusBadge from "./JustificationStatusBadge";
import type {
  Justification,
  JustificationReasonCategory,
  JustificationStatus,
} from "@/types/justifications";

interface JustificationDetailModalProps {
  item: Justification | null;
  isOpen: boolean;
  onClose: () => void;
  onEvidence: (id: string) => Promise<void>;
  mode?: "view" | "decision";
  onDecision?: (
    status: Exclude<JustificationStatus, "PENDING">,
    category: JustificationReasonCategory,
    rejectionReason?: string,
  ) => Promise<void>;
  isProcessing?: boolean;
}

const REASON_CATEGORIES: JustificationReasonCategory[] = [
  "MEDICAL",
  "FAMILY_DEATH",
  "PERSONAL",
  "ACADEMIC",
  "OTHER",
];

const BLOCK_SCHEDULE_TIMES: Record<string, string> = {
  A: "08:10 - 09:40",
  B: "09:55 - 11:25",
  C: "11:40 - 13:10",
  C2: "13:10 - 14:30",
  D: "14:30 - 16:00",
  E: "16:15 - 17:45",
  F: "18:00 - 19:30",
  G: "19:45 - 21:15",
  H: "21:30 - 23:00",
};

function formatDateWithWeekday(value: string): string {
  try {
    const [y, m, d] = value.slice(0, 10).split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const formatted = new Intl.DateTimeFormat("es-CL", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(date);
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  } catch {
    return value;
  }
}

function formatScheduleBlocks(
  blocks: string[] | null | undefined,
  emptyLabel: string,
): string {
  if (!blocks || blocks.length === 0) return emptyLabel;
  return blocks
    .map((b) => {
      const time = BLOCK_SCHEDULE_TIMES[b];
      return time ? `Bloque ${b} (${time})` : `Bloque ${b}`;
    })
    .join(", ");
}

export default function JustificationDetailModal({
  item,
  isOpen,
  onClose,
  onEvidence,
  mode = "view",
  onDecision,
  isProcessing = false,
}: JustificationDetailModalProps) {
  const t = useTranslations("JustificationsPage");
  const [reasonCategory, setReasonCategory] = useState<
    JustificationReasonCategory | ""
  >(item?.reasonCategory ?? "");
  const [rejectionReason, setRejectionReason] = useState(
    item?.rejectionReason ?? "",
  );
  const [confirmingRejection, setConfirmingRejection] = useState(false);
  const [openingEvidence, setOpeningEvidence] = useState(false);
  const [formItem, setFormItem] = useState(item);

  // Al cambiar de justificación, el formulario parte con sus valores guardados.
  if (item !== formItem) {
    setFormItem(item);
    if (item) {
      setReasonCategory(item.reasonCategory ?? "");
      setRejectionReason(item.rejectionReason ?? "");
      setConfirmingRejection(false);
    }
  }

  if (!isOpen || !item) {
    return null;
  }

  const handleOpenEvidence = async () => {
    setOpeningEvidence(true);
    try {
      await onEvidence(item.id);
    } finally {
      setOpeningEvidence(false);
    }
  };

  const handleDecision = async (
    status: Exclude<JustificationStatus, "PENDING">,
  ) => {
    if (!onDecision || !reasonCategory) {
      return;
    }
    await onDecision(
      status,
      reasonCategory,
      rejectionReason.trim() || undefined,
    );
  };

  const isPending = item.status === "PENDING";
  const canDecide = Boolean(reasonCategory) && !isProcessing;

  const modalTitle = (
    <div className="flex flex-wrap items-center gap-3">
      <span>{item.subjectName}</span>
      <JustificationStatusBadge status={item.status} size="sm" />
    </div>
  );

  const headerActions = (
    <button
      type="button"
      onClick={handleOpenEvidence}
      disabled={openingEvidence}
      className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition hover:border-primary/50 hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
      title={t("detail.evidence")}
    >
      {openingEvidence ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <ExternalLink className="h-3.5 w-3.5" />
      )}
      <span>{t("detail.evidence")}</span>
    </button>
  );

  return (
    <FormModal
      key={item.id}
      isOpen={isOpen}
      onClose={() => {
        if (!isProcessing) onClose();
      }}
      closeOnEscape={!isProcessing}
      closeOnBackdropClick={!isProcessing}
      showCloseButton={!isProcessing}
      size="2xl"
      eyebrow={t("detail.eyebrow")}
      title={modalTitle}
      headerActions={headerActions}
      closeLabel={t("detail.close")}
    >
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2">
          {item.student && (
            <DetailItem
              icon={User}
              label={t("detail.registeredStudent")}
              value={item.student.name}
            />
          )}
          <DetailItem
            icon={User}
            label={t("detail.student")}
            value={item.studentEmail}
          />
          <DetailItem
            icon={Calendar}
            label={t("detail.date")}
            value={formatDateWithWeekday(item.absenceDate)}
          />
          <DetailItem
            icon={FileText}
            label={t("detail.course")}
            value={item.subjectName}
          />
          <DetailItem
            icon={Hash}
            label={t("detail.nrc")}
            value={item.nrc ?? t("detail.notAvailable")}
          />
          <DetailItem
            icon={Clock}
            label={t("detail.scheduleBlock")}
            value={formatScheduleBlocks(
              item.blocks,
              t("detail.scheduleBlockEmpty"),
            )}
          />
          <DetailItem
            icon={FileText}
            label={t("detail.evidence")}
            value={
              item.evidenceKey
                ? t("detail.evidenceAttached")
                : t("detail.notAvailable")
            }
          />
        </section>

        {item.teachers && item.teachers.length > 0 && (
          <section className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
              <UserRound className="h-4 w-4" />
              <span>{t("detail.teacher")}</span>
            </div>
            <div className="mt-3 space-y-2">
              {item.teachers.map((teacher) => (
                <div
                  key={teacher.email}
                  className="flex flex-col rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between gap-1"
                >
                  <span className="text-sm font-semibold text-foreground">
                    {teacher.name}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="h-3.5 w-3.5" />
                    {teacher.email}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {!!item.assistants?.length && (
          <section className="rounded-2xl border border-secondary/30 bg-secondary/5 p-4">
            <p className="text-xs font-bold uppercase text-primary">
              {t("detail.assistants")}
            </p>
            <div className="mt-3 space-y-2">
              {item.assistants.map((assistant) => (
                <div key={assistant.email} className="rounded-xl bg-card p-3">
                  <p className="text-sm font-semibold text-foreground">
                    {assistant.name}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {assistant.email}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {item.reason && (
          <section className="rounded-2xl border border-border bg-muted/30 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("detail.reason")}
            </p>
            <p className="mt-2 text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {item.reason}
            </p>
          </section>
        )}

        {item.reasonCategory && (
          <section className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {t("detail.reasonCategory")}
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {t(
                `reasonCategories.${item.reasonCategory}` as Parameters<
                  typeof t
                >[0],
              )}
            </p>
            {item.rejectionReason && (
              <div className="mt-3 border-t border-border pt-3">
                <p className="text-sm font-semibold text-danger">
                  {t("detail.rejectionReason")}
                </p>
                <p className="mt-1 text-sm text-foreground">
                  {item.rejectionReason}
                </p>
              </div>
            )}
          </section>
        )}

        {mode === "decision" && isPending && (
          <section className="rounded-2xl border border-border bg-muted/50 p-5 space-y-4">
            <div>
              <label
                htmlFor="decision-reason-category"
                className="block text-sm font-bold text-foreground"
              >
                {t("detail.reasonCategory")}
              </label>
              <select
                id="decision-reason-category"
                value={reasonCategory}
                onChange={(event) => {
                  setReasonCategory(
                    event.target.value as JustificationReasonCategory | "",
                  );
                  setConfirmingRejection(false);
                }}
                className="mt-2 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <option value="">
                  {t("detail.reasonCategoryPlaceholder")}
                </option>
                {REASON_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {t(
                      `reasonCategories.${category}` as Parameters<typeof t>[0],
                    )}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="decision-rejection-reason"
                className="block text-sm font-bold text-foreground"
              >
                {t("detail.rejectionReason")}
              </label>
              <textarea
                id="decision-rejection-reason"
                value={rejectionReason}
                placeholder={t("detail.rejectionPlaceholder")}
                rows={3}
                className="mt-2 min-h-28 w-full rounded-xl border border-border bg-card p-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-focus"
                onChange={(event) => {
                  setRejectionReason(event.target.value);
                  setConfirmingRejection(false);
                }}
              />
            </div>

            {confirmingRejection && (
              <div
                role="alert"
                className="space-y-3 rounded-xl border border-danger/30 bg-danger-surface p-4"
              >
                <p className="text-sm text-foreground">
                  {t("detail.confirmRejectDescription")}
                </p>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => setConfirmingRejection(false)}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
                  >
                    {t("detail.continueEditing")}
                  </button>
                  <button
                    type="button"
                    disabled={!canDecide || !rejectionReason.trim()}
                    onClick={() => {
                      setConfirmingRejection(false);
                      void handleDecision("REJECTED");
                    }}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-danger px-4 py-2 text-sm font-bold text-destructive-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{t("detail.confirmReject")}</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={!canDecide || !rejectionReason.trim()}
                onClick={() => setConfirmingRejection(true)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-4 py-2.5 text-sm font-bold text-destructive-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t("detail.reject")}</span>
              </button>
              <button
                type="button"
                disabled={!canDecide}
                onClick={() => handleDecision("ACCEPTED")}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-secondary px-4 py-2.5 text-sm font-bold text-secondary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t("detail.accept")}</span>
              </button>
            </div>
          </section>
        )}
      </div>
    </FormModal>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof User;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        <span>{label}</span>
      </div>
      <p className="mt-1.5 text-sm font-semibold text-foreground break-words">
        {value}
      </p>
    </div>
  );
}
