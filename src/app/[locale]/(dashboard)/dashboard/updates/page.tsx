import { getTranslations } from "next-intl/server";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { buttonStyles } from "@/components/ui/button-styles";
import { Link } from "@/i18n/routing";
import { editorialTopics } from "@/features/editorial/presentation";
import UpdatesList from "./UpdatesList";

export default async function UpdatesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; topic?: string | string[] }>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("Editorial"),
  ]);
  const kind = params.tab === "guides" ? "GUIDE" : "NEWS";
  const topic = editorialTopics.find((value) => value === params.topic);
  return (
    <div className="space-y-6">
      <DashboardPageHeader title={t("title")} subtitle={t("description")} />
      <nav aria-label={t("title")} className="flex flex-wrap gap-2">
        <Link
          href="/dashboard/updates"
          aria-current={kind === "NEWS" ? "page" : undefined}
          className={buttonStyles(kind === "NEWS" ? "primary" : "secondary")}
        >
          {t("news")}
        </Link>
        <Link
          href="/dashboard/updates?tab=guides"
          aria-current={kind === "GUIDE" ? "page" : undefined}
          className={buttonStyles(kind === "GUIDE" ? "primary" : "secondary")}
        >
          {t("guides")}
        </Link>
      </nav>
      <UpdatesList
        key={`${kind}:${topic ?? ""}`}
        kind={kind}
        initialTopic={topic}
      />
    </div>
  );
}
