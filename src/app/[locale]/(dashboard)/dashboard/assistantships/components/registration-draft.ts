import type { ScheduleDraft } from "./ScheduleFields";

export interface AssistantshipRegistrationDraft {
  semesterId: string;
  assignmentId: string;
  selectedCareerId: string;
  courseId: string;
  courseNrc: string;
  studentSearch: string;
  studentId: string;
  assistantshipNrc: string;
  tariffId: string;
  weeklyHours: string;
  approvedOn: string;
  startsOn: string;
  endsOn: string;
  approvalConfirmed: boolean;
  notifySchedule: boolean;
  schedules: ScheduleDraft[];
}

const STORAGE_PREFIX = "marsys:assistantship-draft:";

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = window.sessionStorage;
    if (
      storage &&
      typeof storage.getItem === "function" &&
      typeof storage.setItem === "function" &&
      typeof storage.removeItem === "function"
    ) {
      return storage;
    }
  } catch {
    return null;
  }
  return null;
}

export function assistantshipDraftKey(
  initialRecordId?: string,
  applicationId?: string,
): string {
  if (initialRecordId) return `${STORAGE_PREFIX}edit-${initialRecordId}`;
  if (applicationId) return `${STORAGE_PREFIX}application-${applicationId}`;
  return `${STORAGE_PREFIX}new`;
}

export function readAssistantshipDraft(
  key: string,
): AssistantshipRegistrationDraft | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AssistantshipRegistrationDraft>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.schedules)) {
      return null;
    }
    return {
      semesterId: typeof parsed.semesterId === "string" ? parsed.semesterId : "",
      assignmentId: typeof parsed.assignmentId === "string" ? parsed.assignmentId : "",
      selectedCareerId:
        typeof parsed.selectedCareerId === "string" ? parsed.selectedCareerId : "",
      courseId: typeof parsed.courseId === "string" ? parsed.courseId : "",
      courseNrc: typeof parsed.courseNrc === "string" ? parsed.courseNrc : "",
      studentSearch:
        typeof parsed.studentSearch === "string" ? parsed.studentSearch : "",
      studentId: typeof parsed.studentId === "string" ? parsed.studentId : "",
      assistantshipNrc:
        typeof parsed.assistantshipNrc === "string" ? parsed.assistantshipNrc : "",
      tariffId: typeof parsed.tariffId === "string" ? parsed.tariffId : "",
      weeklyHours: typeof parsed.weeklyHours === "string" ? parsed.weeklyHours : "",
      approvedOn: typeof parsed.approvedOn === "string" ? parsed.approvedOn : "",
      startsOn: typeof parsed.startsOn === "string" ? parsed.startsOn : "",
      endsOn: typeof parsed.endsOn === "string" ? parsed.endsOn : "",
      approvalConfirmed: Boolean(parsed.approvalConfirmed),
      notifySchedule: Boolean(parsed.notifySchedule),
      schedules: parsed.schedules,
    };
  } catch {
    return null;
  }
}

export function writeAssistantshipDraft(
  key: string,
  draft: AssistantshipRegistrationDraft,
): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function clearAssistantshipDraft(key: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage errors.
  }
}
