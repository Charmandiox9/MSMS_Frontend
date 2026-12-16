"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { createCsvRows, downloadCsv } from "@/lib/csv";
import { downloadBlob } from "@/lib/download";

type Sheet = {
  filename: string;
  headers: string[];
  rows: string[][];
};

export default function ApplicationExports({ disabled, getSheet }: {
  disabled: boolean;
  getSheet: () => Sheet | Promise<Sheet>;
}) {
  const t = useTranslations("AssistantshipApplications.report");
  const [busy, setBusy] = useState(false);

  async function download(format: "csv" | "xlsx") {
    if (busy || disabled) return;
    setBusy(true);
    const id = toast.loading(t("exporting"));
    try {
      const { filename, headers, rows } = await getSheet();
      if (!rows.length) throw new Error("Empty export");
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
    </div>
  );
}
