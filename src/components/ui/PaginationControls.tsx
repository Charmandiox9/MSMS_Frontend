'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import Button from './Button';

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  totalItems?: number;
  className?: string;
  summary?: ReactNode;
  variant?: 'default' | 'tableFooter';
  showSinglePage?: boolean;
}

export default function PaginationControls({
  page,
  totalPages,
  onPageChange,
  totalItems,
  className = '',
  summary,
  variant = 'default',
  showSinglePage = false,
}: PaginationControlsProps) {
  const t = useTranslations('Pagination');

  if (totalPages <= 1 && !showSinglePage) {
    return null;
  }

  const summaryContent = summary ?? (totalItems !== undefined
    ? t('summary', { page, totalPages, total: totalItems })
    : `${page} / ${totalPages}`);

  const tableFooter = variant === 'tableFooter';
  const Container = tableFooter ? 'footer' : 'div';
  const layout = tableFooter
    ? 'border-t border-border bg-muted/20 px-4 py-3'
    : 'items-center';

  return (
    <Container
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${layout} ${className}`}
    >
      <p className="text-xs font-medium text-muted-foreground">
        {summaryContent}
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="icon"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={t('previous')}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>

        <span className="min-w-8 px-2 text-center text-sm font-semibold text-foreground tabular-nums">
          {tableFooter ? page : `${page} / ${totalPages}`}
        </span>

        <Button
          variant="secondary"
          size="icon"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label={t('next')}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </Container>
  );
}
