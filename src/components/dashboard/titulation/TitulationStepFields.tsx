"use client";

import type { RefObject } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import FormField from "@/components/ui/FormField";
import { Select } from "@/components/ui/FormControls";
import type { CareerOption } from "@/types/careers";
import type {
  TitulationDocumentStatus,
  TitulationFormValues,
  TitulationOutcome,
  TitulationStage,
} from "./titulation-types";
import { SelectField, TextAreaField, TextField } from "./TitulationFormFields";

const STAGES: readonly TitulationStage[] = [
  "UNCLASSIFIED",
  "INTAKE",
  "REVIEW",
  "DEFENSE",
  "CLOSED",
];
const DOCUMENT_STATUSES: readonly TitulationDocumentStatus[] = [
  "UNVERIFIED",
  "PENDING",
  "RECEIVED",
  "PREPARED",
];

type FieldUpdater = <Key extends keyof TitulationFormValues>(
  field: Key,
  value: TitulationFormValues[Key],
) => void;

interface TitulationStepFieldsProps {
  step: number;
  isEditing: boolean;
  values: TitulationFormValues;
  updateField: FieldUpdater;
  updateCareer: (careerId: string) => void;
  availableCareers: CareerOption[];
  careerLoadState: "loading" | "ready" | "error";
  onRetryCareers: () => void;
  configuredDegreeOptions: readonly string[];
  degreeOptions: readonly string[];
  hasUnlistedDegree: boolean;
  degreeHelp: string;
  rutError: string | null;
  phoneError: string | null;
  rutInputRef: RefObject<HTMLInputElement | null>;
  phoneInputRef: RefObject<HTMLInputElement | null>;
  onRutChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  validateRutInput: (input?: HTMLInputElement | null) => boolean;
  validatePhoneInput: (input?: HTMLInputElement | null) => boolean;
  phonePattern: string;
}

export default function TitulationStepFields({
  step,
  isEditing,
  values,
  updateField,
  updateCareer,
  availableCareers,
  careerLoadState,
  onRetryCareers,
  configuredDegreeOptions,
  degreeOptions,
  hasUnlistedDegree,
  degreeHelp,
  rutError,
  phoneError,
  rutInputRef,
  phoneInputRef,
  onRutChange,
  onPhoneChange,
  validateRutInput,
  validatePhoneInput,
  phonePattern,
}: TitulationStepFieldsProps) {
  const t = useTranslations("TitulationPage");

  if (step === 0) {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("form.requirementsHelp")}
        </p>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">{t("wizard.steps.identity")}</legend>
          <TextField
            id="titulation-student-name"
            label={t("form.studentName")}
            value={values.studentName}
            onChange={(value) => updateField("studentName", value)}
            required
            optionalLabel={t("form.optional")}
            autoComplete="name"
            maxLength={180}
            help={t("form.studentNameHelp")}
          />
          <TextField
            id="titulation-student-rut"
            label={t("form.studentRut")}
            value={values.studentRut}
            onChange={onRutChange}
            optionalLabel={t("form.optional")}
            maxLength={12}
            help={t("form.rutHelp")}
            error={rutError}
            inputRef={rutInputRef}
            onBlur={validateRutInput}
          />
          <TextField
            id="titulation-student-email"
            label={t("form.studentEmail")}
            value={values.studentEmail}
            onChange={(value) => updateField("studentEmail", value)}
            type="email"
            autoComplete="email"
            maxLength={254}
            optionalLabel={t("form.optional")}
            help={t("form.emailHelp")}
          />
          <TextField
            id="titulation-student-phone"
            label={t("form.studentPhone")}
            value={values.studentPhone}
            onChange={onPhoneChange}
            type="tel"
            autoComplete="tel"
            maxLength={24}
            pattern={phonePattern}
            inputMode="tel"
            optionalLabel={t("form.optional")}
            help={t("form.phoneHelp")}
            error={phoneError}
            inputRef={phoneInputRef}
            onBlur={validatePhoneInput}
          />
          <div className="min-w-0">
            <FormField
              id="titulation-career"
              label={<>{t("form.career")} <span aria-hidden="true" className="text-danger">*</span></>}
              description={t("form.careerHelp")}
            >
              {(attributes) => (
                <Select
                  {...attributes}
                  required
                  value={values.careerId}
                  disabled={careerLoadState !== "ready" || availableCareers.length === 0}
                  onChange={(event) => updateCareer(event.target.value)}
                >
                  <option value="">{t("form.careerPlaceholder")}</option>
                  {availableCareers.map((career) => (
                    <option key={career.id} value={career.id}>{career.name}</option>
                  ))}
                </Select>
              )}
            </FormField>
            {careerLoadState === "loading" && (
              <p id="titulation-career-status" role="status" className="mt-1.5 text-sm text-muted-foreground">
                {t("form.careersLoading")}
              </p>
            )}
            {careerLoadState === "error" && (
              <div id="titulation-career-status" role="alert" className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-danger">
                <span>{t("form.careersError")}</span>
                <button
                  type="button"
                  onClick={onRetryCareers}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("retry")}
                </button>
              </div>
            )}
            {careerLoadState === "ready" && availableCareers.length === 0 && (
              <p id="titulation-career-status" role="status" className="mt-1.5 text-sm text-muted-foreground">
                {t("form.careersEmpty")}
              </p>
            )}
          </div>
          <div className="min-w-0">
            <FormField id="titulation-degree" label={t("form.degree")} description={degreeHelp} optionalLabel={t("form.optional")}>
              {(attributes) => (
                <Select
                  {...attributes}
                  value={values.degree}
                  disabled={degreeOptions.length === 0}
                  onChange={(event) => updateField("degree", event.target.value)}
                >
                  <option value="">{t("form.degreePlaceholder")}</option>
                  {configuredDegreeOptions.map((degree) => (
                    <option key={degree} value={degree}>{degree}</option>
                  ))}
                  {hasUnlistedDegree && <option value={values.degree}>{t("form.degreeLegacyOption", { degree: values.degree })}</option>}
                </Select>
              )}
            </FormField>
          </div>
        </fieldset>
      </div>
    );
  }

  if (step === 1) {
    return (
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">{t("wizard.steps.committee")}</legend>
        <div className="sm:col-span-2">
          <TextAreaField
            id="titulation-thesis-topic"
            label={t("form.thesisTopic")}
            value={values.thesisTopic}
            onChange={(value) => updateField("thesisTopic", value)}
            maxLength={2000}
            optionalLabel={t("form.optional")}
            help={t("form.thesisTopicHelp")}
          />
        </div>
        <TextField
          id="titulation-guide"
          label={t("form.guide")}
          value={values.guideName}
          onChange={(value) => updateField("guideName", value)}
          maxLength={180}
          optionalLabel={t("form.optional")}
          help={t("form.academicMemberHelp")}
        />
        <TextField
          id="titulation-co-guide"
          label={t("form.coGuide")}
          value={values.coGuideName}
          onChange={(value) => updateField("coGuideName", value)}
          maxLength={180}
          optionalLabel={t("form.optional")}
          help={t("form.academicMemberHelp")}
        />
        <TextField
          id="titulation-reviewer-one"
          label={t("form.reviewerOne")}
          value={values.reviewerOneName}
          onChange={(value) => updateField("reviewerOneName", value)}
          maxLength={180}
          optionalLabel={t("form.optional")}
          help={t("form.academicMemberHelp")}
        />
        <TextField
          id="titulation-reviewer-two"
          label={t("form.reviewerTwo")}
          value={values.reviewerTwoName}
          onChange={(value) => updateField("reviewerTwoName", value)}
          maxLength={180}
          optionalLabel={t("form.optional")}
          help={t("form.academicMemberHelp")}
        />
        <TextField
          id="titulation-defense-date"
          label={t("form.defenseDate")}
          value={values.defenseDate}
          onChange={(value) => updateField("defenseDate", value)}
          type="date"
          optionalLabel={t("form.optional")}
          help={t("form.defenseDateHelp")}
        />
      </fieldset>
    );
  }

  if (!isEditing) {
    return (
      <section className="space-y-4" aria-labelledby="titulation-pending-documents">
        <div>
          <h3 id="titulation-pending-documents" className="text-base font-semibold text-foreground">
            {t("wizard.documentsTitle")}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t("wizard.documentsHelp")}</p>
        </div>
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {(["defenseAnnexes", "thesisSummary", "libraryForm"] as const).map((document) => (
            <li key={document} className="flex min-h-12 items-center justify-between gap-3 px-4 py-3">
              <span className="text-sm text-foreground">{t(`documents.${document}`)}</span>
              <span className="shrink-0 text-sm text-muted-foreground">{t("documentStatus.PENDING")}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <fieldset className="space-y-4">
      <legend className="text-base font-semibold text-foreground">{t("wizard.documentsTitle")}</legend>
      <p className="text-sm leading-relaxed text-muted-foreground">{t("wizard.documentsHelp")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="titulation-stage-edit"
          label={t("form.stage")}
          value={values.stage}
          options={STAGES}
          translate={(stage) => t(`statuses.${stage}`)}
          onChange={(value) => updateField("stage", value)}
        />
        <SelectField<TitulationOutcome>
          id="titulation-outcome-edit"
          label={t("workflow.outcome")}
          value={values.outcome}
          options={["UNCONFIRMED", "IN_PROGRESS", "GRADUATED", "NOT_GRADUATED"]}
          translate={(outcome) => t(`outcomes.${outcome}`)}
          onChange={(value) => updateField("outcome", value)}
        />
        {(
          [
            ["defenseAnnexesStatus", "defenseAnnexes"],
            ["thesisSummaryStatus", "thesisSummary"],
            ["libraryFormStatus", "libraryForm"],
            ["actaStatus", "acta"],
            ["evaluationsStatus", "evaluations"],
          ] as const
        ).map(([field, document]) => (
          <SelectField
            key={field}
            id={`titulation-${field}`}
            label={t(`documents.${document}`)}
            value={values[field]}
            options={DOCUMENT_STATUSES}
            translate={(status) => t(`documentStatus.${status}`)}
            onChange={(value) => updateField(field, value)}
          />
        ))}
      </div>
    </fieldset>
  );
}
