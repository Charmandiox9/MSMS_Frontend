import { describe, expect, it } from "vitest";
import { formatJustificationDate } from "./justification-date";

describe("formatJustificationDate", () => {
  it("formats the absence date in the selected locale without shifting the day", () => {
    const value = "2026-09-15T00:00:00.000Z";

    expect(formatJustificationDate(value, "en")).toContain("Tue");
    expect(formatJustificationDate(value, "es").toLocaleLowerCase("es")).toContain("mar");
  });

  it("returns the original value when the date cannot be formatted", () => {
    expect(formatJustificationDate("not-a-date", "es")).toBe("not-a-date");
  });
});
