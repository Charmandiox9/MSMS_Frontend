"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import FormModal from "@/components/ui/FormModal";
import Skeleton from "@/components/ui/Skeleton";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import { formatDecimalInput, parseDecimalInput } from "@/lib/number-input";
import { DELETE_TARIFF, SAVE_TARIFF, TARIFFS } from "../graphql";
import type { AssistantshipTariffBasis, AssistantshipTariffOption } from "../schema-types";
import {
  assistantshipTariffBases,
  useAssistantshipTariffLabels,
} from "./use-assistantship-tariff-labels";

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
  const locale = useLocale();
  const numberLocale = locale === "es" ? "es-CL" : locale;
  const labels = useAssistantshipTariffLabels();
  const [name, setName] = useState("");
  const [monthlyRateClp, setMonthlyRateClp] = useState("");
  const [basis, setBasis] = useState<AssistantshipTariffBasis>("SCHEDULED_MONTHLY_REFERENCE");
  const [referenceMonthlyHours, setReferenceMonthlyHours] = useState("");
  const [referenceHoursInvalid, setReferenceHoursInvalid] = useState(false);
  const [rateInvalid, setRateInvalid] = useState(false);
  const rateInput = useRef<HTMLInputElement>(null);
  const referenceHoursInput = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [basisFilter, setBasisFilter] = useState<"ALL" | AssistantshipTariffBasis>("ALL");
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
  const tariffs = data?.assistantshipTariffs ?? [];
  const filteredTariffs =
    basisFilter === "ALL"
      ? tariffs
      : tariffs.filter((tariff) => tariff.basis === basisFilter);
  const group = new Intl.NumberFormat(numberLocale)
    .formatToParts(10000)
    .find((part) => part.type === "group")?.value;
  const isValidRate = (value: number) => value >= 0.01 && value <= 1_000_000_000;
  const isValidReference = (value: number) => value >= 0.01 && value <= 744;
  const needsReference = basis === "SCHEDULED_MONTHLY_REFERENCE";

  const reset = () => {
    setEditingId(null);
    setName("");
    setMonthlyRateClp("");
    setRateInvalid(false);
    setBasis("SCHEDULED_MONTHLY_REFERENCE");
    setReferenceMonthlyHours("");
    setReferenceHoursInvalid(false);
  };

  const resetFormModal = () => setFormRevision((revision) => revision + 1);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const parsedRate = Number(monthlyRateClp);
    if (!isValidRate(parsedRate)) {
      setRateInvalid(true);
      rateInput.current?.focus();
      return;
    }
    const referenceHours = Number(referenceMonthlyHours);
    if (needsReference && !isValidReference(referenceHours)) {
      setReferenceHoursInvalid(true);
      referenceHoursInput.current?.focus();
      return;
    }

    const operation = saveTariff({
      variables: {
        input: {
          ...(editingId ? { id: editingId } : {}),
          semesterId,
          name: name.trim(),
          monthlyRateClp: parsedRate,
          basis,
          ...(needsReference ? { referenceMonthlyHours: referenceHours } : {}),
        },
      },
    });
    try {
      toast.promise(operation, {
        loading: t("saving"),
        success: t(editingId ? "updated" : "created"),
        error: t("saveError"),
      });
      await operation;
      setBasisFilter(current => current === basis ? current : "ALL");
      reset();
      resetFormModal();
      await refetch();
    } catch {
      // The toast communicates the mutation error and keeps the form open.
    }
  };

  const remove = async (tariff: AssistantshipTariffOption) => {
    const operation = deleteTariff({ variables: { id: tariff.id } });
    try {
      toast.promise(operation, {
        loading: t("deleting"),
        success: t("deleted"),
        error: t("deleteError"),
      });
      await operation;
      setPendingDelete(null);
      if (editingId === tariff.id) {
        reset();
        resetFormModal();
      }
      await refetch();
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
          variant="tertiary"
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
          <FormField id="assistantship-tariff-basis" label={t("basisLabel")}>
            {(field) => (
              <Select
                {...field}
                value={basis}
                onChange={(event) => {
                  const next = assistantshipTariffBases.find(
                    (value) => value === event.target.value,
                  );
                  if (next) {
                    setBasis(next);
                    setReferenceHoursInvalid(false);
                  }
                }}
                disabled={busy}
              >
                {assistantshipTariffBases.map((option) => (
                  <option key={option} value={option}>
                    {t(`basisOptions.${option}`)}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          <FormField
            id="assistantship-tariff-rate"
            label={labels.amountLabel(basis)}
            description={labels.calculation(basis)}
            error={rateInvalid ? t("rateRequired") : undefined}
          >
            {(field) => (
              <Input
                {...field}
                ref={rateInput}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={formatDecimalInput(monthlyRateClp, numberLocale)}
                onChange={(event) => {
                  const input = event.target.value;
                  const parsed = parseDecimalInput(group ? input.replaceAll(group, "") : input);
                  if (parsed !== null) {
                    setMonthlyRateClp(parsed);
                    setRateInvalid(false);
                  }
                }}
                onBlur={() => {
                  if (monthlyRateClp) setRateInvalid(!isValidRate(Number(monthlyRateClp)));
                }}
                disabled={busy}
                required
              />
            )}
          </FormField>
          {needsReference && (
            <FormField
              id="assistantship-tariff-reference-hours"
              label={t("referenceMonthlyHours")}
              error={referenceHoursInvalid ? t("invalidReferenceMonthlyHours") : undefined}
            >
              {(field) => (
                <Input
                  {...field}
                  ref={referenceHoursInput}
                  type="text"
                  inputMode="decimal"
                  value={formatDecimalInput(referenceMonthlyHours, numberLocale)}
                  onChange={(event) => {
                    const parsed = parseDecimalInput(event.target.value);
                    if (parsed !== null) {
                      setReferenceMonthlyHours(parsed);
                      setReferenceHoursInvalid(false);
                    }
                  }}
                  onBlur={() => {
                    if (referenceMonthlyHours)
                      setReferenceHoursInvalid(!isValidReference(Number(referenceMonthlyHours)));
                  }}
                  disabled={busy}
                  required
                />
              )}
            </FormField>
          )}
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
        {!loading && !error && !tariffs.length ? (
          <p
            role="status"
            className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground"
          >
            {t("empty")}
          </p>
        ) : null}
        {!loading && !error && tariffs.length > 0 ? (
          <div className="space-y-3">
            <FormField id="assistantship-tariff-filter" label={t("filterBasisLabel")}>
              {(field) => (
                <Select
                  {...field}
                  value={basisFilter}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "ALL") {
                      setBasisFilter("ALL");
                      return;
                    }
                    const next = assistantshipTariffBases.find((option) => option === value);
                    if (next) setBasisFilter(next);
                  }}
                >
                  <option value="ALL">{t("filterAll")}</option>
                  {assistantshipTariffBases.map((option) => (
                    <option key={option} value={option}>
                      {t(`basisOptions.${option}`)}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            {!filteredTariffs.length ? (
              <p
                role="status"
                className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground"
              >
                {t("emptyFiltered")}
              </p>
            ) : null}
          </div>
        ) : null}
        <ul className="space-y-2">
          {filteredTariffs.map((tariff) => (
            <li
              key={tariff.id}
              className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="wrap-anywhere font-semibold text-foreground">
                  {tariff.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {labels.price(tariff.monthlyRateClp, tariff.basis, tariff.referenceMonthlyHours)}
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
                      setBasis(tariff.basis);
                      setReferenceMonthlyHours(String(tariff.referenceMonthlyHours ?? ""));
                      setRateInvalid(false);
                      setReferenceHoursInvalid(false);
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
