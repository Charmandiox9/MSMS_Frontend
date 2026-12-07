"use client";

import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import {
  downloadChartImage,
  type ChartImageFormat,
  type ChartLegendItem,
} from "@/lib/chart-export";

type DownloadableChartPanelProps = {
  title: string;
  empty?: string;
  children?: ReactNode;
  className?: string;
  legend?: ChartLegendItem[];
  buildExportSvg?: (panel: HTMLElement) => SVGSVGElement | undefined;
};

export default function DownloadableChartPanel({
  title,
  empty,
  children,
  className = "",
  legend,
  buildExportSvg,
}: DownloadableChartPanelProps) {
  const t = useTranslations("ChartsPage");
  const panelRef = useRef<HTMLElement>(null);
  const [exporting, setExporting] = useState<ChartImageFormat | null>(null);

  const exportChart = async (format: ChartImageFormat) => {
    const panel = panelRef.current;
    if (!panel || exporting) return;

    const source =
      buildExportSvg?.(panel) ??
      panel.querySelector<SVGSVGElement>("svg.recharts-surface") ??
      undefined;
    if (!source) {
      toast.error(t("downloadError"));
      return;
    }

    setExporting(format);
    try {
      const panelStyles = window.getComputedStyle(panel);
      const heading = panel.querySelector("h2");
      const headingStyles = heading
        ? window.getComputedStyle(heading)
        : panelStyles;
      await downloadChartImage(source, {
        title,
        format,
        backgroundColor: panelStyles.backgroundColor,
        foregroundColor: headingStyles.color,
        fontFamily: headingStyles.fontFamily,
        fontSize: headingStyles.fontSize,
        fontWeight: headingStyles.fontWeight,
        legend,
      });
      toast.success(
        t("downloadSuccess", {
          format: t(format === "png" ? "highResolutionPng" : "vectorSvg"),
        }),
      );
    } catch {
      toast.error(t("downloadError"));
    } finally {
      setExporting(null);
    }
  };

  return (
    <section
      ref={panelRef}
      className={`min-w-0 rounded-2xl border border-border bg-card p-5 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 flex-1 text-base font-bold">{title}</h2>
        {!empty && children && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              aria-label={t("downloadPng", { title })}
              title={t("downloadPng", { title })}
              loading={exporting === "png"}
              disabled={exporting !== null}
              onClick={() => void exportChart("png")}
            >
              {exporting !== "png" && (
                <Download aria-hidden="true" className="size-4" />
              )}
              {t("highResolutionPng")}
            </Button>
            <Button
              variant="tertiary"
              aria-label={t("downloadSvg", { title })}
              title={t("downloadSvg", { title })}
              loading={exporting === "svg"}
              disabled={exporting !== null}
              onClick={() => void exportChart("svg")}
            >
              {exporting !== "svg" && (
                <Download aria-hidden="true" className="size-4" />
              )}
              {t("vectorSvg")}
            </Button>
          </div>
        )}
      </div>
      {empty ? (
        <p className="mt-5 text-sm text-muted-foreground">{empty}</p>
      ) : (
        children
      )}
    </section>
  );
}
