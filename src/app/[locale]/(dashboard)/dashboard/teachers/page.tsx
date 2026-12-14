"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { Input, Select } from "@/components/ui/FormControls";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { PageSkeleton, TableSkeleton } from "@/components/ui/LoadingSkeletons";
import { apiFetch } from "@/lib/api";
import type { Teacher } from "@/types/justifications";
import type { PaginatedResponse } from "@/types/pagination";
import type { CurrentCourseCatalog } from "@/types/academic";
import TeacherDialog from "@/components/dashboard/academic/TeacherDialog";
import HourlyPayRatesDialog from "@/components/dashboard/academic/HourlyPayRatesDialog";
import AcademicExcelImport from "@/components/dashboard/repository/AcademicExcelImport";
import AcademicImportButton from "@/components/dashboard/academic/AcademicImportButton";
import AcademicCsvImportDialog from "@/components/dashboard/academic/AcademicCsvImportDialog";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import AcademicDetailsDialog from "@/components/dashboard/academic/AcademicDetailsDialog";
import TeachersTable from "@/components/dashboard/academic/TeachersTable";
import { createCsv } from "@/lib/csv";
import HourlyTeachersBudget from "./HourlyTeachersBudget";

const PAGE_SIZE = 10;
type TeacherStatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

export default function TeachersPage() {
  const t = useTranslations("TeachersPage");
  const pay = useTranslations("HourlyPayments");
  const profileLabels = useTranslations("AcademicManagement");
  const format = useFormatter();
  const [showPayRates, setShowPayRates] = useState(false);
  const { activeRole } = useActiveRole();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [activeSemester, setActiveSemester] = useState<CurrentCourseCatalog["semester"]>(null);
  const [budgetRevision, setBudgetRevision] = useState(0);
  const [semesterLoading, setSemesterLoading] = useState(true);
  const [semesterLoadFailed, setSemesterLoadFailed] = useState(false);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TeacherStatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<
    Teacher | null | undefined
  >(undefined);
  const [viewingTeacher, setViewingTeacher] = useState<Teacher | null>(null);
  const [teacherToToggle, setTeacherToToggle] = useState<Teacher | null>(null);
  const [changingStatus, setChangingStatus] = useState(false);

  const teacherTemplate = createCsv(
    ["nombre", "correo", "nrc1", "nrc2"],
    [
      {
        nombre: "Nombre Apellido",
        correo: "docente@example.com",
        nrc1: "NRC_EXISTENTE_1",
        nrc2: "NRC_EXISTENTE_2",
      },
      {
        nombre: "Otro Docente",
        correo: "docente2@example.com",
        nrc1: "NRC_EXISTENTE_3",
        nrc2: "",
      },
    ],
  );

  const [reloadKey, setReloadKey] = useState(0);
  const canManage =
    activeRole === "SYSTEM_ADMIN" ||
    activeRole === "ACADEMIC_SECRETARY" ||
    activeRole === "ACADEMIC_PROCESS_ANALYST";
  const canRead = canManage;
  const loadErrorMessage = t("errors.load");

  useEffect(() => {
    if (!canRead) return;
    let active = true;
    apiFetch<CurrentCourseCatalog>("/academic/courses/current")
      .then((catalog) => {
        if (active) {
          setActiveSemester(catalog.semester);
          setSemesterLoadFailed(false);
        }
      })
      .catch(() => {
        if (active) {
          setActiveSemester(null);
          setSemesterLoadFailed(true);
        }
      })
      .finally(() => {
        if (active) setSemesterLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeRole, canRead]);

  // Carga al entrar y cada vez que `reloadKey` cambia (tras importar el padrón).
  useEffect(() => {
    if (!canRead) return;
    let active = true;
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(PAGE_SIZE),
      search: search.trim(),
    });
    if (statusFilter !== "ALL")
      query.set("isActive", String(statusFilter === "ACTIVE"));
    apiFetch<PaginatedResponse<Teacher>>(`/academic/teachers?${query}`)
      .then((data) => {
        if (active) {
          setTeachers(data.items);
          setTotal(data.total);
          setTotalPages(Math.max(1, data.totalPages));
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        const message =
          cause instanceof Error ? cause.message : loadErrorMessage;
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canRead, loadErrorMessage, reloadKey, page, search, statusFilter]);

  const toggleTeacherStatus = async () => {
    if (!teacherToToggle || changingStatus) return;
    const teacher = teacherToToggle;
    const isActive = teacher.isActive === false;
    setChangingStatus(true);
    const operation = apiFetch<Teacher>(
      `/academic/teachers/${teacher.id}/status`,
      { method: "PATCH", body: JSON.stringify({ isActive }) },
    );
    toast.promise(operation, {
      loading: t("statusSaving"),
      success: t(isActive ? "statusActivated" : "statusDeactivated", {
        name: teacher.name,
      }),
      error: (cause: unknown) =>
        cause instanceof Error ? cause.message : t("errors.status"),
    });
    try {
      await operation;
      setTeacherToToggle(null);
      setLoading(true);
      setReloadKey((key) => key + 1);
    } catch {
      // toast.promise presents the translated result and leaves the dialog open.
    } finally {
      setChangingStatus(false);
    }
  };

  const importRoster = (csv: string) =>
    apiFetch<{
      importedTeachers: number;
      importedAssignments: number;
    }>("/academic/teachers/import-roster", {
      method: "POST",
      body: JSON.stringify({ csv }),
    });

  const importRosterWorkbook = (fileBase64: string) =>
    apiFetch<{
      importedTeachers: number;
      importedAssignments: number;
    }>("/academic/teachers/import-roster-xlsx", {
      method: "POST",
      body: JSON.stringify({ fileBase64 }),
    });

  if (activeRole === null) return <PageSkeleton label={t("loading")} layout="table" actionCount={4} tableColumns={3} tableColumnsAtXl={4} />;
  if (!canRead)
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        {t("errors.access")}
      </div>
    );

  return (
    <div className="space-y-8">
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
            {canManage && (
              <AcademicExcelImport
                kind="hourly"
                sourceFileName="Planilla pagos PH 202620.xlsx"
                onImported={() => {
                  setBudgetRevision((revision) => revision + 1);
                  setLoading(true);
                  setPage(1);
                  setReloadKey((key) => key + 1);
                }}
              />
            )}
            {canManage && (
              <Button
                variant="secondary"
                onClick={() => setShowPayRates(true)}
              >
                {pay("ratesTitle")}
              </Button>
            )}
            {canManage && (
              <Button onClick={() => setEditingTeacher(null)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t("create")}
              </Button>
            )}
          </>
        }
      />
      {activeSemester && (
        <HourlyTeachersBudget
          key={`${activeRole}:${activeSemester.id}:${budgetRevision}`}
          semesterId={activeSemester.id}
        />
      )}
      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-2xl border border-success/30 bg-success-surface p-4 text-sm text-success">
          {message}
        </div>
      )}
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        {activeSemester ? (
          <p className="text-xs text-muted-foreground">
            {t("semester", { name: activeSemester.name })}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t(
              semesterLoading
                ? "semesterLoading"
                : semesterLoadFailed
                  ? "semesterLoadError"
                  : "noActiveSemester",
            )}
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <label className="min-w-0 space-y-1 text-sm font-medium">
            <span>{t("searchLabel")}</span>
            <Input
              type="search"
              maxLength={100}
              value={search}
              onChange={(event) => {
                setLoading(true);
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder={t("search")}
            />
          </label>
          <label className="min-w-0 space-y-1 text-sm font-medium">
            <span>{t("statusFilter")}</span>
            <Select
              value={statusFilter}
              onChange={(event) => {
                setLoading(true);
                setStatusFilter(event.target.value as TeacherStatusFilter);
                setPage(1);
              }}
            >
              <option value="ALL">{t("allStatuses")}</option>
              <option value="ACTIVE">{t("active")}</option>
              <option value="INACTIVE">{t("inactive")}</option>
            </Select>
          </label>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          {t("searchHelp")}
        </p>
      </section>
      {loading ? (
        <TableSkeleton columns={3} xlColumns={4} label={t("loading")} />
      ) : teachers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border px-4 py-16 text-center text-sm text-muted-foreground">
          {search.trim() ? t("noMatches") : t("empty")}
        </div>
      ) : (
        <TeachersTable
          teachers={teachers}
          canManage={canManage}
          page={page}
          totalPages={totalPages}
          total={total}
          onView={setViewingTeacher}
          onEdit={setEditingTeacher}
          onToggleStatus={setTeacherToToggle}
          onPageChange={(value) => {
            setLoading(true);
            setPage(value);
          }}
        />
      )}
      {editingTeacher !== undefined && canManage && (
        <TeacherDialog
          teacher={editingTeacher}
          onClose={() => setEditingTeacher(undefined)}
          onSaved={() => {
            setEditingTeacher(undefined);
            setPage(1);
            setLoading(true);
            setReloadKey((key) => key + 1);
          }}
        />
      )}
      {viewingTeacher && (
        <AcademicDetailsDialog
          title={t("detailsTitle")}
          description={t("detailsDescription")}
          closeLabel={profileLabels("close")}
          onClose={() => setViewingTeacher(null)}
          fields={[
            { label: profileLabels("name"), value: viewingTeacher.name },
            { label: profileLabels("email"), value: viewingTeacher.email },
            {
              label: t("employeeCode"),
              value: viewingTeacher.employeeCode,
            },
            {
              label: pay("academicUnit"),
              value: viewingTeacher.academicUnit,
            },
            {
              label: pay("degree"),
              value: viewingTeacher.academicDegree
                ? pay(`degrees.${viewingTeacher.academicDegree}`)
                : null,
            },
            {
              label: pay("certification"),
              value: viewingTeacher.certification
                ? pay(`certifications.${viewingTeacher.certification}`)
                : null,
            },
            {
              label: pay("professionalTitle"),
              value: viewingTeacher.professionalTitle,
            },
            {
              label: pay("institution"),
              value: viewingTeacher.institution,
            },
            {
              label: pay("joinedOn"),
              value: viewingTeacher.joinedOn
                ? format.dateTime(new Date(`${viewingTeacher.joinedOn.slice(0, 10)}T00:00:00Z`), {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })
                : null,
            },
            {
              label: pay("leftOn"),
              value: viewingTeacher.leftOn
                ? format.dateTime(new Date(`${viewingTeacher.leftOn.slice(0, 10)}T00:00:00Z`), {
                    dateStyle: "medium",
                    timeZone: "UTC",
                  })
                : null,
            },
            {
              label: t("statusFilter"),
              value: t(viewingTeacher.isActive === false ? "inactive" : "active"),
            },
            {
              label: t("nrcs"),
              value: viewingTeacher.assignments.length ? (
                <ul className="space-y-2">
                  {viewingTeacher.assignments.map((assignment) => (
                    <li key={assignment.id}>
                      {assignment.nrc} · {assignment.course.name} · {assignment.semester.name}
                    </li>
                  ))}
                </ul>
              ) : (
                t("noAssignments")
              ),
            },
          ]}
        />
      )}
      {showPayRates && canManage && (
        <HourlyPayRatesDialog onClose={() => setShowPayRates(false)} />
      )}
      {csvImportOpen && canManage && (
        <AcademicCsvImportDialog
          title={t("helpTitle")}
          description={t("helpDescription")}
          format={t("format")}
          template={{
            fileName: "ejemplo-profesores.csv",
            content: teacherTemplate,
          }}
          fileLabel={t("file")}
          templateLabel={t("template")}
          downloadLabel={t("downloadExample")}
          cancelLabel={t("cancelStatus")}
          submitLabel={t("import")}
          submittingLabel={t("importing")}
          closeLabel={t("cancelStatus")}
          fileSizeError={t("errors.fileSize")}
          fileTypeError={t("errors.fileType")}
          importError={t("errors.import")}
          maxFileSizeBytes={2_000_000}
          maxWorkbookFileSizeBytes={12_000_000}
          onClose={() => setCsvImportOpen(false)}
          onImport={importRoster}
          onImportWorkbook={importRosterWorkbook}
          onImported={(result) => {
            const success = t("importSuccess", {
              teachers: result.importedTeachers,
              assignments: result.importedAssignments,
            });
            setMessage(success);
            toast.success(success);
            setCsvImportOpen(false);
            setLoading(true);
            setPage(1);
            setReloadKey((key) => key + 1);
          }}
        />
      )}
      {teacherToToggle && (
        <Modal
          isOpen
          onClose={() => {
            if (!changingStatus) setTeacherToToggle(null);
          }}
          title={t(
            teacherToToggle.isActive === false
              ? "activateTitle"
              : "deactivateTitle",
          )}
          description={t(
            teacherToToggle.isActive === false
              ? "activateDescription"
              : "deactivateDescription",
            { name: teacherToToggle.name },
          )}
          closeLabel={t("cancelStatus")}
          footer={
            <>
              <Button
                type="button"
                variant="tertiary"
                disabled={changingStatus}
                onClick={() => setTeacherToToggle(null)}
              >
                {t("cancelStatus")}
              </Button>
              <Button
                type="button"
                variant={teacherToToggle.isActive === false ? "primary" : "danger"}
                loading={changingStatus}
                disabled={changingStatus}
                onClick={() => void toggleTeacherStatus()}
              >
                {t(
                  teacherToToggle.isActive === false
                    ? "activate"
                    : "deactivate",
                )}
              </Button>
            </>
          }
        >
          <p className="text-sm text-muted-foreground">
            {t("statusPreservesLinks")}
          </p>
        </Modal>
      )}
    </div>
  );
}
