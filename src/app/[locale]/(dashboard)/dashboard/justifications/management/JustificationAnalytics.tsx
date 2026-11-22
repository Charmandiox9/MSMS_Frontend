import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export function MetricCard({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: "default" | "warning" | "success" | "destructive";
}) {
  const toneClasses = {
    default: "bg-primary/10 text-primary",
    warning: "bg-warning-surface text-warning",
    success: "bg-success-surface text-success",
    destructive: "bg-danger-surface text-danger",
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
      <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-2xl ${toneClasses[tone]}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-black text-foreground">{value}</p>
    </div>
  );
}

export function AnalyticsList({
  title,
  items,
  icon: Icon,
}: {
  title: string;
  items: [string, number][];
  icon: LucideIcon;
}) {
  const t = useTranslations("JustificationsManagementPage.history");
  const max = items[0]?.[1] ?? 1;

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <h2 className="font-bold text-foreground">{title}</h2>
      </div>
      <div className="mt-4 space-y-3.5">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noData")}</p>
        ) : (
          items.map(([label, value]) => (
            <div key={label}>
              <div className="flex justify-between gap-3 text-xs">
                <span className="truncate text-muted-foreground">{label}</span>
                <span className="font-bold text-foreground">{value}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(8, (value / max) * 100)}%` }} />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
