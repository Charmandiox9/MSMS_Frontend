"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Clock3,
  GraduationCap,
  Plus,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "@/i18n/routing";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { apiFetch } from "@/lib/api";
import { PageSkeleton } from "@/components/ui/LoadingSkeletons";
import FormField from "@/components/ui/FormField";
import FormModal from "@/components/ui/FormModal";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import DashboardPageHeader from "./DashboardPageHeader";
import type { CourseOption, StudentProgress } from "@/types/careers";

interface SemesterOption { id: string; name: string }

function CurriculumNotice({
  icon: Icon,
  title,
  description,
  nextStep,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  nextStep: string;
}) {
  const t = useTranslations("StudentProgressPage");
  const titleId = useId();
  const descriptionId = useId();

  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="flex items-start gap-4 rounded-2xl border border-info/30 bg-info-surface p-5"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-info/20 bg-card text-info">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wide text-info">
          {t("dataNoticeLabel")}
        </p>
        <h2 id={titleId} className="mt-1 text-base font-bold text-foreground">
          {title}
        </h2>
        <p
          id={descriptionId}
          className="mt-1 text-sm leading-relaxed text-muted-foreground"
        >
          {description}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-foreground">
          <span className="font-semibold">{t("nextStepLabel")}:</span>{" "}
          <span className="text-muted-foreground">{nextStep}</span>
        </p>
      </div>
    </section>
  );
}

export default function StudentProgressPage({ studentId }: { studentId: string }) {
  const t = useTranslations("StudentProgressPage");
  const formId = useId();
  const { activeRole } = useActiveRole();
  const canManage = activeRole === "SYSTEM_ADMIN" || activeRole === "ACADEMIC_SECRETARY";
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [semesters, setSemesters] = useState<SemesterOption[]>([]);
  const [courseOptions, setCourseOptions] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [outcome, setOutcome] = useState<"PASSED" | "FAILED">("PASSED");
  const [nrc, setNrc] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<StudentProgress>(`/academic/students/${studentId}/progress`),
      apiFetch<SemesterOption[]>("/academic/semesters"),
      canManage
        ? apiFetch<CourseOption[]>("/academic/careers/course-options")
        : Promise.resolve([] as CourseOption[]),
    ])
      .then(([value, terms, options]) => {
        if (!active) return;
        setProgress(value);
        setSemesters(terms);
        setCourseOptions(options);
        setSemesterId((current) => current || terms.find((term) => term.name)?.id || "");
        setError(null);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : t("errors.load")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [studentId, reload, t, canManage]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!courseId || !semesterId || saving) return;
    setSaving(true);
    const operation = apiFetch(`/academic/students/${studentId}/attempts`, {
      method: "POST",
      body: JSON.stringify({ courseId, semesterId, outcome, nrc: nrc.trim() || undefined }),
    });
    toast.promise(operation, { loading: t("saving"), success: t("saved"), error: (cause: unknown) => cause instanceof Error ? cause.message : t("errors.save") });
    try {
      await operation;
      setEditorOpen(false);
      setCourseId("");
      setNrc("");
      setLoading(true);
      setReload((value) => value + 1);
    } catch {
      // The toast communicates the API failure.
    } finally {
      setSaving(false);
    }
  };

  if (loading || !activeRole) return <PageSkeleton label={t("loading")} layout="progress" actionCount={1} />;
  if (error || !progress) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-danger-surface p-4 text-sm text-danger">
        {error ?? t("errors.load")}
        <Button
          variant="tertiary"
          onClick={() => {
            setLoading(true);
            setReload((value) => value + 1);
          }}
        >
          {t("retry")}
        </Button>
      </div>
    );
  }

  const courseIds = new Set(progress.courses.map((course) => course.courseId));
  const otherAttempts = progress.attempts.filter((attempt) => !courseIds.has(attempt.courseId));
  const version = progress.student.curriculumVersion;
  const career = version?.career ?? progress.student.career;

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/students"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t("back")}
      </Link>
      <DashboardPageHeader
        eyebrow={t("eyebrow")}
        title={progress.student.name}
        subtitle={(progress.student.email || career) && (
          <>
            {progress.student.email && <span className="block">{progress.student.email}</span>}
            {career && (
              <span className="block font-semibold text-foreground">
                {career.name}
                {version && ` · ${t("cohort", { year: version.cohortYear })}`}
              </span>
            )}
          </>
        )}
        actions={canManage && version && (
          <Button onClick={() => setEditorOpen(true)}>
            <Plus aria-hidden="true" className="size-4" />
            {t("recordAttempt")}
          </Button>
        )}
      />
      {!version ? (
        <CurriculumNotice
          icon={progress.student.career ? BookOpenCheck : GraduationCap}
          title={
            progress.student.career
              ? t("missingCurriculumTitle")
              : t("missingCareerTitle")
          }
          description={
            progress.student.career
              ? t("careerWithoutCurriculum", {
                  career: progress.student.career.name,
                })
              : t("missingCareerDescription")
          }
          nextStep={
            progress.student.career
              ? t("confirmCohortNextStep")
              : t("missingCareerNextStep")
          }
        />
      ) : (
        <>
          {progress.courses.length > 0 && (
            <section className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-end justify-between gap-3"><div><p className="text-sm font-bold text-foreground">{t("overallProgress")}</p><p className="mt-1 text-xs text-muted-foreground">{t("passedSummary", { passed: progress.summary.passedCourses, total: progress.summary.totalCourses, enrolled: progress.summary.enrolledCourses })}</p></div><strong className="text-3xl font-black text-primary">{progress.summary.progressPercent}%</strong></div>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress.summary.progressPercent}%` }} /></div>
            </section>
          )}
          {progress.courses.length === 0 ? (
            <CurriculumNotice
              icon={BookOpenCheck}
              title={t("emptyCurriculumTitle")}
              description={t("emptyCurriculum")}
              nextStep={t("emptyCurriculumNextStep")}
            />
          ) : (
            <div className="space-y-5">
              {Array.from(new Set(progress.courses.map((course) => course.termNumber))).sort((a, b) => a - b).map((term) => <section key={term} className="space-y-3"><h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{t("term", { term })}</h2><ul className="space-y-2">{progress.courses.filter((course) => course.termNumber === term).map((course) => <li key={course.id} className="rounded-xl border border-border bg-card p-4"><div className="flex items-start gap-3">{course.currentEnrollment ? <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-info" /> : course.outcome === "PASSED" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" /> : course.outcome === "FAILED" ? <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />}<div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-foreground">{course.course.code ? `${course.course.code} · ` : ""}{course.course.name}</h3><span className={`rounded-full px-2 py-1 text-[11px] font-bold ${course.currentEnrollment ? "bg-info-surface text-info" : course.outcome === "PASSED" ? "bg-success-surface text-success" : course.outcome === "FAILED" ? "bg-destructive/10 text-danger" : "bg-muted text-muted-foreground"}`}>{course.currentEnrollment ? t("enrolledCurrent", { semester: course.currentEnrollment.semester.name }) : t(`outcomes.${course.outcome}`)}</span></div>{course.attempts.length > 0 && <ul className="mt-3 space-y-1 border-l border-border pl-3">{course.attempts.map((attempt) => <li key={attempt.id} className="text-xs text-muted-foreground">{t("attempt", { number: attempt.attemptNumber })} · {attempt.semester.name}{attempt.nrc ? ` · ${t("nrc", { nrc: attempt.nrc })}` : ""} · {t(`outcomes.${attempt.outcome}`)}</li>)}</ul>}</div></div></li>)}</ul></section>)}
            </div>
          )}
          {otherAttempts.length > 0 && <section className="space-y-3"><h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{t("otherAttempts")}</h2><ul className="space-y-2">{otherAttempts.map((attempt) => <li key={attempt.id} className="rounded-xl border border-border bg-card p-4 text-sm"><span className="font-bold text-foreground">{attempt.course.code ? `${attempt.course.code} · ` : ""}{attempt.course.name}</span><span className="ml-2 text-xs text-muted-foreground">{t("attempt", { number: attempt.attemptNumber })} · {attempt.semester.name} · {t(`outcomes.${attempt.outcome}`)}</span></li>)}</ul></section>}
        </>
      )}
      {editorOpen && version && (
        <FormModal
          isOpen
          title={t("recordTitle")}
          description={t("recordDescription")}
          size="lg"
          closeLabel={t("close")}
          showCloseButton={!saving}
          onClose={() => {
            if (!saving) setEditorOpen(false);
          }}
          closeOnEscape={!saving}
          closeOnBackdropClick={!saving}
          footer={
            <>
              <Button
                variant="tertiary"
                disabled={saving}
                data-modal-dismiss
                onClick={() => setEditorOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                form={formId}
                type="submit"
                disabled={!courseId || !semesterId}
                loading={saving}
              >
                {t(saving ? "saving" : "save")}
              </Button>
            </>
          }
        >
          <form
            id={formId}
            onSubmit={(event) => void submit(event)}
            aria-busy={saving}
            className="space-y-4"
          >
            <FormField id={`${formId}-course`} label={t("course")}>
              {(attributes) => (
                <Select
                  {...attributes}
                  required
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                >
                  <option value="">{t("selectCourse")}</option>
                  {courseOptions.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code ? `${course.code} · ` : ""}{course.name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField id={`${formId}-semesterSelect`} label={t("semesterSelect")}>
              {(attributes) => (
                <Select
                  {...attributes}
                  required
                  value={semesterId}
                  onChange={(event) => setSemesterId(event.target.value)}
                >
                  <option value="">{t("selectSemester")}</option>
                  {semesters.map((semester) => (
                    <option key={semester.id} value={semester.id}>
                      {semester.name}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField id={`${formId}-result`} label={t("result")}>
              {(attributes) => (
                <Select
                  {...attributes}
                  value={outcome}
                  onChange={(event) =>
                    setOutcome(event.target.value as "PASSED" | "FAILED")
                  }
                >
                  <option value="PASSED">{t("outcomes.PASSED")}</option>
                  <option value="FAILED">{t("outcomes.FAILED")}</option>
                </Select>
              )}
            </FormField>
            <FormField id={`${formId}-nrcOptional`} label={t("nrcOptional")}>
              {(attributes) => (
                <Input
                  {...attributes}
                  maxLength={50}
                  value={nrc}
                  onChange={(event) => setNrc(event.target.value)}
                />
              )}
            </FormField>
          </form>
        </FormModal>
      )}
    </div>
  );
}
