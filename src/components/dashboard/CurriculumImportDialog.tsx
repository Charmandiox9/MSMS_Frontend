"use client";

import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import FormModal from "@/components/ui/FormModal";
import FileDropzone from "@/components/ui/FileDropzone";
import { apiFetch } from "@/lib/api";
import { CurriculumImportPreview, CurriculumImportStatus } from "./CurriculumImportFeedback";
import type { Career } from "@/types/careers";
import { parseCurriculumCsv, type ImportedCurriculumCourse } from "./curriculum-csv";
import { useAcademicImportJob, type AcademicImportJob } from "./use-academic-import-job";

export default function CurriculumImportDialog({
  career,
  onClose,
  onSaved,
}: {
  career: Career;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("CareersPage");
  const [cohortYear, setCohortYear] = useState(
    String(new Date().getFullYear()),
  );
  const [courses, setCourses] = useState<ImportedCurriculumCourse[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [job, setJob] = useState<AcademicImportJob<{
    careerId: string;
    cohortYear: number;
    imported: number;
  }> | null>(null);

  useAcademicImportJob(
    job?.id ?? null,
    setJob,
    (result) => {
      toast.success(
        t("imported", { count: result.imported, year: result.cohortYear }),
      );
      onSaved();
    },
    (cause) => {
      setSaving(false);
      toast.error(cause || t("errors.import"));
    },
  );

  const readFile = async (file: File | undefined) => {
    setFileName(file?.name ?? "");
    setCourses([]);
    setError(null);
    if (!file) return;
    if (!file.name.toLocaleLowerCase().endsWith(".csv")) {
      setError(t("csvOnly"));
      return;
    }
    try {
      const parsed = parseCurriculumCsv(await file.text());
      if (parsed.length === 0) throw new Error(t("importEmptyFile"));
      setCourses(parsed);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t("errors.import"));
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || courses.length === 0) return;
    setSaving(true);
    setError(null);
    setJob(null);
    let queued = false;
    const operation = apiFetch<
      Pick<AcademicImportJob<unknown>, "id" | "status">
    >(`/academic/imports/careers/${career.id}/curricula/commit`, {
      method: "POST",
      body: JSON.stringify({ cohortYear: Number(cohortYear), courses }),
    });
    toast.promise(operation, {
      loading: t("queueSubmitting"),
      success: t("queued"),
      error: (cause: unknown) =>
        cause instanceof Error ? cause.message : t("errors.import"),
    });
    try {
      setJob(await operation);
      queued = true;
    } catch {
      // El toast ya comunica el error al enviar el trabajo.
    } finally {
      if (!queued) setSaving(false);
    }
  };

  return (
    <FormModal
      isOpen
      title={t("importTitle", { name: career.name })}
      description={t("importDescription")}
      size="2xl"
      closeLabel={t("close")}
      onClose={() => {
        if (!saving) onClose();
      }}
      showCloseButton={!saving}
      closeOnEscape={!saving}
      closeOnBackdropClick={!saving}
      footer={
        <>
          <Button
            data-modal-dismiss
            disabled={saving}
            onClick={onClose}
            variant="tertiary"
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form="curriculum-import"
            disabled={saving || courses.length === 0}
            loading={saving}
          >
            {t(
              saving
                ? job?.status === "PROCESSING"
                  ? "processing"
                  : job?.status === "QUEUED"
                    ? "queued"
                    : "importing"
                : "import",
            )}
          </Button>
        </>
      }
    >
      <form
        id="curriculum-import"
        onSubmit={(event) => void submit(event)}
        aria-busy={saving}
        className="space-y-5"
      >
        <label className="block text-sm font-semibold">
          {t("cohortYear")}
          <Input
            required
            type="number"
            min={1900}
            max={2200}
            value={cohortYear}
            onChange={(event) => setCohortYear(event.target.value)}
            className="mt-1"
          />
        </label>
        <FileDropzone onFileDrop={(file) => void readFile(file)}>
          <label className="block text-sm font-semibold">
            {t("csvFile")}
            <Input
              required
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => void readFile(event.target.files?.[0])}
              className="mt-1 file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-bold"
            />
          </label>
        </FileDropzone>
        <p className="text-sm text-muted-foreground">
          {t("csvAcceptedFormat")}
        </p>
        <CurriculumImportPreview fileName={fileName} courses={courses} />
        <CurriculumImportStatus status={job?.status} />
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </form>
    </FormModal>
  );
}
