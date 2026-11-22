"use client";

import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { useId, useState, type FormEvent } from "react";
import { Plus, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import FormModal from "@/components/ui/FormModal";
import FormField from "@/components/ui/FormField";
import FileDropzone from "@/components/ui/FileDropzone";
import { apiFetch } from "@/lib/api";
import { curriculumCohortYears, type Career, type CourseOption } from "@/types/careers";
import { parseCurriculumCsv, type ImportedCurriculumCourse } from "./curriculum-csv";
import { useAcademicImportJob, type AcademicImportJob } from "./use-academic-import-job";
import { CurriculumImportPreview, CurriculumImportStatus } from "./CurriculumImportFeedback";
import CurriculumCourseList, { type SelectedCourse } from "./CurriculumCourseList";
import CurriculumPreview from "./CurriculumPreview";
import DepartmentField from "./DepartmentField";

export type EditorMode = "create" | "edit" | "version" | "version-edit";
const newCourseOption = "new";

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
  const cohortAlreadyRegistered = mode === "version" && career?.curriculumVersions.some(
    (plan) => curriculumCohortYears(plan).includes(Number(cohortYear)),
  );
  const [courseId, setCourseId] = useState("");
  const [courseName, setCourseName] = useState("");
  const [termNumber, setTermNumber] = useState("1");
  const selectedTerm = Number(termNumber);
  const canAddCourse =
    Boolean(courseId) &&
    Number.isInteger(selectedTerm) &&
    selectedTerm >= 1 &&
    selectedTerm <= 20 &&
    (courseId !== newCourseOption || Boolean(courseName.trim()));
  const [courses, setCourses] = useState<SelectedCourse[]>(
    () =>
      version?.courses.map(({ courseId, termNumber }) => ({
        courseId,
        termNumber,
      })) ?? [],
  );
  const [curriculumSource, setCurriculumSource] = useState<"manual" | "csv" | "existing">(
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
    const selection = courseId === newCourseOption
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
            variant="secondary"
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
        {mode !== "edit" && (
          <>
            {mode !== "version-edit" && (
              <FormField
                id={`${id}-cohort`}
                label={t("cohortYear")}
                error={cohortAlreadyRegistered ? t("cohortAlreadyRegistered") : undefined}
              >
                {(attributes) => (
                  <Input
                    {...attributes}
                    required
                    type="number"
                    min={1900}
                    max={2200}
                    value={cohortYear}
                    onChange={(event) => setCohortYear(event.target.value)}
                  />
                )}
              </FormField>
            )}
            <fieldset className="space-y-3 rounded-xl border border-border p-4">
              <legend className="px-1 text-sm font-bold">
                {t("curriculumCourses")}
              </legend>
              {(mode === "create" || (mode === "version" && Boolean(career?.curriculumVersions.length))) && (
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label={t("curriculumSource")}
                >
                  <Button
                    aria-pressed={curriculumSource === "manual"}
                    onClick={() => {
                      setCurriculumSource("manual");
                      setError(null);
                    }}
                    variant="secondary"
                    className="aria-pressed:border-primary aria-pressed:bg-selection"
                  >
                    {t(mode === "version" ? "newCurriculumOption" : "manualEntry")}
                  </Button>
                  {mode === "version" ? (
                    <Button
                      aria-pressed={curriculumSource === "existing"}
                      onClick={() => setCurriculumSource("existing")}
                      variant="secondary"
                      className="aria-pressed:border-primary aria-pressed:bg-selection"
                    >
                      {t("useExistingCurriculum")}
                    </Button>
                  ) : (
                    <Button
                      aria-pressed={curriculumSource === "csv"}
                      onClick={() => {
                        setCurriculumSource("csv");
                        setError(null);
                      }}
                      variant="secondary"
                      className="aria-pressed:border-primary aria-pressed:bg-selection"
                    >
                      <Upload aria-hidden="true" className="size-4" />
                      {t("importCsvOption")}
                    </Button>
                  )}
                </div>
              )}
              {curriculumSource === "existing" ? (
                <>
                  <label className="block text-sm font-semibold">
                    {t("existingCurriculum")}
                    <Select
                      required
                      value={existingVersionId}
                      onChange={(event) => setExistingVersionId(event.target.value)}
                      className="mt-1"
                    >
                      <option value="">{t("selectExistingCurriculum")}</option>
                      {career?.curriculumVersions.map(({ id, cohortYear: year }) => (
                        <option key={id} value={id}>{t("planYear", { year })}</option>
                      ))}
                    </Select>
                  </label>
                  {existingVersion && <CurriculumPreview version={existingVersion} />}
                </>
              ) : mode === "create" && curriculumSource === "csv" ? (
                <div className="space-y-3">
                  <FileDropzone onFileDrop={(file) => void readCsv(file)}>
                    <label className="block text-sm font-semibold">
                      {t("csvFile")}
                      <Input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={(event) =>
                          void readCsv(event.target.files?.[0])
                        }
                        className="mt-1 file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-bold"
                      />
                    </label>
                  </FileDropzone>
                  <CurriculumImportPreview fileName={csvFileName} courses={csvCourses} />
                </div>
              ) : (
                <>
                  <div className="grid items-end gap-2 sm:grid-cols-[1fr_120px_auto]">
                    <label className={`text-xs font-semibold text-muted-foreground ${courseId === newCourseOption ? "sm:col-span-3" : ""}`}>
                      {t("courseField")}
                      <Select
                        value={courseId}
                        onChange={(event) => {
                          setCourseId(event.target.value);
                          setCourseName("");
                        }}
                        className="mt-1"
                      >
                        <option value="">{t("selectCourse")}</option>
                        <option value={newCourseOption}>{t("newCourseOption")}</option>
                        {courseOptions.map((course) => (
                          <option key={course.id} value={course.id}>
                            {course.code ? `${course.code} · ` : ""}
                            {course.name}
                          </option>
                        ))}
                      </Select>
                    </label>
                    {courseId === newCourseOption && (
                      <label className="block text-xs font-semibold text-muted-foreground">
                        {t("newCourseName")}
                        <Input
                          value={courseName}
                          onChange={(event) => setCourseName(event.target.value)}
                          maxLength={200}
                          aria-describedby="new-curriculum-course-hint"
                          className="mt-1"
                        />
                      </label>
                    )}
                    <label className="text-xs font-semibold text-muted-foreground">
                      {t("termNumber")}
                      <Input
                        type="number"
                        min={1}
                        max={20}
                        value={termNumber}
                        onChange={(event) => setTermNumber(event.target.value)}
                        className="mt-1"
                      />
                    </label>
                    <Button
                      onClick={addCourse}
                      disabled={!canAddCourse}
                      variant="secondary"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                      {t("addCourse")}
                    </Button>
                  </div>
                  {courseId === newCourseOption && (
                    <p id="new-curriculum-course-hint" className="text-xs text-muted-foreground">
                      {t("newCourseHint")}
                    </p>
                  )}
                  <CurriculumCourseList
                    courses={courses}
                    courseOptions={courseOptions}
                    onRemove={(index) =>
                      setCourses((current) => current.filter((_, itemIndex) => itemIndex !== index))
                    }
                  />
                  {courseOptions.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      {t("courseCatalogEmpty")}
                    </p>
                  )}
                </>
              )}
              <CurriculumImportStatus status={job?.status} />
            </fieldset>
          </>
        )}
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
