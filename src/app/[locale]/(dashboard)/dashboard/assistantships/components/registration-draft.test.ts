import { afterEach, describe, expect, it } from "vitest";
import {
  assistantshipDraftKey,
  clearAssistantshipDraft,
  readAssistantshipDraft,
  writeAssistantshipDraft,
  type AssistantshipRegistrationDraft,
} from "./registration-draft";

const sampleDraft: AssistantshipRegistrationDraft = {
  semesterId: "sem-1",
  assignmentId: "asg-1",
  selectedCareerId: "",
  courseId: "",
  courseNrc: "",
  studentSearch: "ana@example.test",
  studentId: "stu-1",
  assistantshipNrc: "23423",
  tariffId: "tar-1",
  weeklyHours: "2",
  approvedOn: "2026-08-01",
  startsOn: "2026-08-24",
  endsOn: "2026-12-11",
  approvalConfirmed: true,
  notifySchedule: true,
  schedules: [{ id: "row-1", weekday: "1", block: "F", location: "D1-23" }],
};

describe("registration-draft", () => {
  afterEach(() => {
    clearAssistantshipDraft(assistantshipDraftKey());
    clearAssistantshipDraft(assistantshipDraftKey("rec-1"));
    clearAssistantshipDraft(assistantshipDraftKey(undefined, "app-1"));
  });

  it("scopes draft keys by registration mode", () => {
    expect(assistantshipDraftKey()).toBe("marsys:assistantship-draft:new");
    expect(assistantshipDraftKey("rec-1")).toBe("marsys:assistantship-draft:edit-rec-1");
    expect(assistantshipDraftKey(undefined, "app-1")).toBe(
      "marsys:assistantship-draft:application-app-1",
    );
  });

  it("saves, reads, and clears a draft in sessionStorage", () => {
    const key = assistantshipDraftKey();
    expect(readAssistantshipDraft(key)).toBeNull();
    writeAssistantshipDraft(key, sampleDraft);
    expect(readAssistantshipDraft(key)).toEqual(sampleDraft);
    clearAssistantshipDraft(key);
    expect(readAssistantshipDraft(key)).toBeNull();
  });
});
