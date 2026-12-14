"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  UserRound,
  Plus,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { buttonStyles } from "@/components/ui/button-styles";
import FormField from "@/components/ui/FormField";
import { Select } from "@/components/ui/FormControls";
import PaginationControls from "@/components/ui/PaginationControls";
import SearchField from "@/components/ui/SearchField";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { PageSkeleton } from "@/components/ui/LoadingSkeletons";
import { apiFetch } from "@/lib/api";
import { createCsv } from "@/lib/csv";
import AcademicImportButton from "@/components/dashboard/academic/AcademicImportButton";
import AcademicCsvImportDialog from "@/components/dashboard/academic/AcademicCsvImportDialog";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";

import EditSubjectDialog from "./EditSubjectDialog";
import CourseTeachersDialog from "./CourseTeachersDialog";
import ScheduleModal from "./ScheduleModal";
import SubjectListSkeleton from "./SubjectListSkeleton";
import { fetchSchedules, groupSubjects, SCHEDULE_DAYS, type ScheduleRow, type Subject } from "./subject-schedules";
import { Link } from "@/i18n/routing";

const PAGE_SIZE = 10;

export default function SubjectsPage() {
  const t = useTranslations("SubjectsPage");
  const { activeRole } = useActiveRole();
  const [rows, setRows] = useState<ScheduleRow[]>([]);
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState("");
  const [page, setPage] = useState(1);
  const [selectedNrc, setSelectedNrc] = useState<string | null>(null);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [creating, setCreating] = useState(false);
  const [managingTeachers, setManagingTeachers] = useState<Subject | null>(
    null,
  );
  const [allScheduleOpen, setAllScheduleOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const scheduleTemplate = createCsv(
    ["nrc", "asignatura", "dia", "bloque", "sala"],
    [
      {
        nrc: "NRC_EXISTENTE_1",
        asignatura: "Asignatura de ejemplo",
        dia: "Lunes",
        bloque: "A",
        sala: "Sala 1",
      },
      {
        nrc: "NRC_EXISTENTE_1",
        asignatura: "Asignatura de ejemplo",
        dia: "Miércoles",
        bloque: "A",
        sala: "Sala 2",
      },
    ],
  );

  const [reloadKey, setReloadKey] = useState(0);
  const canManage =
    activeRole === "SYSTEM_ADMIN" || activeRole === "ACADEMIC_SECRETARY";
  const canRead = canManage || activeRole === "ACADEMIC_PROCESS_ANALYST";
  const loadErrorMessage = t("errors.load");

  // Carga al entrar y cada vez que `reloadKey` cambia (tras importar horarios).
  useEffect(() => {
    if (!canRead) return;
    let active = true;
    fetchSchedules()
      .then((data) => {
        if (!active) return;
        setRows(data);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message =
          cause instanceof Error ? cause.message : loadErrorMessage;
        setError(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canRead, loadErrorMessage, reloadKey]);

  const allSubjects = useMemo(() => groupSubjects(rows), [rows]);

  const subjects = useMemo(
    () =>
      allSubjects.filter((subject) => {
        const matchesSearch = `${subject.nrc} ${subject.name}`
          .toLowerCase()
          .includes(search.toLowerCase().trim());
        const matchesDay =
          !selectedDay ||
          subject.entries.some((entry) => entry.day === selectedDay);
        return matchesSearch && matchesDay;
      }),
    [allSubjects, search, selectedDay],
  );

  const totalPages = Math.max(1, Math.ceil(subjects.length / PAGE_SIZE));
  const visibleSubjects = subjects.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const importCsv = (csv: string) =>
    apiFetch<{ importedRows: number }>("/academic/courses/import-csv", {
      method: "POST",
      body: JSON.stringify({ csv }),
    });

  const importWorkbook = (fileBase64: string) =>
    apiFetch<{ importedRows: number }>("/academic/courses/import-xlsx", {
      method: "POST",
      body: JSON.stringify({ fileBase64 }),
    });

  if (activeRole === null) {
    return (
      <PageSkeleton
        label={t("loading")}
        layout="subjects"
        actionCount={3}
      />
    );
  }
  if (!canRead)
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        {t("errors.access")}
      </div>
    );

  const selected = selectedNrc
    ? allSubjects.find((subject) => subject.nrc === selectedNrc)
    : null;

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            {canManage && (
              <AcademicImportButton
                label={t("import")}
                onClick={() => setCsvImportOpen(true)}
              />
            )}
            <Button
              variant="secondary"
              onClick={() => setAllScheduleOpen(true)}
              disabled={rows.length === 0}
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {t("viewAllSchedule")}
            </Button>
            {canManage && (
              <Button onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t("create")}
              </Button>
            )}
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <section className="rounded-3xl border border-border bg-card p-4 shadow-sm md:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              {t("filtersTitle")}
            </h2>
            {rows[0] && (
              <p className="text-xs font-medium text-muted-foreground">
                {t("semester")}:{" "}
                <span className="font-semibold text-foreground">
                  {rows[0].semester.name}
                </span>
              </p>
            )}
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:w-2/3">
            <SearchField
              label={t("searchLabel")}
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("search")}
            />
            <FormField id="subjects-day" label={t("filterDay")}>
              {(field) => (
                <Select
                  {...field}
                  value={selectedDay}
                  onChange={(event) => {
                    setSelectedDay(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">{t("allDays")}</option>
                  {SCHEDULE_DAYS.map((day) => (
                    <option key={day} value={day}>
                      {t(`days.${day}`)}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
          </div>
        </div>
      </section>

      {loading ? (
        <SubjectListSkeleton label={t("loading")} />
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border px-4 py-16 text-center text-sm text-muted-foreground">
          {rows.length === 0 ? t("empty") : t("noMatches")}
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            <div className="hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1.5fr)] gap-4 border-b border-border bg-muted/40 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground lg:grid">
              <span>{t("subjectColumn")}</span>
              <span>{t("teacherColumn")}</span>
              <span>{t("scheduleColumn")}</span>
              <span className="sr-only">{t("viewSchedule")}</span>
            </div>
            <ul className="divide-y divide-border">
              {visibleSubjects.map((subject) => {
                const visibleEntries = selectedDay
                  ? subject.entries.filter((entry) => entry.day === selectedDay)
                  : subject.entries;
                return (
                  <li
                    key={subject.nrc}
                    className="grid gap-2.5 px-4 py-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1.5fr)] lg:items-center lg:gap-4 lg:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <CalendarDays className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-primary">
                          {t("nrcLabel")} {subject.nrc}
                        </p>
                        <h2 className="text-sm font-semibold text-foreground wrap-anywhere">
                          {subject.name}
                        </h2>
                        {subject.careers.length > 0 && (
                          <p className="mt-1 flex flex-wrap gap-1" aria-label={t("careersLabel")}>
                            {subject.careers.map((career) => (
                              <span key={career.id} className="rounded-md bg-secondary/10 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                {career.name}
                              </span>
                            ))}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-1.5 pl-11 text-xs text-muted-foreground lg:pl-0">
                      <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <div className="min-w-0">
                        {subject.teachers.length > 0 ? (
                          subject.teachers.map((teacher) => (
                            <p key={teacher.id} className="wrap-anywhere">
                              {teacher.name}
                            </p>
                          ))
                        ) : (
                          <p>{t("noTeacher")}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5 pl-11 lg:pl-0">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground lg:hidden">
                        {t("scheduleColumn")}:
                      </span>
                      {visibleEntries.map((entry) => (
                        <span
                          key={entry.id}
                          className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground"
                        >
                          {t(`days.${entry.day}`)} ·{" "}
                          {entry.block
                            ? t(`blocks.${entry.block}`).split(" · ")[0]
                            : t("customSchedule")}
                          {entry.location && ` · ${entry.location}`}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/dashboard/students?nrc=${encodeURIComponent(subject.nrc)}`}
                        className={buttonStyles("secondary")}
                      >
                        {t("viewStudents")}
                      </Link>
                      <Button variant="secondary" onClick={() => setSelectedNrc(subject.nrc)}>
                        {t("viewSchedule")}
                      </Button>
                      {canManage && (
                        <>
                          <Button variant="secondary" onClick={() => setEditing(subject)}>
                            {t("edit")}
                          </Button>
                          <Button variant="secondary" onClick={() => setManagingTeachers(subject)}>
                            {t("manageTeachers")}
                          </Button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            summary={t("pagination", { page, totalPages, total: subjects.length })}
            variant="tableFooter"
            className="rounded-xl border border-border bg-card"
            showSinglePage
          />
        </>
      )}

      {(editing || creating) && canManage && (
        <EditSubjectDialog
          subject={editing ?? undefined}
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
          onSaved={(nrc) => {
            if (editing && selectedNrc === editing.nrc) setSelectedNrc(nrc);
            setEditing(null);
            setCreating(false);
            setPage(1);
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      )}
      {managingTeachers && canManage && (
        <CourseTeachersDialog
          nrc={managingTeachers.nrc}
          name={managingTeachers.name}
          onClose={() => setManagingTeachers(null)}
          onSaved={() => {
            setManagingTeachers(null);
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      )}
      {csvImportOpen && canManage && (
        <AcademicCsvImportDialog
          title={t("helpTitle")}
          description={t("helpDescription")}
          format={t("format")}
          template={{
            fileName: "ejemplo-asignaturas.csv",
            content: scheduleTemplate,
          }}
          fileLabel={t("file")}
          templateLabel={t("template")}
          downloadLabel={t("downloadExample")}
          cancelLabel={t("close")}
          submitLabel={t("import")}
          submittingLabel={t("importing")}
          closeLabel={t("close")}
          fileSizeError={t("errors.fileSize")}
          fileTypeError={t("errors.fileType")}
          importError={t("errors.import")}
          maxFileSizeBytes={2_000_000}
          maxWorkbookFileSizeBytes={12_000_000}
          onClose={() => setCsvImportOpen(false)}
          onImport={importCsv}
          onImportWorkbook={importWorkbook}
          onImported={(result) => {
            toast.success(t("importSuccess", { count: result.importedRows }));
            setCsvImportOpen(false);
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      )}
      {selected && (
        <ScheduleModal
          title={selected.name}
          eyebrow={t("subjectScheduleContext", { nrc: selected.nrc, semester: selected.semester })}
          teachers={selected.teachers}
          entries={selected.entries}
          onClose={() => setSelectedNrc(null)}
        />
      )}
      {allScheduleOpen && (
        <ScheduleModal
          title={t("allScheduleTitle")}
          description={t("allScheduleDescription")}
          entries={rows}
          onClose={() => setAllScheduleOpen(false)}
        />
      )}
    </div>
  );
}
