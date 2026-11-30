import { type ReactNode } from 'react';

export interface DashboardPageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  badge?: ReactNode;
}

export default function DashboardPageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
  badge,
}: DashboardPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 grow basis-full lg:basis-md">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-widest text-primary wrap-anywhere">
            {eyebrow}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 text-3xl leading-tight font-black tracking-tight text-foreground wrap-anywhere">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="mt-2 max-w-prose text-base leading-relaxed text-muted-foreground wrap-anywhere">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="ms-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}
