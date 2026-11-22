"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import FormModal from "@/components/ui/FormModal";
import TitulationStudentPicker from "./TitulationStudentPicker";
import TitulationStepFields from "./TitulationStepFields";
import {
  academicPrimaryActionClass,
  academicSecondaryActionClass,
} from "@/components/dashboard/academic/academicActionStyles";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { isValidChileanRut } from "@/lib/chilean-rut";
import type { CareerOption } from "@/types/careers";
import { getCareerDegreeOptions } from "./career-degree-options";
import type {
  TitulationFormValues,
  TitulationProcess,
} from "./titulation-types";

interface TitulationProcessFormProps {
  process?: TitulationProcess | null;
  onClose: () => void;
  onSaved: (process: TitulationProcess) => void;
}

const STEPS = ["identity", "committee", "documents"] as const;
const PHONE_PATTERN = /^\+?[0-9().\s-]{8,24}$/;

const EMPTY_VALUES: TitulationFormValues = {
  studentId: null,
  studentName: "",
  studentRut: "",
  studentEmail: "",
  studentPhone: "",
  thesisTopic: "",
  degree: "",
  careerId: "",
  guideName: "",
  coGuideName: "",
  reviewerOneName: "",
  reviewerTwoName: "",
  defenseDate: "",
  stage: "INTAKE",
  outcome: "IN_PROGRESS",
  defenseAnnexesStatus: "PENDING",
  thesisSummaryStatus: "PENDING",
  libraryFormStatus: "PENDING",
  actaStatus: "PENDING",
  evaluationsStatus: "PENDING",
};

function initialValues(
  process?: TitulationProcess | null,
): TitulationFormValues {
  if (!process) return EMPTY_VALUES;
  return {
    studentId: process.studentId,
    studentName: process.studentName,
    studentRut: process.studentRut ?? "",
    studentEmail: process.studentEmail ?? "",
    studentPhone: process.studentPhone ?? "",
    thesisTopic: process.thesisTopic ?? "",
    degree: process.degree ?? "",
    careerId: process.careerId ?? "",
    guideName: process.guideName ?? "",
    coGuideName: process.coGuideName ?? "",
    reviewerOneName: process.reviewerOneName ?? "",
    reviewerTwoName: process.reviewerTwoName ?? "",
    defenseDate: process.defenseDate?.slice(0, 10) ?? "",
    stage: process.stage,
    outcome: process.outcome,
    defenseAnnexesStatus: process.defenseAnnexesStatus,
    thesisSummaryStatus: process.thesisSummaryStatus,
    libraryFormStatus: process.libraryFormStatus,
    actaStatus: process.actaStatus,
    evaluationsStatus: process.evaluationsStatus,
  };
}

export default function TitulationProcessForm({
  process,
  onClose,
  onSaved,
}: TitulationProcessFormProps) {
  const t = useTranslations("TitulationPage");
  const formRef = useRef<HTMLFormElement>(null);
  const rutInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const stepCountRef = useRef<HTMLParagraphElement>(null);
  const saveIntentRef = useRef(false);
  const [step, setStep] = useState(0);
  const previousStepRef = useRef(step);
  const [values, setValues] = useState(() => initialValues(process));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<"save" | "identityConflict" | null>(null);
  const [rutError, setRutError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [careerOptions, setCareerOptions] = useState<CareerOption[]>([]);
  const [careerLoadState, setCareerLoadState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [careerRetryKey, setCareerRetryKey] = useState(0);
  const isEditing = Boolean(process);

  useEffect(() => {
    if (previousStepRef.current !== step) stepCountRef.current?.focus();
    previousStepRef.current = step;
  }, [step]);

  useEffect(() => {
    let isCurrent = true;

    void apiFetch<CareerOption[]>("/academic/careers/options")
      .then((options) => {
        if (!isCurrent) return;
        setCareerOptions(options);
        setCareerLoadState("ready");
      })
      .catch(() => {
        if (isCurrent) setCareerLoadState("error");
      });

    return () => {
      isCurrent = false;
    };
  }, [careerRetryKey]);

  const currentCareer =
    process?.careerId &&
    !careerOptions.some(
      (career) => career.id === process.careerId && career.isActive,
    )
      ? {
          id: process.careerId,
          code: null,
          name: process.careerName,
          isActive: false,
          curriculumVersions: [],
        }
      : null;
  const availableCareers = [
    ...careerOptions.filter((career) => career.isActive),
    ...(currentCareer ? [currentCareer] : []),
  ].sort((left, right) => left.name.localeCompare(right.name));
  const selectedCareer = availableCareers.find(
    (career) => career.id === values.careerId,
  );
  const configuredDegreeOptions = getCareerDegreeOptions(selectedCareer?.code);
  const hasUnlistedDegree =
    Boolean(values.degree) && !configuredDegreeOptions.includes(values.degree);
  const degreeOptions = hasUnlistedDegree
    ? [...configuredDegreeOptions, values.degree]
    : configuredDegreeOptions;
  const degreeHelp = hasUnlistedDegree
    ? t("form.degreeLegacyHelp")
    : !values.careerId
      ? t("form.degreeCareerRequired")
      : configuredDegreeOptions.length === 0
        ? t("form.degreeUnavailable")
        : t("form.degreeHelp");

  const updateField = <Key extends keyof TitulationFormValues>(
    field: Key,
    value: TitulationFormValues[Key],
  ) => setValues((current) => ({ ...current, [field]: value }));

  const updateCareer = (careerId: string) => {
    const career = availableCareers.find((option) => option.id === careerId);
    const nextDegreeOptions = getCareerDegreeOptions(career?.code);

    setValues((current) => {
      if (current.careerId === careerId) return current;
      return {
        ...current,
        careerId,
        degree: nextDegreeOptions.includes(current.degree) ? current.degree : "",
      };
    });
  };

  const validateRutInput = (input = rutInputRef.current) => {
    if (!input) return true;
    const valid = !input.value.trim() || isValidChileanRut(input.value);
    const message = valid ? "" : t("form.rutInvalid");
    input.setCustomValidity(message);
    setRutError(valid ? null : message);
    return valid;
  };

  const validatePhoneInput = (input = phoneInputRef.current) => {
    if (!input) return true;
    const value = input.value.trim();
    const valid = !value || PHONE_PATTERN.test(value);
    const message = valid ? "" : t("form.phoneInvalid");
    input.setCustomValidity(message);
    setPhoneError(valid ? null : message);
    return valid;
  };

  const continueStep = () => {
    if (step === 0) {
      const rutIsValid = validateRutInput();
      const phoneIsValid = validatePhoneInput();
      if (!rutIsValid || !phoneIsValid) {
        formRef.current?.reportValidity();
        return;
      }
    }
    if (!formRef.current?.reportValidity()) return;
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const handleBack = () => {
    if (step === 0) {
      onClose();
      return;
    }
    setStep((current) => current - 1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!saveIntentRef.current) return;
    saveIntentRef.current = false;
    if (saving) return;

    const rutIsValid = validateRutInput();
    const phoneIsValid = validatePhoneInput();
    if (!rutIsValid || !phoneIsValid) {
      formRef.current?.reportValidity();
      return;
    }
    if (!formRef.current?.reportValidity()) return;
    setSaving(true);
    setSaveError(null);

    const payload = {
      ...(!process && values.studentId ? { studentId: values.studentId } : {}),
      studentName: values.studentName,
      studentRut: values.studentRut.trim() || null,
      studentEmail: values.studentEmail.trim() || null,
      studentPhone: values.studentPhone.trim() || null,
      thesisTopic: values.thesisTopic.trim() || null,
      degree: values.degree.trim() || null,
      careerId: values.careerId,
      guideName: values.guideName.trim() || null,
      coGuideName: values.coGuideName.trim() || null,
      reviewerOneName: values.reviewerOneName.trim() || null,
      reviewerTwoName: values.reviewerTwoName.trim() || null,
      defenseDate: values.defenseDate || null,
      ...(process
        ? {
            stage: values.stage,
            outcome: values.outcome,
            defenseAnnexesStatus: values.defenseAnnexesStatus,
            thesisSummaryStatus: values.thesisSummaryStatus,
            libraryFormStatus: values.libraryFormStatus,
            actaStatus: values.actaStatus,
            evaluationsStatus: values.evaluationsStatus,
          }
        : {}),
    };

    try {
      const saved = await apiFetch<TitulationProcess>(
        process
          ? `/academic/titulations/${encodeURIComponent(process.id)}`
          : "/academic/titulations",
        {
          method: process ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      onSaved(saved);
    } catch (cause: unknown) {
      setSaveError(cause instanceof ApiError && cause.status === 409 ? "identityConflict" : "save");
    } finally {
      setSaving(false);
    }
  };

  const handleExplicitSave = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail > 1 || saving) return;

    const rutIsValid = validateRutInput();
    const phoneIsValid = validatePhoneInput();
    if (!rutIsValid || !phoneIsValid || !formRef.current?.reportValidity())
      return;

    saveIntentRef.current = true;
    formRef.current.requestSubmit();
  };

  const footer = (
    <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row">
      <button
        type="button"
        onClick={handleBack}
        className={academicSecondaryActionClass}
        disabled={saving}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        {step === 0 ? t("wizard.cancel") : t("wizard.back")}
      </button>
      {step < STEPS.length - 1 ? (
        <button
          type="button"
          onClick={continueStep}
          className={academicPrimaryActionClass}
          disabled={
            step === 0 &&
            (!values.careerId ||
              (careerLoadState !== "ready" && !process?.careerId))
          }
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          {t("wizard.continue")}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleExplicitSave}
          className={academicPrimaryActionClass}
          disabled={
            saving ||
            !values.careerId ||
            (careerLoadState !== "ready" && !process?.careerId)
          }
        >
          {saving ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4" aria-hidden="true" />
          )}
          {saving
            ? t("wizard.saving")
            : isEditing
              ? t("wizard.saveChanges")
              : t("wizard.create")}
        </button>
      )}
    </div>
  );

  return (
    <FormModal
      isOpen
      onClose={onClose}
      title={isEditing ? t("wizard.editTitle") : t("wizard.title")}
      eyebrow={t("wizard.eyebrow")}
      description={t("wizard.description")}
      closeLabel={t("close")}
      size="2xl"
      footer={footer}
    >
      <form
        id="titulation-process-form"
        ref={formRef}
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        <nav aria-label={t("wizard.progressLabel")}>
          <ol className="grid grid-cols-3 gap-2">
            {STEPS.map((stepKey, index) => {
              const isCurrent = index === step;
              const isComplete = index < step;

              return (
                <li
                  key={stepKey}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-xl px-2 py-2 text-sm ${
                    isCurrent
                      ? "bg-primary/10 font-semibold text-primary"
                      : isComplete
                        ? "bg-muted/60 text-foreground"
                        : "bg-muted/30 text-muted-foreground"
                  }`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card text-xs font-semibold ring-1 ring-border">
                    {index + 1}
                  </span>
                  <span className="min-w-0 truncate">
                    {t(`wizard.steps.${stepKey}`)}
                  </span>
                </li>
              );
            })}
          </ol>
        </nav>

        <p
          ref={stepCountRef}
          tabIndex={-1}
          aria-live="polite"
          className="text-sm font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {t("wizard.stepCount", { current: step + 1, total: STEPS.length })}
        </p>

        {saveError && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            {t(`errors.${saveError}`)}
          </p>
        )}

        {step === 0 && !process && (
          <TitulationStudentPicker
            selectedName={values.studentId ? values.studentName : null}
            onSelect={(student) => {
              setValues((current) => ({
                ...current,
                studentId: student?.id ?? null,
                studentName: student?.name ?? "",
                studentRut: student?.rut ?? "",
                studentEmail: student?.email ?? "",
                careerId:
                  student?.careerId &&
                  availableCareers.some(
                    (career) => career.id === student.careerId,
                  )
                    ? student.careerId
                    : current.careerId,
              }));
            }}
          />
        )}
        <TitulationStepFields
          step={step}
          isEditing={isEditing}
          values={values}
          updateField={updateField}
          updateCareer={updateCareer}
          availableCareers={availableCareers}
          careerLoadState={careerLoadState}
          onRetryCareers={() => {
            setCareerLoadState("loading");
            setCareerRetryKey((current) => current + 1);
          }}
          configuredDegreeOptions={configuredDegreeOptions}
          degreeOptions={degreeOptions}
          hasUnlistedDegree={hasUnlistedDegree}
          degreeHelp={degreeHelp}
          rutError={rutError}
          phoneError={phoneError}
          rutInputRef={rutInputRef}
          phoneInputRef={phoneInputRef}
          onRutChange={(value) => {
            rutInputRef.current?.setCustomValidity("");
            setRutError(null);
            updateField("studentRut", value);
          }}
          onPhoneChange={(value) => {
            phoneInputRef.current?.setCustomValidity("");
            setPhoneError(null);
            updateField("studentPhone", value);
          }}
          validateRutInput={validateRutInput}
          validatePhoneInput={validatePhoneInput}
          phonePattern={PHONE_PATTERN.source}
        />
      </form>
    </FormModal>
  );
}
