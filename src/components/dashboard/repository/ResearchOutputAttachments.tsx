"use client";

import { Download, LoaderCircle, Trash2, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import { SkeletonStatus } from "@/components/ui/LoadingSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import { apiFetch, apiFetchFile } from "@/lib/api";
import { downloadBlob } from "@/lib/download";
import type { ResearchOutputAttachment } from "@/types/research-output";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const PDF_MIME = "application/pdf";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const DOWNLOAD_MIME = "application/octet-stream";

type FileError = "emptyFile" | "typeError" | "sizeError";

function isResearchOutputAttachment(
  value: unknown,
): value is ResearchOutputAttachment {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.originalName === "string" &&
    (record.contentType === PDF_MIME || record.contentType === DOCX_MIME) &&
    typeof record.size === "number" &&
    Number.isSafeInteger(record.size) &&
    record.size >= 0 &&
    typeof record.createdAt === "string"
  );
}

function parseAttachments(value: unknown): ResearchOutputAttachment[] {
  if (!Array.isArray(value) || !value.every(isResearchOutputAttachment))
    throw new Error("Invalid research output attachment response");
  return value;
}

function validateFile(file: File): FileError | null {
  if (file.size === 0) return "emptyFile";
  if (file.size > MAX_FILE_SIZE_BYTES) return "sizeError";
  const extension = file.name.toLowerCase().split(".").pop();
  if (
    (extension === "pdf" && file.type === PDF_MIME) ||
    (extension === "docx" && file.type === DOCX_MIME)
  )
    return null;
  return "typeError";
}

function formatFileSize(size: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilobyte",
    unitDisplay: "short",
    maximumFractionDigits: 0,
  }).format(Math.ceil(size / 1024));
}

function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

export default function ResearchOutputAttachments({
  outputId,
}: {
  outputId: string;
}) {
  const t = useTranslations("AcademicRepository.outputs.attachments");
  const locale = useLocale();
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<ResearchOutputAttachment[]>(
    [],
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectionError, setSelectionError] = useState<FileError | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadedOutputId, setLoadedOutputId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void apiFetch<unknown>(
      `/academic/research-outputs/${encodeURIComponent(outputId)}/attachments`,
      { cache: "no-store", signal: controller.signal },
    )
      .then(parseAttachments)
      .then((result) => {
        setAttachments(result);
        setLoadError(false);
        setLoadedOutputId(outputId);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadError(true);
          setLoadedOutputId(outputId);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [outputId, reloadKey]);

  function selectFile(file: File | null) {
    setSelectedFile(file);
    setSelectionError(file ? validateFile(file) : null);
    setUploadError(false);
    setUploadSuccess(false);
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile || selectionError || uploading) return;
    setUploading(true);
    setUploadError(false);
    setUploadSuccess(false);
    const formData = new FormData();
    formData.append("file", selectedFile, selectedFile.name);
    try {
      const attachment = await apiFetch<unknown>(
        `/academic/research-outputs/${encodeURIComponent(outputId)}/attachments`,
        { method: "POST", body: formData },
      );
      if (!isResearchOutputAttachment(attachment)) throw new Error();
      setAttachments((current) => [attachment, ...current]);
      setSelectedFile(null);
      setSelectionError(null);
      if (inputRef.current) inputRef.current.value = "";
      setUploadSuccess(true);
    } catch {
      setUploadError(true);
    } finally {
      setUploading(false);
    }
  }

  async function download(attachment: ResearchOutputAttachment) {
    setDownloadingId(attachment.id);
    setDownloadError(false);
    try {
      const file = await apiFetchFile(
        `/academic/research-outputs/${encodeURIComponent(outputId)}/attachments/${encodeURIComponent(attachment.id)}/file`,
        DOWNLOAD_MIME,
      );
      downloadBlob(attachment.originalName, file);
    } catch {
      setDownloadError(true);
    } finally {
      setDownloadingId(null);
    }
  }

  async function remove(attachmentId: string) {
    if (removingId) return;
    setRemovingId(attachmentId);
    setRemoveError(false);
    try {
      await apiFetch(
        `/academic/research-outputs/${encodeURIComponent(outputId)}/attachments/${encodeURIComponent(attachmentId)}`,
        { method: "DELETE" },
      );
      setAttachments((current) =>
        current.filter((attachment) => attachment.id !== attachmentId),
      );
      setConfirmingId(null);
    } catch {
      setRemoveError(true);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="space-y-3" aria-labelledby={`${inputId}-heading`}>
      <h2 id={`${inputId}-heading`} className="text-sm font-bold text-primary">
        {t("title")}
      </h2>
      <form className="space-y-3" onSubmit={upload}>
        <div className="space-y-1.5">
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-foreground"
          >
            {t("fileLabel")}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={`.pdf,.docx,${PDF_MIME},${DOCX_MIME}`}
            disabled={uploading}
            aria-describedby={selectionError ? `${helpId} ${errorId}` : helpId}
            onChange={(event) =>
              selectFile(event.currentTarget.files?.[0] ?? null)
            }
            className="block min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:min-h-8 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:font-semibold file:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60"
          />
          <p
            id={helpId}
            className="text-xs leading-relaxed text-muted-foreground"
          >
            {t("description")}
          </p>
          {selectionError && (
            <p id={errorId} role="alert" className="text-sm text-danger">
              {t(selectionError)}
            </p>
          )}
          {selectedFile && !selectionError && (
            <p className="text-xs text-muted-foreground">
              {t("selected", {
                name: selectedFile.name,
                size: formatFileSize(selectedFile.size, locale),
              })}
            </p>
          )}
        </div>
        <Button
          type="submit"
          variant="secondary"
          disabled={!selectedFile || selectionError !== null || uploading}
          loading={uploading}
        >
          {!uploading && <Upload aria-hidden="true" />}
          {t(uploading ? "uploading" : "upload")}
        </Button>
      </form>
      {uploadError && (
        <p role="alert" className="text-sm text-danger">
          {t("uploadError")}
        </p>
      )}
      {uploadSuccess && (
        <p role="status" className="text-sm text-success">
          {t("uploadSuccess")}
        </p>
      )}
      {downloadError && (
        <p role="alert" className="text-sm text-danger">
          {t("downloadError")}
        </p>
      )}
      {removeError && (
        <p role="alert" className="text-sm text-danger">
          {t("removeError")}
        </p>
      )}
      {loading || loadedOutputId !== outputId ? (
        <SkeletonStatus label={t("loading")}>
          <div className="space-y-2 rounded-xl border border-border bg-card p-3">
            <Skeleton className="h-4 w-2/3 max-w-full" />
            <Skeleton className="h-3 w-1/3 max-w-full" />
          </div>
        </SkeletonStatus>
      ) : loadError ? (
        <div className="space-y-2" role="alert">
          <p className="text-sm text-danger">{t("loadError")}</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setLoading(true);
              setLoadError(false);
              setReloadKey((current) => current + 1);
            }}
          >
            {t("retry")}
          </Button>
        </div>
      ) : attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {attachments.map((attachment) => {
            const downloading = downloadingId === attachment.id;
            const removing = removingId === attachment.id;
            const confirming = confirmingId === attachment.id;
            return (
              <li
                key={attachment.id}
                className="flex min-h-14 flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-foreground">
                    {attachment.originalName}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("details", {
                      size: formatFileSize(attachment.size, locale),
                      date: formatDate(attachment.createdAt, locale),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={downloadingId !== null || removingId !== null}
                    aria-busy={downloading}
                    onClick={() => void download(attachment)}
                  >
                    {downloading ? (
                      <LoaderCircle
                        className="motion-safe:animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Download aria-hidden="true" />
                    )}
                    {t(downloading ? "downloading" : "download")}
                  </Button>
                  {confirming ? (
                    <>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={removing}
                        onClick={() => setConfirmingId(null)}
                      >
                        {t("cancelRemove")}
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        loading={removing}
                        aria-label={t("confirmRemoveLabel", {
                          name: attachment.originalName,
                        })}
                        onClick={() => void remove(attachment.id)}
                      >
                        {!removing && <Trash2 aria-hidden="true" />}
                        {t(removing ? "removing" : "confirmRemove")}
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="danger"
                      disabled={removingId !== null || downloadingId !== null}
                      aria-label={t("removeLabel", {
                        name: attachment.originalName,
                      })}
                      onClick={() => setConfirmingId(attachment.id)}
                    >
                      <Trash2 aria-hidden="true" />
                      {t("remove")}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
