import type {
  EditorialDestination,
  EditorialFileKind,
  EditorialFormat,
  EditorialTopic,
  EditorialRevisionView,
} from "./schema-types";
import { controlClass } from "@/components/ui/FormControls";
import { buttonStyles } from "@/components/ui/button-styles";

export const editorialTopics: EditorialTopic[] = [
  "PLATFORM",
  "JUSTIFICATIONS",
  "DEPARTMENTS_CAREERS",
  "SUBJECTS",
  "TEACHERS",
  "STUDENTS",
  "PROJECTS",
  "RESEARCH",
  "ASSISTANTSHIPS",
  "TITULATION",
  "REPORTS_CHARTS",
  "ADMINISTRATION",
];

export const editorialFormats: EditorialFormat[] = ["TEXT", "PDF", "VIDEO"];

export const editorialDestinations: Record<EditorialDestination, string> = {
  DASHBOARD: "/dashboard",
  JUSTIFICATIONS: "/dashboard/justifications",
  CAREERS: "/dashboard/careers",
  SUBJECTS: "/dashboard/subjects",
  TEACHERS: "/dashboard/teachers",
  STUDENTS: "/dashboard/students",
  PROJECTS: "/dashboard/projects",
  RESEARCH: "/dashboard/research",
  RESEARCH_OUTPUTS: "/dashboard/research-outputs",
  ASSISTANTSHIPS: "/dashboard/assistantships",
  TITULATION: "/dashboard/titulation",
  REPORTS: "/dashboard/reports",
  CHARTS: "/dashboard/charts",
  SETTINGS: "/dashboard/settings",
};

export const fileTypes: Record<
  EditorialFileKind,
  { accept: string; maxBytes: number }
> = {
  PDF: { accept: ".pdf,application/pdf", maxBytes: 10 * 1024 * 1024 },
  VIDEO: { accept: ".mp4,video/mp4", maxBytes: 50 * 1024 * 1024 },
  CAPTIONS: { accept: ".vtt,text/vtt", maxBytes: 256 * 1024 },
};

export const fieldClass = controlClass;
export const buttonClass = buttonStyles("secondary");
export const primaryClass = buttonStyles("primary");
export const dangerClass = buttonStyles("danger");
export const linkClass =
  "font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

export function editorialText(revision: EditorialRevisionView, locale: string) {
  if (
    locale === "en" &&
    revision.titleEn &&
    revision.summaryEn &&
    (!revision.bodyEs || revision.bodyEn)
  ) {
    return {
      title: revision.titleEn,
      summary: revision.summaryEn,
      body: revision.bodyEn ?? "",
      lang: "en",
    };
  }
  return {
    title: revision.titleEs,
    summary: revision.summaryEs,
    body: revision.bodyEs,
    lang: "es",
  };
}

export function publicationHref(kind: "NEWS" | "GUIDE", id: string) {
  return `/dashboard/updates/${kind === "NEWS" ? "news" : "guides"}/${id}`;
}

export function roleHeaders(role?: string | null): Record<string, string> {
  return role ? { "X-Marsys-Active-Role": role } : {};
}

export function matchesEditorialAudience(
  roleCodes: string[],
  role?: string | null,
) {
  return roleCodes.length === 0 || (!!role && roleCodes.includes(role));
}
