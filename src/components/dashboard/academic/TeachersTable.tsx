"use client";

import { Eye, Mail, Pencil, Power, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import PaginationControls from "@/components/ui/PaginationControls";
import type { Teacher } from "@/types/justifications";

type Props = {
  teachers: Teacher[];
  canManage: boolean;
  page: number;
  totalPages: number;
  total: number;
  onView: (teacher: Teacher) => void;
  onEdit: (teacher: Teacher) => void;
  onToggleStatus: (teacher: Teacher) => void;
  onPageChange: (page: number) => void;
};

export default function TeachersTable({
  teachers,
  canManage,
  page,
  totalPages,
  total,
  onView,
  onEdit,
  onToggleStatus,
  onPageChange,
}: Props) {
  const t = useTranslations("TeachersPage");
  const pay = useTranslations("HourlyPayments");

  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="hidden grid-cols-[minmax(200px,1.2fr)_minmax(200px,1fr)_minmax(240px,1.4fr)] gap-4 border-b border-border bg-muted/40 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground md:grid xl:grid-cols-[minmax(160px,1fr)_minmax(200px,1.3fr)_minmax(140px,0.8fr)_minmax(280px,1.5fr)]">
        <span>{t("teacherColumn")}</span>
        <span>{t("emailColumn")}</span>
        <span>{t("nrcs")}</span>
        <span className="hidden text-right xl:block">{t("actions")}</span>
      </div>
      <ul className="divide-y divide-border">
        {teachers.map((teacher) => (
          <li
            key={teacher.id}
            className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(200px,1.2fr)_minmax(200px,1fr)_minmax(240px,1.4fr)] md:items-center md:gap-4 md:px-5 xl:grid-cols-[minmax(160px,1fr)_minmax(200px,1.3fr)_minmax(140px,0.8fr)_minmax(280px,1.5fr)]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound aria-hidden="true" className="h-4 w-4" />
              </div>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-foreground">
                  {teacher.name}
                </span>
                {teacher.academicDegree && (
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {pay(`degrees.${teacher.academicDegree}`)}
                    {teacher.certification
                      ? ` · ${pay(`certifications.${teacher.certification}`)}`
                      : ""}
                  </span>
                )}
                <span
                  className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${teacher.isActive === false ? "bg-muted text-muted-foreground" : "bg-success-surface text-success"}`}
                >
                  {t(teacher.isActive === false ? "inactive" : "active")}
                </span>
              </span>
            </div>
            <p className="flex min-w-0 items-center gap-1.5 pl-11 text-xs text-muted-foreground md:pl-0">
              <span className="md:hidden">{t("emailColumn")}:</span>
              <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate">{teacher.email}</span>
              </span>
            </p>
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 pl-11 md:pl-0">
              <span className="text-[10px] font-bold uppercase text-muted-foreground md:hidden">
                {t("nrcs")}:
              </span>
              {teacher.assignments.length > 0 ? (
                teacher.assignments.map((assignment) => (
                  <span
                    key={assignment.id}
                    className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary"
                  >
                    {assignment.nrc}
                  </span>
                ))
              ) : (
                <span className="text-xs text-muted-foreground">—</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 pl-11 md:pl-0 xl:flex-nowrap xl:justify-end">
              <Button
                variant="secondary"
                onClick={() => onView(teacher)}
                aria-label={t("viewTeacher", { name: teacher.name })}
              >
                <Eye aria-hidden="true" />
                {t("viewDetails")}
              </Button>
              {canManage && (
                <>
                  <Button
                    variant="secondary"
                    className="whitespace-normal"
                    onClick={() => onEdit(teacher)}
                    aria-label={t("editTeacher", { name: teacher.name })}
                  >
                    <Pencil aria-hidden="true" />
                    {t("editAndCourses")}
                  </Button>
                  <Button
                    variant={teacher.isActive === false ? "secondary" : "danger"}
                    className="whitespace-normal"
                    onClick={() => onToggleStatus(teacher)}
                    aria-label={t(
                      teacher.isActive === false
                        ? "activateTeacher"
                        : "deactivateTeacher",
                      { name: teacher.name },
                    )}
                  >
                    <Power aria-hidden="true" />
                    {t(
                      teacher.isActive === false ? "activate" : "deactivate",
                    )}
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <PaginationControls
        page={page}
        totalPages={totalPages}
        totalItems={total}
        summary={t("pagination", { page, totalPages, total })}
        variant="tableFooter"
        showSinglePage
        onPageChange={onPageChange}
      />
    </section>
  );
}
