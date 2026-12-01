import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import type { AssignmentOption, SemesterOption } from "../graphql";
import type { AssistantshipCareerOption, AssistantshipCourseOption } from "../schema-types";

type CourseSelection = {
  historical: true;
  careerId: string;
  careers: AssistantshipCareerOption[];
  courseId: string;
  courses: AssistantshipCourseOption[];
  nrc: string;
  onNrcChange?: (value: string) => void;
  onCareerChange: (value: string) => void;
  onCourseChange: (value: string) => void;
} | {
  historical: false;
  assignmentId: string;
  assignments: AssignmentOption[];
  onAssignmentChange: (value: string) => void;
};

interface RegistrationAcademicFieldsProps {
  semesters: SemesterOption[];
  semesterId: string;
  onSemesterChange: (value: string) => void;
  locked?: boolean;
  selection: CourseSelection;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}

export default function RegistrationAcademicFields({
  semesters,
  semesterId,
  onSemesterChange,
  locked = false,
  selection,
  loading,
  failed,
  onRetry,
}: RegistrationAcademicFieldsProps) {
  const t = useTranslations("AssistantshipsPage");
  const { historical } = selection;
  const courseOptions = historical ? selection.courses : selection.assignments;
  const courseChange = historical ? selection.onCourseChange : selection.onAssignmentChange;
  const courseId = historical ? selection.courseId : selection.assignmentId;

  return (
    <fieldset className="space-y-4">
      <legend className="text-base font-semibold text-foreground">
        {t("form.academicSection")}
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="register-semester" label={t("form.semester")}>
          {(field) => (
            <Select
              {...field}
              required
              value={semesterId}
              disabled={locked}
              onChange={(event) => onSemesterChange(event.target.value)}
            >
              {semesters.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        {historical && (
          <FormField id="register-career" label={t("form.assistantshipCareer")}>
            {(field) => (
              <Select
                {...field}
                required
                value={selection.careerId}
                onChange={(event) => selection.onCareerChange(event.target.value)}
              >
                <option value="">{t("form.selectCareer")}</option>
                {selection.careers.map((career) => (
                  <option key={career.id} value={career.id}>
                    {career.name}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
        )}
        <FormField
          id="register-assignment"
          label={t(historical ? "form.historicalCourse" : "form.course")}
        >
          {(field) => (
            loading ? (
              <SkeletonStatus label={t("loading")}>
                <Skeleton className="h-11 w-full rounded-lg" />
              </SkeletonStatus>
            ) : (
              <Select
                {...field}
                required
                value={courseId}
                disabled={locked || failed || (historical && !selection.careerId)}
                onChange={(event) => courseChange(event.target.value)}
              >
                <option value="">{t("form.selectCourse")}</option>
                {historical
                  ? selection.courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                        {course.code ? ` · ${course.code}` : ""}
                      </option>
                    ))
                  : selection.assignments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.courseName} · {t("nrc", { nrc: item.nrc })} · {item.teacherName}
                      </option>
                    ))}
              </Select>
            )
          )}
        </FormField>
        {historical && (
          <FormField id="register-course-nrc" label={t("form.courseNrc")}>
            {(field) => (
              <Input
                {...field}
                name="courseNrc"
                maxLength={50}
                {...(selection.onNrcChange
                  ? {
                      value: selection.nrc,
                      onChange: (event) => selection.onNrcChange?.(event.target.value),
                    }
                  : { defaultValue: selection.nrc })}
              />
            )}
          </FormField>
        )}
      </div>
      {failed ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-danger">{t("errors.load")}</p>
          <Button variant="secondary" onClick={onRetry}>{t("retry")}</Button>
        </div>
      ) : !loading && !courseOptions.length ? (
        <p role="status" className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
          {t(historical ? "form.noCareerCourses" : "form.noAssignments")}
        </p>
      ) : null}
    </fieldset>
  );
}
