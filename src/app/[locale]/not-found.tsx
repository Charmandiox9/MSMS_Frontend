"use client";

import { useTranslations } from "next-intl";
import NotFoundView from "@/components/ui/NotFoundView";

export default function NotFoundPage() {
  const t = useTranslations("NotFound");

  return (
    <NotFoundView
      code={t("title")}
      title={t("subtitle")}
      description={t("description")}
      goBack={t("goBack")}
      home={t("back")}
    />
  );
}
