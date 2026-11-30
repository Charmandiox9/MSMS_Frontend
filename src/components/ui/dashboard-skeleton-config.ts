import type { PageSkeletonLayout } from "@/components/ui/PageSkeleton";

export type DashboardSkeletonConfig = {
  layout: PageSkeletonLayout;
  actionCount: number;
  filterCount?: number;
  filterColumnsClassName?: string;
  tableColumns?: 3 | 4 | 5 | 6 | 7;
  tableColumnsAtXl?: 3 | 4 | 5 | 6 | 7;
};

const DEFAULT_SKELETON: DashboardSkeletonConfig = {
  layout: "list",
  actionCount: 1,
};

export function getDashboardSkeletonConfig(pathname: string): DashboardSkeletonConfig {
  const segments = pathname.split("/").filter(Boolean);
  const dashboardIndex = segments.lastIndexOf("dashboard");
  const route = segments[dashboardIndex + 1];
  const childRoute = segments[dashboardIndex + 2];

  if (!route) return { layout: "dashboard", actionCount: 0 };
  if (route === "assistantships") return { layout: "assistantships", actionCount: 2 };
  if (route === "assistantship-history") return { layout: "table", actionCount: 1, filterCount: 3 };
  if (route === "justifications" && childRoute === "management") {
    return { layout: "justificationHistory", actionCount: 0 };
  }
  if (route === "justifications") return { layout: "cards", actionCount: 1 };
  if (route === "settings") return { layout: "settings", actionCount: 1 };
  if (route === "profile") return { layout: "profile", actionCount: 0 };
  if (route === "subjects") return { layout: "subjects", actionCount: 1 };
  if (route === "students") {
    return {
      layout: "table",
      actionCount: 2,
      filterCount: 6,
      filterColumnsClassName: "xl:grid-cols-3",
      tableColumns: 3,
    };
  }
  if (route === "teachers") {
    return {
      layout: "table",
      actionCount: 4,
      filterCount: 2,
      tableColumns: 3,
      tableColumnsAtXl: 4,
    };
  }
  if (route === "users") {
    return { layout: "table", actionCount: 1, filterCount: 2, tableColumns: 3 };
  }
  if (route === "charts") return { layout: "analytics", actionCount: 0 };
  if (route === "reports") {
    return {
      layout: "table",
      actionCount: 1,
      filterCount: 4,
      filterColumnsClassName: "md:grid-cols-4",
      tableColumns: 6,
    };
  }
  if (route === "projects" || route === "research" || route === "research-outputs") {
    return {
      layout: "repository",
      actionCount: route === "projects" || route === "research-outputs" ? 2 : 1,
      filterCount: route === "projects" ? 5 : route === "research-outputs" ? 6 : 4,
      filterColumnsClassName: route === "research-outputs" ? "xl:grid-cols-4" : "",
    };
  }
  if (route === "titulation") return { layout: "progress", actionCount: 1 };
  if (route === "privacy-requests") return { layout: "cards", actionCount: 0 };
  if (route === "careers" || route === "updates") return { layout: "cards", actionCount: 1 };
  if (route === "audit") {
    return { layout: "table", actionCount: 0, filterCount: 3, tableColumns: 5 };
  }
  if (route === "editorial") return { layout: "table", actionCount: 2, filterCount: 2, tableColumns: 4 };
  if (route === "academic-information") return { layout: "cards", actionCount: 0 };

  return DEFAULT_SKELETON;
}
