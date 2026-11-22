"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import FormModal from "@/components/ui/FormModal";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import { DELETE_TARIFF, SAVE_TARIFF, TARIFFS } from "../graphql";
import type { AssistantshipTariffOption } from "../schema-types";

export default function AssistantshipTariffsDialog({
  semesterId,
  semesterName,
  onClose,
}: {
  semesterId: string;
  semesterName: string;
  onClose: () => void;
}) {
  const t = useTranslations("AssistantshipsPage.tariffs");
  const modalText = useTranslations("Modal");
  const format = useFormatter();
  const locale = useLocale();
  const [name, setName] = useState("");
  const [monthlyRateClp, setMonthlyRateClp] = useState("");
  const [rateInvalid, setRateInvalid] = useState(false);
  const rateInput = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<AssistantshipTariffOption | null>(null);
  const [formRevision, setFormRevision] = useState(0);
  const { data, loading, error, refetch } = useQuery(TARIFFS, {
    variables: { semesterId },
    fetchPolicy: "network-only",
  });
  const [saveTariff, { loading: saving }] = useMutation(SAVE_TARIFF);
  const [deleteTariff, { loading: deleting }] = useMutation(DELETE_TARIFF);
  const busy = saving || deleting;
  const displayRate = (value: number) =>
    new Intl.NumberFormat(locale === "es" ? "es-CL" : "en-US", {
      maximumFractionDigits: 0,
    }).format(value);
  const parseRate = (value: string) => Number(value.replace(/\D/g, "") || 0);
  const isValidRate = (value: number) => value >= 1 && value <= 1_000_000_000;

  const reset = () => {
    setEditingId(null);
    setName("");
    setMonthlyRateClp("");
    setRateInvalid(false);
  };

  const resetFormModal = () => setFormRevision((revision) => revision + 1);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const parsedRate = parseRate(monthlyRateClp);
    if (!isValidRate(parsedRate)) {
      setRateInvalid(true);
      rateInput.current?.focus();
      return;
    }

    const operation = saveTariff({
      variables: {
        input: {
          ...(editingId ? { id: editingId } : {}),
          semesterId,
          name: name.trim(),
          monthlyRateClp: parsedRate,
        },
      },
    });
    try {
      await toast.promise(operation, {
        loading: t("saving"),
        success: t(editingId ? "updated" : "created"),
        error: t("saveError"),
      });
      await refetch();
      reset();
      resetFormModal();
    } catch {
      // The toast communicates the mutation error and keeps the form open.
    }
  };

  const remove = async (tariff: AssistantshipTariffOption) => {
    const operation = deleteTariff({ variables: { id: tariff.id } });
    try {
      await toast.promise(operation, {
        loading: t("deleting"),
        success: t("deleted"),
        error: t("deleteError"),
      });
      await refetch();
      setPendingDelete(null);
      if (editingId === tariff.id) {
        reset();
        resetFormModal();
      }
    } catch {
      // Assigned rates are protected by the backend and cannot be deleted.
    }
  };

  return (
    <FormModal
      key={formRevision}
      isOpen
      onClose={() => {
        if (!busy) onClose();
      }}
      closeOnEscape={!busy}
      closeOnBackdropClick={!busy}
      showCloseButton={!busy}
      size="2xl"
      title={t("title")}
      description={t("description", { semester: semesterName })}
      closeLabel={modalText("close")}
      footer={
        <Button
          variant="secondary"
          disabled={busy}
          data-modal-dismiss
          onClick={onClose}
        >
          {t("close")}
        </Button>
      }
    >
      <div className="space-y-5">
        <form
          onSubmit={(event) => void submit(event)}
          aria-busy={saving}
          className="grid gap-4 rounded-2xl border border-border bg-muted/20 p-4 sm:grid-cols-2"
        >
          <FormField id="assistantship-tariff-name" label={t("name")}>
            {(field) => (
              <Input
                {...field}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                disabled={busy}
                required
              />
            )}
          </FormField>
          <FormField
            id="assistantship-tariff-rate"
            label={t("monthlyRate")}
            description={t("basis")}
            error={rateInvalid ? t("rateRequired") : undefined}
          >
            {(field) => (
              <Input
                {...field}
                ref={rateInput}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={monthlyRateClp ? displayRate(parseRate(monthlyRateClp)) : ""}
                onChange={(event) => {
                  setMonthlyRateClp(event.target.value.replace(/\D/g, ""));
                  setRateInvalid(false);
                }}
                onBlur={() => {
                  if (monthlyRateClp) setRateInvalid(!isValidRate(parseRate(monthlyRateClp)));
                }}
                disabled={busy}
                required
              />
            )}
          </FormField>
          <p className="text-sm text-muted-foreground sm:col-span-2">
            {t("snapshotNote")}
          </p>
          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
            {editingId && (
              <Button
                variant="tertiary"
                disabled={busy}
                onClick={() => {
                  reset();
                  resetFormModal();
                }}
              >
                {t("cancelEdit")}
              </Button>
            )}
            <Button type="submit" loading={saving} disabled={deleting || loading}>
              {!saving && (editingId ? <Pencil aria-hidden="true" /> : <Plus aria-hidden="true" />)}
              {t(saving ? "saving" : editingId ? "update" : "add")}
            </Button>
          </div>
        </form>

        {loading ? (
          <SkeletonStatus label={t("loading")}>
            <div className="space-y-2" aria-hidden="true">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          </SkeletonStatus>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 text-sm text-danger"
          >
            {t("loadError")}
            <Button
              variant="secondary"
              onClick={() => void refetch().catch(() => undefined)}
            >
              {t("retry")}
            </Button>
          </div>
        ) : null}
        {!loading && !error && !data?.assistantshipTariffs.length ? (
          <p
            role="status"
            className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground"
          >
            {t("empty")}
          </p>
        ) : null}
        <ul className="space-y-2">
          {data?.assistantshipTariffs.map((tariff) => (
            <li
              key={tariff.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="wrap-anywhere font-semibold text-foreground">
                  {tariff.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {format.number(tariff.monthlyRateClp, {
                    style: "currency",
                    currency: "CLP",
                    maximumFractionDigits: 0,
                  })}{" "}
                  {t("perWeeklyHourMonth")}
                </p>
              </div>
              {pendingDelete?.id === tariff.id ? (
                <div
                  role="group"
                  aria-label={t("deletePromptLabel", { name: tariff.name })}
                  className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto"
                >
                  <p
                    role="alert"
                    className="w-full text-sm text-muted-foreground sm:text-right"
                  >
                    {t("deletePrompt", { name: tariff.name })}
                  </p>
                  <Button
                    variant="secondary"
                    disabled={busy}
                    onClick={() => setPendingDelete(null)}
                  >
                    {t("cancelDelete")}
                  </Button>
                  <Button
                    variant="danger"
                    loading={deleting}
                    disabled={saving}
                    onClick={() => void remove(tariff)}
                  >
                    {!deleting && <Trash2 aria-hidden="true" />}
                    {t(deleting ? "deleting" : "confirmDelete")}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2 sm:shrink-0">
                  <Button
                    variant="secondary"
                    disabled={busy || pendingDelete !== null}
                    data-modal-dirty
                    onClick={() => {
                      setEditingId(tariff.id);
                      setName(tariff.name);
                      setMonthlyRateClp(String(tariff.monthlyRateClp));
                      setRateInvalid(false);
                    }}
                  >
                    {t("edit")}
                  </Button>
                  <Button
                    variant="tertiary"
                    size="icon"
                    aria-label={t("deleteNamed", { name: tariff.name })}
                    className="text-danger"
                    disabled={busy || pendingDelete !== null}
                    onClick={() => setPendingDelete(tariff)}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </FormModal>
  );
}
