"use client";

import Button from "@/components/ui/Button";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Pencil, BookOpen, GraduationCap, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { apiFetch } from "@/lib/api";
import { curriculumCohortYears, type Career, type CourseOption } from "@/types/careers";
import CareerCatalogSkeleton from "./CareerCatalogSkeleton";
import CurriculumViewer from "./CurriculumViewer";
import CareerDeleteDialog from "./CareerDeleteDialog";
import CareerEditor, { type EditorMode } from "./CareerEditor";
import CurriculumImportDialog from "./CurriculumImportDialog";

export default function CareersPage() {
  const [viewing, setViewing] = useState<Career | null>(null);
  const [deleting, setDeleting] = useState<Career | null>(null);
  const t = useTranslations("CareersPage");
  const { activeRole } = useActiveRole();
  const canManage =
    activeRole === "SYSTEM_ADMIN" || activeRole === "ACADEMIC_SECRETARY";
  const [careers, setCareers] = useState<Career[]>([]);
  const [courseOptions, setCourseOptions] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<{
    mode: EditorMode;
    career: Career | null;
    version?: Career["curriculumVersions"][number];
  } | null>(null);
  const [reload, setReload] = useState(0);
  const [importCareer, setImportCareer] = useState<Career | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<Career[]>("/academic/careers"),
      canManage
        ? apiFetch<CourseOption[]>("/academic/careers/course-options")
        : Promise.resolve([] as CourseOption[]),
    ])
      .then(([items, courses]) => {
        if (!active) return;
        setCareers(items);
        setCourseOptions(courses);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : t("errors.load"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canManage, reload, t]);

  const refresh = () => {
    setEditor(null);
    setLoading(true);
    setReload((value) => value + 1);
  };
  const toggleStatus = async (career: Career) => {
    const operation = apiFetch(`/academic/careers/${career.id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !career.isActive }),
    });
    toast.promise(operation, {
      loading: t("saving"),
      success: t(career.isActive ? "deactivated" : "activated"),
      error: (cause: unknown) =>
        cause instanceof Error ? cause.message : t("errors.save"),
    });
    try {
      await operation;
      refresh();
    } catch {
      /* toast reports the failure */
    }
  };

  if (!activeRole || loading) {
    return <CareerCatalogSkeleton label={t("loading")} canManage={canManage} />;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold tracking-tight text-foreground">{t("sectionTitle")}</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>
        {canManage && (
          <Button
            onClick={() => setEditor({ mode: "create", career: null })}
            className="ms-auto"
          >
            <Plus aria-hidden="true" className="size-4" />
            {t("create")}
          </Button>
        )}
      </header>
      {error ? (
        <div
          role="alert"
          className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}
          <Button
            onClick={() => {
              setLoading(true);
              setReload((value) => value + 1);
            }}
            variant="tertiary"
          >
            {t("retry")}
          </Button>
        </div>
      ) : !careers.length ? (
        <p className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {careers.map((career) => (
            <li
              key={career.id}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <GraduationCap aria-hidden="true" className="size-5 text-primary" />
                    <h3 className="text-lg font-bold text-foreground">
                      {career.name}
                    </h3>
                    {career.code && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                        {career.code}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {career.department?.name ?? t("noDepartment")} · {t(career.isActive ? "active" : "inactive")}
                  </p>
                </div>
                {canManage && (
                  <div className="ms-auto flex flex-wrap justify-end gap-2">
                    <Button
                      onClick={() => setEditor({ mode: "edit", career })}
                      variant="secondary"
                      size="icon"
                      aria-label={t("editCareer", { name: career.name })}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      onClick={() => void toggleStatus(career)}
                      variant="secondary"
                    >
                      {t(career.isActive ? "deactivate" : "activate")}
                    </Button>
                  </div>
                )}
              </div>
              <Button
                onClick={() => setViewing(career)}
                variant="secondary"
                className="mt-4"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {t("viewCurriculum")}
              </Button>
              <div className="mt-4 space-y-4">
                {career.curriculumVersions.map((version) => {
                  const cohortYears = curriculumCohortYears(version);
                  return (
                    <section
                      key={version.id}
                      className="rounded-xl border border-border/70 bg-background/60 p-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-foreground">
                            {cohortYears.length > 1
                              ? t("planYear", { year: version.cohortYear })
                              : t("cohort", { year: version.cohortYear })}
                          </h4>
                          {cohortYears.length > 1 && (
                            <p className="text-xs text-muted-foreground">
                              {t("linkedCohorts", { years: cohortYears.join(", ") })}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {t("courseCount", { count: version.courses.length })}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {t("assignedStudents", {
                              count: version._count.students,
                            })}
                          </span>
                          {canManage && version._count.students === 0 && cohortYears.length < 2 && (
                            <Button
                              onClick={() =>
                                setEditor({
                                  mode: "version-edit",
                                  career,
                                  version,
                                })
                              }
                              variant="tertiary"
                            >
                              {t("editCurriculum")}
                            </Button>
                          )}
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>
              {canManage && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <Button
                    onClick={() => setEditor({ mode: "version", career })}
                    variant="secondary"
                  >
                    {t("addVersion")}
                  </Button>
                  <Button
                    onClick={() => setImportCareer(career)}
                    variant="secondary"
                  >
                    <Upload aria-hidden="true" className="size-4" />
                    {t("import")}
                  </Button>
                  <Button
                    onClick={() => setDeleting(career)}
                    variant="danger"
                    className="ms-auto"
                    aria-label={t("deleteTitle", { name: career.name })}
                  >
                    <Trash2 aria-hidden="true" />
                    {t("delete")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {viewing && (
        <CurriculumViewer career={viewing} onClose={() => setViewing(null)} />
      )}
      {deleting && (
        <CareerDeleteDialog
          career={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={refresh}
        />
      )}
      {editor && (
        <CareerEditor
          key={`${editor.mode}-${editor.career?.id ?? "new"}-${editor.version?.id ?? ""}`}
          mode={editor.mode}
          career={editor.career}
          version={editor.version ?? null}
          courseOptions={courseOptions}
          onClose={() => setEditor(null)}
          onSaved={refresh}
        />
      )}
      {importCareer && (
        <CurriculumImportDialog
          career={importCareer}
          onClose={() => setImportCareer(null)}
          onSaved={() => {
            setImportCareer(null);
            setLoading(true);
            setReload((value) => value + 1);
          }}
        />
      )}
    </div>
  );
}
