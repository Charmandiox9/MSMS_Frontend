"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import {
  CalendarDays,
  ClipboardCheck,
  PlusCircle,
  UserCheck,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import QuickActionCard from "@/components/dashboard/widgets/QuickActionCard";
import WidgetCard from "@/components/dashboard/widgets/WidgetCard";
import RoleDashboardStats from "@/components/dashboard/RoleDashboardStats";
import CoordinatorInboxWidget from "@/components/dashboard/CoordinatorInboxWidget";

export default function TeachingSupportCoordinatorDashboard() {
  const t = useTranslations("DashboardViews.teachingSupportCoordinator");

  return (
    <div className="space-y-8">
      <DashboardPageHeader title={t("title")} subtitle={t("subtitle")} />

      <RoleDashboardStats
        endpoint="/dashboard/teaching-support-coordinator"
        sectionLabels={{ attention: t("inboxTitle"), semester: t("metricsTitle") }}
        metrics={[
          {
            key: "assistantships",
            href: "/dashboard/assistantships",
            title: t("stats.assistantships"),
            description: t("stats.assistantshipsDesc"),
            icon: Users,
          },
          {
            key: "assistants",
            title: t("stats.assistants"),
            description: t("stats.assistantsDesc"),
            icon: Users,
          },
          {
            key: "unreadInbox",
            group: "attention",
            href: "/dashboard/justifications",
            title: t("stats.unreadInbox"),
            description: t("stats.unreadInboxDesc"),
            icon: ClipboardCheck,
          },
          {
            key: "pendingJustifications",
            group: "attention",
            href: "/dashboard/justifications",
            title: t("stats.justificationsPending"),
            description: t("stats.justificationsPendingDesc"),
            icon: ClipboardCheck,
          },
          {
            key: "activeSchedules",
            title: t("stats.schedules"),
            description: t("stats.schedulesDesc"),
            icon: CalendarDays,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <WidgetCard title={t("actionsTitle")} subtitle={t("actionsSubtitle")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <QuickActionCard
                title={t("actions.createJustification")}
                description={t("actions.createJustificationDesc")}
                href="/dashboard/justifications"
                icon={PlusCircle}
              />
              <QuickActionCard
                title={t("actions.assistants")}
                description={t("actions.assistantsDesc")}
                href="/dashboard/assistantships"
                icon={UserCheck}
              />
            </div>
          </WidgetCard>
        </div>

        <div>
          <WidgetCard title={t("tasksTitle")} subtitle={t("tasksSubtitle")}>
            <CoordinatorInboxWidget />
          </WidgetCard>
        </div>
      </div>
    </div>
  );
}
