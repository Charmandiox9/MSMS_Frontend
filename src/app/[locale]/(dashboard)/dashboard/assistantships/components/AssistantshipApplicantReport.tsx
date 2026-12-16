"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Printer } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import { TableSkeleton } from "@/components/ui/LoadingSkeletons";
import { apiFetch } from "@/lib/api";
import ApplicationExports from "./ApplicationExports";
import { useQuery } from "@apollo/client/react";
import { ASSIGNMENTS } from "../graphql";
import { applicationEndpoint } from "../applications";

type Semester = { id: string; name: string; isActive?: boolean };

type Assignment = {
  id: string;
  courseName: string;
  nrc: string;
  teacherName: string;
};

type Applicant = {
  id: string;
  name: string;
  submittedCareer: string;
  ppa: string;
};

type ApplicantReport = {
  assignments: Assignment[];
  selectedAssignmentId: string | null;
  applicants: Applicant[];
};

type ReportQuery = { semesterId: string; nrc: string; assignmentId?: string };
type ReportResult = { query: ReportQuery; data: ApplicantReport | "error" };

const APPLICANT_COLUMNS = ["name", "submittedCareer", "ppa"] as const;
const MAX_NRC_LENGTH = 40;
const SKELETON_DELAY_MS = 300;

function ReportLoading({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), SKELETON_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-40">
      {visible ? (
        <TableSkeleton columns={APPLICANT_COLUMNS.length} rows={3} label={label} />
      ) : (
        <p className="sr-only" role="status">{label}</p>
      )}
    </div>
  );
}

function printReport({
  title,
  context,
  instructions,
  locale,
  headers,
  applicants,
}: {
  title: string;
  context: string;
  instructions: string;
  locale: string;
  headers: readonly string[];
  applicants: readonly Applicant[];
}) {
  const tab = window.open("about:blank", "_blank");
  if (!tab) return false;

  try {
    tab.opener = null;
    const doc = tab.document;
    doc.documentElement.lang = locale;
    doc.title = title;

    const style = doc.createElement("style");
    style.textContent = `
      :root { color-scheme: light; font: 100%/1.5 system-ui, sans-serif; }
      body { margin: 1.5rem; overflow-wrap: anywhere; }
      table { width: 100%; border-collapse: collapse; text-align: start; }
      th, td { padding: .5rem; text-align: start; border-bottom: 1px solid currentColor; }
      th:last-child, td:last-child { text-align: end; font-variant-numeric: tabular-nums; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; }
      @media print { body { margin: 0; } }
    `;
    doc.head.append(style);

    const heading = doc.createElement("h1");
    heading.id = "applicant-report-title";
    heading.textContent = title;
    const details = doc.createElement("p");
    details.textContent = context;
    const reply = doc.createElement("p");
    reply.textContent = instructions;
    const table = doc.createElement("table");
    table.setAttribute("aria-labelledby", heading.id);
    const header = table.createTHead().insertRow();
    for (const label of headers) {
      const column = doc.createElement("th");
      column.scope = "col";
      column.textContent = label;
      header.append(column);
    }
    const body = table.createTBody();
    for (const applicant of applicants) {
      const row = body.insertRow();
      for (const key of APPLICANT_COLUMNS) {
        row.insertCell().textContent = applicant[key];
      }
    }
    doc.body.replaceChildren(heading, details, reply, table);
    tab.focus();
    tab.print();
    return true;
  } catch {
    tab.close();
    return false;
  }
}

export default function AssistantshipApplicantReport({
  semesters,
  onBack,
}: {
  semesters: readonly Semester[];
  onBack: () => void;
}) {
  const t = useTranslations("AssistantshipApplications");
  const labels = useTranslations("AssistantshipApplications.report");
  const locale = useLocale();
  const fieldId = useId();
  const [chosenSemester, setChosenSemester] = useState<string>();
  const [nrc, setNrc] = useState("");
  const [query, setQuery] = useState<ReportQuery | null>(null);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [printFailed, setPrintFailed] = useState(false);
  const semesterId =
    chosenSemester ?? semesters.find(({ isActive }) => isActive)?.id ?? "";
  const loads = useQuery(ASSIGNMENTS, {
    variables: { semesterId },
    skip: !semesterId,
    fetchPolicy: "network-only",
  });
  const options = loads.data?.assistantshipAssignments ?? [];
  const [chosenId, setChosenId] = useState("");
  const currentQuery =
    query?.semesterId === semesterId && query.nrc === nrc.trim() ? query : null;
  const sameContext =
    currentQuery?.semesterId === result?.query.semesterId &&
    currentQuery?.nrc === result?.query.nrc;
  const availableAssignments =
    sameContext && result && result.data !== "error" ? result.data.assignments : [];
  const currentResult = result?.query === currentQuery ? result.data : null;
  const loading = currentQuery !== null && currentResult === null;
  const report = currentResult && currentResult !== "error" ? currentResult : null;
  const assignment = report?.assignments.find(({ id }) => id === report.selectedAssignmentId);
  const selectedSemester = semesters.find(({ id }) => id === semesterId);

  useEffect(() => {
    if (!currentQuery) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      semesterId: currentQuery.semesterId,
      nrc: currentQuery.nrc,
      status: "PENDING",
    });
    if (currentQuery.assignmentId) {
      params.set("assignmentId", currentQuery.assignmentId);
    }

    apiFetch<ApplicantReport>(`${applicationEndpoint}/report?${params}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ query: currentQuery, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ query: currentQuery, data: "error" });
      });
    return () => controller.abort();
  }, [currentQuery]);

  function clearReport() {
    setQuery(null);
    setResult(null);
    setPrintFailed(false);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSemester || !nrc.trim() || loading) return;
    clearReport();
    setQuery({ semesterId, nrc: nrc.trim(), ...(chosenId && { assignmentId: chosenId }) });
  }

  const headers = [labels("applicant"), labels("career"), labels("ppa")];
  const context = assignment && selectedSemester
    ? labels("detail", {
        semester: selectedSemester.name,
        nrc: assignment.nrc,
        course: assignment.courseName,
        teacher: assignment.teacherName,
      })
    : "";
  const applicants = assignment ? report?.applicants ?? [] : [];

  function getSheet() {
    if (!assignment || !selectedSemester) throw new Error("Missing assignment");
    const { courseName, nrc, teacherName } = assignment;
    return {
      filename: labels("fileName", { semester: selectedSemester.name, nrc }),
      headers: [labels("semester"), labels("nrc"), labels("course"), labels("teacher"), ...headers],
      rows: applicants.map(({ name, submittedCareer, ppa }) => [
        selectedSemester.name, nrc, courseName, teacherName, name, submittedCareer, ppa,
      ]),
    };
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="max-w-prose text-sm text-muted-foreground">{labels("description")}</p>
        <Button variant="tertiary" onClick={onBack}>{labels("back")}</Button>
      </div>
      <form onSubmit={search} className="grid gap-3 sm:grid-cols-2">
        <FormField id={`${fieldId}-semester`} label={labels("semester")}>
          {(field) => (
            <Select
              {...field}
              required
              value={semesterId}
              onChange={(event) => {
                setChosenSemester(event.target.value);
                setNrc("");
                setChosenId("");
                clearReport();
              }}
            >
              <option value="">{labels("selectSemester")}</option>
              {semesters.map((semester) => (
                <option key={semester.id} value={semester.id}>{semester.name}</option>
              ))}
            </Select>
          )}
        </FormField>
        <FormField id={`${fieldId}-nrc`} label={labels("nrc")}>
          {(field) => (
            <Input
              {...field}
              required
              maxLength={MAX_NRC_LENGTH}
              spellCheck={false}
              value={nrc}
              onChange={(event) => {
                setNrc(event.target.value);
                setChosenId("");
                clearReport();
              }}
            />
          )}
        </FormField>
        <FormField id={`${fieldId}-course`} className="sm:col-span-2" label={t("assignment.course")}>
          {(field) => (
            <Select {...field} value={chosenId} disabled={loads.loading || !options.length}
              onChange={(event) => {
                const selected = options.find(option => option.id === event.target.value);
                setChosenId(selected?.id ?? "");
                setNrc(selected?.nrc ?? "");
                clearReport();
              }}>
              <option value="">{loads.loading ? t("loading") : t("assignment.chooseCourse")}</option>
              {options.map(option => (
                <option key={option.id} value={option.id}>
                  {t("assignment.option", { course: option.courseName, teacher: option.teacherName, nrc: option.nrc })}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        {semesterId && !loads.loading && (loads.error || !options.length) && (
          <p role="status" className="text-sm text-muted-foreground sm:col-span-2">
            {t(loads.error ? "assignment.loadError" : "assignment.empty")}
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-2 sm:col-span-2">
          <ApplicationExports disabled={!applicants.length} getSheet={getSheet} />
          <Button type="submit" disabled={!selectedSemester || !nrc.trim()} loading={loading}>
            {labels("search")}
          </Button>
        </div>
      </form>
      {!chosenId && availableAssignments.length > 1 && (
        <FormField id={`${fieldId}-assignment`} label={labels("assignment")}>
          {(field) => (
            <Select
              {...field}
              value={currentQuery?.assignmentId ?? report?.selectedAssignmentId ?? ""}
              onChange={(event) => {
                const assignmentId = event.target.value;
                if (!currentQuery || !availableAssignments.some(({ id }) => id === assignmentId)) {
                  return;
                }
                setPrintFailed(false);
                setQuery({ ...currentQuery, assignmentId });
              }}
            >
              <option value="" disabled>{labels("selectAssignment")}</option>
              {availableAssignments.map((option) => (
                <option key={option.id} value={option.id}>
                  {labels("assignmentOption", { course: option.courseName, teacher: option.teacherName })}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      )}
      {loading && <ReportLoading label={t("loading")} />}
      {currentResult === "error" && currentQuery && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-danger/30 bg-danger-surface p-3 text-sm text-danger">
          {t("loadError")}
          <Button variant="secondary" onClick={() => setQuery({ ...currentQuery })}>{t("retry")}</Button>
        </div>
      )}
      {!currentQuery && <p className="text-sm text-muted-foreground">{labels("selectContext")}</p>}
      {report?.assignments.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">{labels("noAssignments")}</p>
      )}
      {assignment && (
        <section aria-label={labels("title")} className="space-y-3 rounded-xl border border-border p-4">
          <p className="text-sm font-semibold text-foreground wrap-anywhere">{context}</p>
          <p role="status" className="text-sm text-muted-foreground">
            {applicants.length ? labels("count", { count: applicants.length }) : labels("empty")}
          </p>
          {applicants.length > 0 && (
            <>
              <p className="max-w-prose text-sm text-foreground">{labels("replyInstructions")}</p>
              <ul className="divide-y divide-border rounded-xl border border-border sm:hidden">
                {applicants.map((applicant) => (
                  <li key={applicant.id} className="space-y-1 p-3 text-sm wrap-anywhere">
                    <p className="font-semibold">{applicant.name}</p>
                    <p>{applicant.submittedCareer}</p>
                    <p className="tabular-nums">{labels("ppaValue", { value: applicant.ppa })}</p>
                  </li>
                ))}
              </ul>
              <table className="hidden w-full table-fixed text-start text-sm sm:table">
                <caption className="sr-only">{labels("title")}</caption>
                <thead className="bg-muted text-muted-foreground">
                  <tr>
                    {headers.map((header, index) => (
                      <th key={header} className={`p-2 ${index === 2 ? "text-end" : "text-start"}`} scope="col">{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {applicants.map((applicant) => (
                    <tr key={applicant.id} className="align-top">
                      <th className="p-2 text-start font-medium wrap-anywhere" scope="row">{applicant.name}</th>
                      <td className="p-2 wrap-anywhere">{applicant.submittedCareer}</td>
                      <td className="p-2 text-end tabular-nums">{applicant.ppa}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {printFailed && <p role="alert" className="text-sm text-danger">{labels("printError")}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => setPrintFailed(!printReport({
                  title: labels("title"),
                  context,
                  instructions: labels("replyInstructions"),
                  locale,
                  headers,
                  applicants,
                }))}>
                  <Printer aria-hidden="true" /> {labels("printPdf")}
                </Button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
