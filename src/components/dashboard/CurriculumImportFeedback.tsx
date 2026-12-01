import { useTranslations } from "next-intl";
import type { ImportedCurriculumCourse } from "./curriculum-csv";
import type { AcademicImportJob } from "./use-academic-import-job";

const PREVIEW_LIMIT = 8;

export function CurriculumImportPreview({
  fileName,
  courses,
}: {
  fileName: string;
  courses: ImportedCurriculumCourse[];
}) {
  const t = useTranslations("CareersPage");
  if (!fileName || courses.length === 0) return null;
  const preview = courses.slice(0, PREVIEW_LIMIT);
  return (
    <section
      className="space-y-2 rounded-xl border border-border bg-background/60 p-4"
      aria-live="polite"
    >
      <p className="text-sm font-bold">
        {t("importPreview", { file: fileName, count: courses.length })}
      </p>
      <ul className="grid gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
        {preview.map((course, index) => (
          <li key={`${course.courseName}-${course.termNumber}-${index}`}>
            {course.courseName} ·{" "}
            {t("termBadge", { term: course.termNumber })}
          </li>
        ))}
      </ul>
      {courses.length > preview.length && (
        <p className="text-xs text-muted-foreground">
          {t("importMore", { count: courses.length - preview.length })}
        </p>
      )}
    </section>
  );
}

export function CurriculumImportStatus({
  status,
}: {
  status: AcademicImportJob<unknown>["status"] | undefined;
}) {
  const t = useTranslations("CareersPage");
  if (status === "QUEUED") {
    return <p role="status" className="text-sm text-muted-foreground">{t("jobQueued")}</p>;
  }
  if (status === "PROCESSING") {
    return <p role="status" className="text-sm text-muted-foreground">{t("jobProcessing")}</p>;
  }
  if (status === "FAILED") {
    return <p role="status" className="text-sm text-danger">{t("jobFailedHint")}</p>;
  }
  return null;
}
