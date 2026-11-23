"use client";

import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import FileDropzone from "@/components/ui/FileDropzone";
import { useId, type Dispatch, type SetStateAction } from "react";
import { Plus, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Career, CourseOption } from "@/types/careers";
import type { ImportedCurriculumCourse } from "./curriculum-csv";
import type { AcademicImportJob } from "./use-academic-import-job";
import { CurriculumImportPreview, CurriculumImportStatus } from "./CurriculumImportFeedback";
import CurriculumCourseList, { type SelectedCourse } from "./CurriculumCourseList";
import CurriculumPreview from "./CurriculumPreview";
import { NEW_COURSE_OPTION, type CurriculumSource, type EditorMode } from "./career-editor-types";

interface CareerCurriculumFieldsProps {
  mode: EditorMode;
  career: Career | null;
  courseOptions: CourseOption[];
  cohortYear: string;
  setCohortYear: Dispatch<SetStateAction<string>>;
  cohortAlreadyRegistered: boolean;
  source: CurriculumSource;
  setSource: Dispatch<SetStateAction<CurriculumSource>>;
  existingVersionId: string;
  setExistingVersionId: Dispatch<SetStateAction<string>>;
  existingVersion: Career["curriculumVersions"][number] | undefined;
  csvFileName: string;
  csvCourses: ImportedCurriculumCourse[];
  onReadCsv: (file: File | undefined) => Promise<void>;
  onClearError: () => void;
  courseId: string;
  setCourseId: Dispatch<SetStateAction<string>>;
  courseName: string;
  setCourseName: Dispatch<SetStateAction<string>>;
  termNumber: string;
  setTermNumber: Dispatch<SetStateAction<string>>;
  canAddCourse: boolean;
  onAddCourse: () => void;
  courses: SelectedCourse[];
  onRemoveCourse: (index: number) => void;
  importStatus: AcademicImportJob<unknown>["status"] | undefined;
}

export default function CareerCurriculumFields({
  mode,
  career,
  courseOptions,
  cohortYear,
  setCohortYear,
  cohortAlreadyRegistered,
  source,
  setSource,
  existingVersionId,
  setExistingVersionId,
  existingVersion,
  csvFileName,
  csvCourses,
  onReadCsv,
  onClearError,
  courseId,
  setCourseId,
  courseName,
  setCourseName,
  termNumber,
  setTermNumber,
  canAddCourse,
  onAddCourse,
  courses,
  onRemoveCourse,
  importStatus,
}: CareerCurriculumFieldsProps) {
  const t = useTranslations("CareersPage");
  const id = useId();

  if (mode === "edit") return null;

  return (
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
        <legend className="px-1 text-sm font-bold">{t("curriculumCourses")}</legend>
        {(mode === "create" || (mode === "version" && Boolean(career?.curriculumVersions.length))) && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("curriculumSource")}>
            <Button
              aria-pressed={source === "manual"}
              onClick={() => {
                setSource("manual");
                onClearError();
              }}
              variant="secondary"
              className="aria-pressed:border-primary aria-pressed:bg-selection"
            >
              {t(mode === "version" ? "newCurriculumOption" : "manualEntry")}
            </Button>
            {mode === "version" ? (
              <Button
                aria-pressed={source === "existing"}
                onClick={() => setSource("existing")}
                variant="secondary"
                className="aria-pressed:border-primary aria-pressed:bg-selection"
              >
                {t("useExistingCurriculum")}
              </Button>
            ) : (
              <Button
                aria-pressed={source === "csv"}
                onClick={() => {
                  setSource("csv");
                  onClearError();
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
        {source === "existing" ? (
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
        ) : mode === "create" && source === "csv" ? (
          <div className="space-y-3">
            <FileDropzone onFileDrop={(file) => void onReadCsv(file)}>
              <label className="block text-sm font-semibold">
                {t("csvFile")}
                <Input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(event) => void onReadCsv(event.target.files?.[0])}
                  className="mt-1 file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-bold"
                />
              </label>
            </FileDropzone>
            <p className="text-sm text-muted-foreground">
              {t("csvAcceptedFormat")}
            </p>
            <CurriculumImportPreview fileName={csvFileName} courses={csvCourses} />
          </div>
        ) : (
          <>
            <div className="grid items-end gap-2 sm:grid-cols-[1fr_120px_auto]">
              <label className={`text-xs font-semibold text-muted-foreground ${courseId === NEW_COURSE_OPTION ? "sm:col-span-3" : ""}`}>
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
                  <option value={NEW_COURSE_OPTION}>{t("newCourseOption")}</option>
                  {courseOptions.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code ? `${course.code} · ` : ""}
                      {course.name}
                    </option>
                  ))}
                </Select>
              </label>
              {courseId === NEW_COURSE_OPTION && (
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
              <Button onClick={onAddCourse} disabled={!canAddCourse} variant="secondary">
                <Plus aria-hidden="true" className="size-4" />
                {t("addCourse")}
              </Button>
            </div>
            {courseId === NEW_COURSE_OPTION && (
              <p id="new-curriculum-course-hint" className="text-xs text-muted-foreground">
                {t("newCourseHint")}
              </p>
            )}
            <CurriculumCourseList courses={courses} courseOptions={courseOptions} onRemove={onRemoveCourse} />
            {courseOptions.length === 0 && (
              <p className="text-xs text-muted-foreground">{t("courseCatalogEmpty")}</p>
            )}
          </>
        )}
        <CurriculumImportStatus status={importStatus} />
      </fieldset>
    </>
  );
}
