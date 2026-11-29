"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { apiFetch } from "@/lib/api";

type Mode = "preview" | "download";

export default function EvidenceActions({
  id,
  contentType,
}: {
  id: string;
  contentType: string;
}) {
  const t = useTranslations("JustificationsPage");
  const [pending, setPending] = useState<Mode>();
  const canPreview = ["application/pdf", "image/jpeg", "image/png"].includes(
    contentType,
  );

  async function accessEvidence(mode: Mode) {
    const preview = mode === "preview";
    const tab = preview ? window.open("about:blank", "_blank") : null;
    if (preview && !tab) {
      toast.error(t("errors.evidencePopup"));
      return;
    }
    if (tab) tab.opener = null;
    setPending(mode);
    try {
      const { downloadUrl } = await apiFetch<{ downloadUrl: string }>(
        `/justifications/${encodeURIComponent(id)}/evidence-url${preview ? "?mode=preview" : ""}`,
        { cache: "no-store" },
      );
      if (typeof downloadUrl !== "string" || !downloadUrl.trim()) {
        throw new Error("Missing evidence URL");
      }
      const url = new URL(downloadUrl, window.location.href);
      if (!["https:", "http:"].includes(url.protocol)) {
        throw new Error("Invalid evidence URL");
      }
      if (tab) {
        if (tab.closed) return;
        tab.location.replace(url.href);
      } else {
        const link = document.createElement("a");
        link.href = url.href;
        link.rel = "noreferrer";
        link.download = "";
        link.className = "sr-only";
        document.body.append(link);
        link.click();
        link.remove();
      }
      toast.success(t(preview ? "detail.previewOpened" : "detail.downloadStarted"));
    } catch {
      tab?.close();
      toast.error(t(preview ? "errors.evidence" : "errors.evidenceDownload"));
    } finally {
      setPending(undefined);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {canPreview && (
        <Button
          type="button"
          variant="secondary"
          disabled={Boolean(pending)}
          loading={pending === "preview"}
          onClick={() => void accessEvidence("preview")}
        >
          <ExternalLink aria-hidden="true" />
          {t("detail.previewEvidence")}
          <span className="sr-only">{t("detail.opensNewTab")}</span>
        </Button>
      )}
      <Button
        type="button"
        variant="secondary"
        disabled={Boolean(pending)}
        loading={pending === "download"}
        onClick={() => void accessEvidence("download")}
      >
        <Download aria-hidden="true" />
        {t("detail.downloadEvidence")}
      </Button>
    </div>
  );
}
