"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { Clock, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import RoleDashboardStats from "@/components/dashboard/RoleDashboardStats";

export default function PrivacyOfficerDashboard() {
  const t = useTranslations("DashboardViews.privacyOfficer");

  return (
    <div className="space-y-8">
      <DashboardPageHeader title={t("title")} subtitle={t("subtitle")} />

      <RoleDashboardStats
        endpoint="/dashboard/privacy-officer"
        sectionLabels={{ attention: t("metricsTitle") }}
        metrics={[
          {
            key: "pendingRequests",
            group: "attention",
            title: t("pending"),
            description: t("pendingDesc"),
            href: "/dashboard/privacy-requests",
            icon: ShieldCheck,
          },
          {
            key: "overdueRequests",
            group: "attention",
            title: t("overdue"),
            description: t("overdueDesc"),
            href: "/dashboard/privacy-requests",
            icon: Clock,
          },
        ]}
      />
    </div>
  );
}
