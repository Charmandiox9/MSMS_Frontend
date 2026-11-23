"use client";

import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";
import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import FormModal from "@/components/ui/FormModal";
import FormField from "@/components/ui/FormField";
import { apiFetch } from "@/lib/api";
import { curriculumCohortYears, type Career, type CourseOption } from "@/types/careers";
import { parseCurriculumCsv, type ImportedCurriculumCourse } from "./curriculum-csv";
import { useAcademicImportJob, type AcademicImportJob } from "./use-academic-import-job";
import DepartmentField from "./DepartmentField";
import CareerCurriculumFields from "./CareerCurriculumFields";
import type { SelectedCourse } from "./CurriculumCourseList";
import { NEW_COURSE_OPTION, type CurriculumSource, type EditorMode } from "./career-editor-types";

export type { EditorMode } from "./career-editor-types";

export default function CareerEditor({
  mode,
  career,
  version,
  courseOptions,
  onClose,
  onSaved,
}: {
  mode: EditorMode;
  career: Career | null;
  version: Career["curriculumVersions"][number] | null;
  courseOptions: CourseOption[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("CareersPage");
  const id = useId();
  const [code, setCode] = useState(career?.code ?? "");
  const [name, setName] = useState(career?.name ?? "");
  const initialDepartmentId = career?.department?.id ?? "";
  const [departmentId, setDepartmentId] = useState(initialDepartmentId);
  const [cohortYear, setCohortYear] = useState(
    String(version?.cohortYear ?? new Date().getFullYear()),
  );
  const cohortAlreadyRegistered = mode === "version" && Boolean(career?.curriculumVersions.some(
    (plan) => curriculumCohortYears(plan).includes(Number(cohortYear)),
  ));
  const [courseId, setCourseId] = useState("");
  const [courseName, setCourseName] = useState("");
  const [termNumber, setTermNumber] = useState("1");
  const selectedTerm = Number(termNumber);
  const canAddCourse =
    Boolean(courseId) &&
    Number.isInteger(selectedTerm) &&
    selectedTerm >= 1 &&
    selectedTerm <= 20 &&
    (courseId !== NEW_COURSE_OPTION || Boolean(courseName.trim()));
  const [courses, setCourses] = useState<SelectedCourse[]>(
    () =>
      version?.courses.map(({ courseId, termNumber }) => ({
        courseId,
        termNumber,
      })) ?? [],
  );
  const [curriculumSource, setCurriculumSource] = useState<CurriculumSource>(
    "manual",
  );
  const [existingVersionId, setExistingVersionId] = useState("");
  const existingVersion = career?.curriculumVersions.find(({ id }) => id === existingVersionId);
  const [csvCourses, setCsvCourses] = useState<ImportedCurriculumCourse[]>([]);
  const [csvFileName, setCsvFileName] = useState("");
  const [job, setJob] = useState<AcademicImportJob<{
    careerId: string;
    careerName: string;
    cohortYear: number;
    imported: number;
  }> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasCurriculum =
    curriculumSource === "existing"
      ? Boolean(existingVersion)
      : curriculumSource === "csv"
        ? csvCourses.length > 0
        : courses.length > 0 && !courseName.trim();
  const canSave = !saving && !cohortAlreadyRegistered && (mode === "edit" || hasCurriculum);

  useAcademicImportJob(
    job?.id ?? null,
    setJob,
    (result) => {
      toast.success(
        t("createdCsv", {
          name: result.careerName,
          year: result.cohortYear,
          count: result.imported,
        }),
      );
      onSaved();
    },
    (cause) => {
      setSaving(false);
      toast.error(cause || t("errors.import"));
    },
  );

  const readCsv = async (file: File | undefined) => {
    setCsvFileName(file?.name ?? "");
    setCsvCourses([]);
    setError(null);
    if (!file) return;
    if (!file.name.toLocaleLowerCase().endsWith(".csv")) {
      setError(t("csvOnly"));
      return;
    }
    try {
      const parsed = parseCurriculumCsv(await file.text());
      if (parsed.length === 0) throw new Error(t("importEmptyFile"));
      setCsvCourses(parsed);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t("errors.import"));
    }
  };

  const addCourse = () => {
    if (!canAddCourse) return;
    const selection = courseId === NEW_COURSE_OPTION
      ? { courseName: courseName.trim(), termNumber: selectedTerm }
      : { courseId, termNumber: selectedTerm };
    setCourses((current) => [...current, selection]);
    setCourseId("");
    setCourseName("");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    setJob(null);
    const catalogCourses = courses.filter((course) => "courseId" in course);
    const newCourses = courses.filter((course) => "courseName" in course);
    const manualCourses = {
      ...(catalogCourses.length ? { courses: catalogCourses } : {}),
      ...(newCourses.length ? { newCourses } : {}),
    };
    const body =
      mode === "edit"
        ? {
            code: code.trim() || null,
            name: name.trim(),
            ...(departmentId === initialDepartmentId ? {} : { departmentId: departmentId || null }),
          }
        : mode === "version-edit"
          ? manualCourses
          : {
              cohortYear: Number(cohortYear),
              ...(curriculumSource === "existing" ? { existingVersionId } : manualCourses),
            };
    const url =
      mode === "create"
        ? "/academic/careers"
        : mode === "edit"
          ? `/academic/careers/${career!.id}`
          : mode === "version-edit"
            ? `/academic/careers/${career!.id}/curricula/${version!.id}`
            : `/academic/careers/${career!.id}/curricula`;
    if (mode === "create" && curriculumSource === "csv") {
      let queued = false;
      const operation = apiFetch<
        Pick<AcademicImportJob<unknown>, "id" | "status">
      >("/academic/imports/careers/commit", {
        method: "POST",
        body: JSON.stringify({
          ...(code.trim() ? { code: code.trim() } : {}),
          name: name.trim(),
          departmentId: departmentId || null,
          cohortYear: Number(cohortYear),
          courses: csvCourses,
        }),
      });
      toast.promise(operation, {
        loading: t("queueSubmitting"),
        success: t("queued"),
        error: (cause: unknown) =>
          cause instanceof Error ? cause.message : t("errors.import"),
      });
      try {
        const queuedJob = await operation;
        setJob(queuedJob);
        queued = true;
      } catch {
        // El toast ya comunica el error al enviar el trabajo.
      } finally {
        if (!queued) setSaving(false);
      }
      return;
    }

    const operation = apiFetch(url, {
      method: mode === "edit" || mode === "version-edit" ? "PATCH" : "POST",
      body: JSON.stringify(
        mode === "create"
          ? { ...body, code: code.trim() || null, name: name.trim(), departmentId: departmentId || null }
          : body,
      ),
    });
    toast.promise(operation, {
      loading: t("saving"),
      success: t(
        mode === "version"
          ? curriculumSource === "existing" ? "cohortLinked" : "versionCreated"
          : mode === "version-edit"
            ? "versionUpdated"
            : mode === "edit"
              ? "updated"
              : "created",
      ),
      error: (cause: unknown) =>
        cause instanceof Error ? cause.message : t("errors.save"),
    });
    try {
      await operation;
      onSaved();
    } catch {
      // El toast ya comunica el error de guardado.
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === "create"
      ? t("createTitle")
      : mode === "edit"
        ? t("editTitle")
        : mode === "version-edit"
          ? t("editVersionTitle", { year: version?.cohortYear ?? "" })
          : t("versionTitle", { name: career?.name ?? "" });

  return (
    <FormModal
      isOpen
      title={title}
      description={t("formDescription")}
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
            form="career-editor"
            disabled={!canSave}
            loading={saving}
          >
            {t(
              saving
                ? job?.status === "PROCESSING"
                  ? "processing"
                  : job?.status === "QUEUED"
                    ? "queued"
                    : "saving"
                : "save",
            )}
          </Button>
        </>
      }
    >
      <form
        id="career-editor"
        onSubmit={(event) => void submit(event)}
        aria-busy={saving}
        className="space-y-5"
      >
        {(mode === "create" || mode === "edit") && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id={`${id}-code`} label={t("code")} optionalLabel={t("optional")}>
              {(attributes) => (
                <Input
                  {...attributes}
                  maxLength={30}
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                />
              )}
            </FormField>
            <FormField id={`${id}-name`} label={t("name")}>
              {(attributes) => (
                <Input
                  {...attributes}
                  required
                  maxLength={160}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </FormField>
          </div>
        )}
        {(mode === "create" || mode === "edit") && (
          <DepartmentField value={departmentId} onChange={setDepartmentId} disabled={saving} />
        )}
        <CareerCurriculumFields
          mode={mode}
          career={career}
          courseOptions={courseOptions}
          cohortYear={cohortYear}
          setCohortYear={setCohortYear}
          cohortAlreadyRegistered={cohortAlreadyRegistered}
          source={curriculumSource}
          setSource={setCurriculumSource}
          existingVersionId={existingVersionId}
          setExistingVersionId={setExistingVersionId}
          existingVersion={existingVersion}
          csvFileName={csvFileName}
          csvCourses={csvCourses}
          onReadCsv={readCsv}
          onClearError={() => setError(null)}
          courseId={courseId}
          setCourseId={setCourseId}
          courseName={courseName}
          setCourseName={setCourseName}
          termNumber={termNumber}
          setTermNumber={setTermNumber}
          canAddCourse={canAddCourse}
          onAddCourse={addCourse}
          courses={courses}
          onRemoveCourse={(index) =>
            setCourses((current) => current.filter((_, itemIndex) => itemIndex !== index))
          }
          importStatus={job?.status}
        />        {error && (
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
