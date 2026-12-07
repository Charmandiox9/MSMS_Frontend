"use client";

import Button from "@/components/ui/Button";
import { useState, type ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Download } from "lucide-react";
import FileDropzone from "@/components/ui/FileDropzone";
import FormModal from "@/components/ui/FormModal";
import { downloadCsv } from "@/lib/csv";

export interface AcademicCsvTemplate {
  fileName: string;
  content: string;
}

interface AcademicCsvImportDialogProps<TResult> {
  title: string;
  description: string;
  format: string;
  instructions?: ReactNode;
  context?: ReactNode;
  template: AcademicCsvTemplate;
  fileLabel: string;
  templateLabel: string;
  downloadLabel: string;
  cancelLabel: string;
  submitLabel: string;
  submittingLabel: string;
  closeLabel: string;
  fileSizeError: string;
  fileTypeError: string;
  importError: string;
  maxFileSizeBytes: number;
  maxWorkbookFileSizeBytes?: number;
  canImport?: boolean;
  onClose: () => void;
  onImport: (csv: string) => Promise<TResult>;
  onImportWorkbook?: (fileBase64: string) => Promise<TResult>;
  onImported: (result: TResult) => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("FILE_READ_FAILED"));
        return;
      }
      const separator = reader.result.indexOf(",");
      if (separator < 0) {
        reject(new Error("FILE_READ_FAILED"));
        return;
      }
      resolve(reader.result.slice(separator + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("FILE_READ_FAILED"));
    reader.readAsDataURL(file);
  });
}

export default function AcademicCsvImportDialog<TResult>({
  title,
  description,
  format,
  instructions,
  context,
  template,
  fileLabel,
  templateLabel,
  downloadLabel,
  cancelLabel,
  submitLabel,
  submittingLabel,
  closeLabel,
  fileSizeError,
  fileTypeError,
  importError,
  maxFileSizeBytes,
  maxWorkbookFileSizeBytes = 12_000_000,
  canImport = true,
  onClose,
  onImport,
  onImportWorkbook,
  onImported,
}: AcademicCsvImportDialogProps<TResult>) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formatText = useTranslations("FileDropzone");
  const formatter = useFormatter();
  const maxFileSizeMb = formatter.number(maxFileSizeBytes / 1_000_000, {
    maximumFractionDigits: 1,
  });
  const maxWorkbookSizeMb = formatter.number(
    maxWorkbookFileSizeBytes / 1_000_000,
    { maximumFractionDigits: 1 },
  );

  const isWorkbook = (selectedFile: File) =>
    selectedFile.name.toLocaleLowerCase().endsWith(".xlsx");
  const isCsv = (selectedFile: File) =>
    selectedFile.name.toLocaleLowerCase().endsWith(".csv");
  const selectedFileSizeLimit = (selectedFile: File) =>
    isWorkbook(selectedFile) ? maxWorkbookFileSizeBytes : maxFileSizeBytes;

  const selectFile = (selectedFile: File | undefined) => {
    setFile(selectedFile ?? null);
    if (
      selectedFile &&
      !isCsv(selectedFile) &&
      !(isWorkbook(selectedFile) && onImportWorkbook)
    ) {
      setError(fileTypeError);
      return;
    }
    if (
      selectedFile &&
      selectedFile.size > selectedFileSizeLimit(selectedFile)
    ) {
      setError(fileSizeError);
      return;
    }
    setError(null);
  };

  const submit = async () => {
    if (!file || !canImport || submitting) return;
    if (!isCsv(file) && !(isWorkbook(file) && onImportWorkbook)) {
      setError(fileTypeError);
      return;
    }
    if (file.size > selectedFileSizeLimit(file)) {
      setError(fileSizeError);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      let result: TResult;
      if (isWorkbook(file)) {
        if (!onImportWorkbook) {
          setError(fileTypeError);
          return;
        }
        result = await onImportWorkbook(await readFileAsBase64(file));
      } else {
        result = await onImport(await file.text());
      }
      onImported(result);
    } catch {
      setError(importError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      isOpen
      title={title}
      description={description}
      eyebrow={formatText("importTypes")}
      size="2xl"
      closeLabel={closeLabel}
      onClose={() => {
        if (!submitting) onClose();
      }}
      closeOnEscape={!submitting}
      closeOnBackdropClick={!submitting}
      footer={
        <>
          <Button
            type="button"
            disabled={submitting}
            data-modal-dismiss
            onClick={onClose}
            variant="tertiary"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            disabled={!file || !canImport || submitting || Boolean(error)}
            onClick={() => void submit()}
          >
            {submitting ? submittingLabel : submitLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {context}
        {instructions && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {instructions}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <section className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {templateLabel}
            </h2>
            <code className="mt-2 block overflow-x-auto rounded-xl bg-muted p-3 text-xs text-foreground">
              {format}
            </code>
          </div>
          <Button
            type="button"
            disabled={submitting}
            onClick={() => downloadCsv(template.fileName, template.content)}
            variant="secondary"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {downloadLabel}
          </Button>
        </section>
        <p className="text-sm text-muted-foreground">
          {onImportWorkbook
            ? formatText("acceptedCsvOrXlsx", {
                csvMaxFileSize: maxFileSizeMb,
                xlsxMaxFileSize: maxWorkbookSizeMb,
              })
            : formatText("acceptedCsv", { maxFileSize: maxFileSizeMb })}
        </p>
        <FileDropzone
          disabled={submitting || !canImport}
          onFileDrop={selectFile}
        >
          <label className="block text-sm font-semibold text-foreground">
            {fileLabel}
            <input
              type="file"
              accept={
                onImportWorkbook
                  ? ".csv,text/csv,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  : ".csv,text/csv"
              }
              disabled={submitting || !canImport}
              onChange={(event) => selectFile(event.target.files?.[0])}
              className="mt-2 block min-h-11 w-full rounded-xl border border-border bg-background p-2 text-sm text-foreground file:mr-3 file:min-h-8 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:font-semibold file:text-primary disabled:opacity-60"
            />
            {file && (
              <span className="mt-2 block text-xs font-normal text-muted-foreground">
                {file.name} · {(file.size / 1024).toLocaleString()} KB
              </span>
            )}
          </label>
        </FileDropzone>
      </div>
    </FormModal>
  );
}
