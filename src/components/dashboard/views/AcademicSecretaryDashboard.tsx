"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import {
  BookOpenCheck,
  ClipboardList,
  Building2,
  ClipboardCheck,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import QuickActionCard from "@/components/dashboard/widgets/QuickActionCard";
import WidgetCard from "@/components/dashboard/widgets/WidgetCard";
import RoleDashboardStats from "@/components/dashboard/RoleDashboardStats";

export default function AcademicSecretaryDashboard() {
  const t = useTranslations("DashboardViews.academicSecretary");

  return (
    <div className="space-y-8">
      <DashboardPageHeader title={t("title")} subtitle={t("subtitle")} />

      <RoleDashboardStats
        endpoint="/dashboard/academic-secretary"
        sectionLabels={{ semester: t("metricsTitle") }}
        metrics={[
          {
            key: "teachers",
            href: "/dashboard/teachers",
            title: t("stats.faculty"),
            description: t("stats.facultyDesc"),
            icon: Users,
          },
          {
            key: "activeCourses",
            href: "/dashboard/subjects",
            title: t("stats.courses"),
            description: t("stats.coursesDesc"),
            icon: BookOpenCheck,
          },
          {
            key: "activeSchedules",
            title: t("stats.schedules"),
            description: t("stats.schedulesDesc"),
            icon: ClipboardList,
          },
          {
            key: "pendingJustifications",
            group: "attention",
            href: "/dashboard/justifications/management",
            title: t("stats.pending"),
            description: t("stats.pendingDesc"),
            icon: ClipboardCheck,
          },
        ]}
      />

      <div className="grid gap-6">
        <WidgetCard title={t("actionsTitle")} subtitle={t("actionsSubtitle")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <QuickActionCard
              title={t("actions.academicInfo")}
              description={t("actions.academicInfoDesc")}
              href="/dashboard/careers"
              icon={Building2}
            />
            <QuickActionCard
              title={t("actions.records")}
              description={t("actions.recordsDesc")}
              href="/dashboard/students"
              icon={BookOpenCheck}
            />
          </div>
        </WidgetCard>
      </div>
    </div>
  );
}
