"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { printReport } from "../print-application-report";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { createCsvRows, downloadCsv } from "@/lib/csv";
import { downloadBlob } from "@/lib/download";

type Sheet = {
  filename: string;
  headers: string[];
  rows: string[][];
};

export default function ApplicationExports({ disabled, getSheet, print }: {
  print?: { title: string; context: string };
  disabled: boolean;
  getSheet: () => Sheet | Promise<Sheet>;
}) {
  const t = useTranslations("AssistantshipApplications.report");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);

  async function download(format: "csv" | "xlsx" | "pdf") {
    if (busy || disabled) return;
    setBusy(true);
    const id = toast.loading(t("exporting"));
    let tab: Window | null = null;
    try {
      if (format === "pdf") {
        // Open from the click before fetching the remaining pages.
        tab = window.open("about:blank", "_blank");
        if (!tab || !print) {
          toast.error(t("printError"), { id });
          return;
        }
        tab.opener = null;
        tab.document.body.textContent = t("exporting");
      }
      const { filename, headers, rows } = await getSheet();
      if (!rows.length) throw new Error("Empty export");
      if (tab && print) {
        const opened = printReport(tab, { ...print, locale, headers, rows });
        if (opened) toast.success(t("printReady"), { id });
        else toast.error(t("printError"), { id });
        return;
      }
      if (format === "csv") {
        downloadCsv(filename + ".csv", createCsvRows(headers, rows));
      } else {
        const { default: writeExcelFile } = await import("write-excel-file/browser");
        const blob = await writeExcelFile([
          headers.map(value => ({ value, fontWeight: "bold" as const })),
          ...rows.map(row => row.map(value => ({ type: String, value }))),
        ], { columns: headers.map(header => ({ width: Math.max(23, header.length + 4) })) }).toBlob();
        downloadBlob(filename + ".xlsx", blob);
      }
      toast.success(t("exported"), { id });
    } catch {
      tab?.close();
      toast.error(t("exportError"), { id });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" disabled={disabled || busy} onClick={() => void download("csv")}>
        <Download aria-hidden="true" /> {t("exportCsv")}
      </Button>
      <Button variant="secondary" disabled={disabled || busy} onClick={() => void download("xlsx")}>
        <Download aria-hidden="true" /> {t("exportExcel")}
      </Button>
      {print && (
        <Button variant="secondary" disabled={disabled || busy} onClick={() => void download("pdf")}>
          <Printer aria-hidden="true" /> {t("printPdf")}
        </Button>
      )}
    </div>
  );
}
