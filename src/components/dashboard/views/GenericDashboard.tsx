'use client';

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { LayoutDashboard } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function GenericDashboard() {
  const t = useTranslations('Dashboard');

  return (
    <div className="space-y-6">
      <DashboardPageHeader title={t('title')} subtitle={t('subtitle')} />

      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <LayoutDashboard className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-foreground">{t('welcome')}</h2>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">{t('welcomeDesc')}</p>
      </div>
    </div>
  );
}
