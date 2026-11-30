import { Expand, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import Button from "@/components/ui/Button";

export function SummaryCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone: "cyan" | "amber" | "green";
}) {
  const toneClasses = {
    cyan: "bg-info-surface text-info",
    amber: "bg-warning-surface text-warning",
    green: "bg-success-surface text-success",
  };

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
      <div
        className={`mb-4 flex h-10 w-10 items-center justify-center rounded-2xl ${toneClasses[tone]}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-black text-foreground">{value}</p>
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  children,
  footer,
  expandLabel,
  onExpand,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  expandLabel?: string;
  onExpand?: () => void;
}) {
  return (
    <section
      className="flex min-h-96 flex-col rounded-2xl border border-border bg-card p-4 shadow-sm md:p-6"
    >
      <div className="mb-5 flex shrink-0 items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        {onExpand && (
          <Button variant="secondary" size="icon" onClick={onExpand} aria-label={expandLabel}>
            <Expand aria-hidden="true" />
          </Button>
        )}
      </div>
      <div
        data-lenis-prevent
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1"
      >
        {children}
      </div>
      {footer && (
        <div className="mt-4 shrink-0 border-t border-border pt-4">
          {footer}
        </div>
      )}
    </section>
  );
}
