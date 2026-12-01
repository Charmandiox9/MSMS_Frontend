import { describe, expect, it } from "vitest";
import { getDashboardSkeletonConfig } from "./dashboard-skeleton-config";

describe("getDashboardSkeletonConfig", () => {
  it.each([
    ["/dashboard/assistantships", "assistantships"],
    ["/dashboard/justifications/management", "justificationHistory"],
    ["/dashboard/charts", "analytics"],
    ["/dashboard/settings", "settings"],
  ])("matches the %s page structure", (pathname, layout) => {
    expect(getDashboardSkeletonConfig(pathname).layout).toBe(layout);
  });

  it("supports localized paths and keeps the home fallback distinct", () => {
    expect(getDashboardSkeletonConfig("/en/dashboard/teachers")).toMatchObject({
      layout: "table",
      actionCount: 4,
      tableColumns: 3,
      tableColumnsAtXl: 4,
    });
    expect(getDashboardSkeletonConfig("/dashboard/research-outputs")).toMatchObject({
      layout: "repository",
      actionCount: 2,
      filterCount: 6,
    });
    expect(getDashboardSkeletonConfig("/dashboard").layout).toBe("dashboard");
  });
});
