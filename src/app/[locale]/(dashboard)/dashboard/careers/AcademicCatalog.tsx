"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { useState } from "react";
import { useTranslations } from "next-intl";
import CareersPage from "@/components/dashboard/CareersPage";
import FilterTabs from "@/components/ui/FilterTabs";
import DepartmentsPanel from "./DepartmentsPanel";

const SECTION_IDS = ["careers", "departments"] as const;

export default function AcademicCatalog() {
  const t = useTranslations("CareersPage");
  const [section, setSection] = useState<(typeof SECTION_IDS)[number]>("careers");

  return (
    <div className="space-y-6">
      <DashboardPageHeader title={t("title")} />
      <FilterTabs
        label={t("title")}
        options={SECTION_IDS.map((value) => ({ value, label: t(value) }))}
        value={section}
        onChange={setSection}
      />
      {section === "careers" ? <CareersPage /> : <DepartmentsPanel />}
    </div>
  );
}
