import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import type { CourseOption } from "@/types/careers";
import type { ImportedCurriculumCourse } from "./curriculum-csv";

export type SelectedCourse =
  | { courseId: string; termNumber: number }
  | ImportedCurriculumCourse;

export default function CurriculumCourseList({
  courses,
  courseOptions,
  onRemove,
}: {
  courses: SelectedCourse[];
  courseOptions: CourseOption[];
  onRemove: (index: number) => void;
}) {
  const t = useTranslations("CareersPage");
  if (courses.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("noCourses")}</p>;
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {courses.map((selected, index) => {
        const course = "courseId" in selected
          ? courseOptions.find((item) => item.id === selected.courseId)
          : { name: selected.courseName, code: null };
        return (
          <li
            key={`${course?.name}-${selected.termNumber}-${index}`}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm"
          >
            <div className="min-w-0 space-y-1">
              <p className="font-semibold wrap-anywhere">
                {course?.code ? `${course.code} · ` : ""}
                {course?.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("termBadge", { term: selected.termNumber })}
              </p>
            </div>
            <Button variant="tertiary" onClick={() => onRemove(index)}>
              {t("remove")}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
