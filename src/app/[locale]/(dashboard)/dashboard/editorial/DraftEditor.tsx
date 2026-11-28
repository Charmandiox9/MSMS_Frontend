"use client";

import { useDeferredValue, useState, type FormEvent } from "react";
import type { ApolloClient } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Modal from "@/components/ui/Modal";
import {
  ARCHIVE,
  EDITORIAL_ROLES,
  ENTRY,
  HIGHLIGHT,
  MANAGED,
  PUBLISH,
  SAVE,
} from "@/features/editorial/graphql";
import {
  matchesEditorialAudience,
  roleHeaders,
} from "@/features/editorial/presentation";
import type {
  EditorialManagedEntry,
  EditorialRevisionView,
} from "@/features/editorial/schema-types";
import EditorialDraftFields from "./EditorialDraftFields";
import EditorialPreview from "./EditorialPreview";

const blank: EditorialRevisionView = {
  number: 1,
  topic: null,
  titleEs: "",
  summaryEs: "",
  bodyEs: "",
  titleEn: null,
  summaryEn: null,
  bodyEn: null,
  destination: null,
  guideId: null,
  files: [],
  roleCodes: [],
};

type Action = "save" | "publish" | "archive" | "highlight" | "reload";
type ConfirmationAction = Extract<Action, "archive" | "reload">;

export default function DraftEditor({
  initial,
  client,
  role,
  reload,
}: {
  initial: EditorialManagedEntry;
  client: ApolloClient;
  role: string;
  reload: () => Promise<EditorialManagedEntry | undefined>;
}) {
  const t = useTranslations("Editorial");
  const nav = useTranslations("DashboardNav");
  const [entry, setEntry] = useState(initial);
  const [revision, setRevision] = useState(
    initial.draft ?? initial.published ?? blank,
  );
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewLanguage, setPreviewLanguage] = useState<"es" | "en">("es");
  const [previewRole, setPreviewRole] = useState(role);
  const [restricted, setRestricted] = useState(
    () => !!(initial.draft ?? initial.published)?.roleCodes.length,
  );
  const [confirmation, setConfirmation] =
    useState<ConfirmationAction | null>(null);
  const [guideSearch, setGuideSearch] = useState("");
  const [performingAction, setPerformingAction] = useState<Action | null>(null);
  const search = useDeferredValue(guideSearch.trim());
  const context = { headers: roleHeaders(role) };
  const roles = useQuery(EDITORIAL_ROLES, {
    client,
    context,
    fetchPolicy: "no-cache",
  });
  const roleOptions = (roles.data?.editorialRoleOptions ?? []).map(
    (option) => ({
      ...option,
      name: nav.has(`roles.${option.code}`)
        ? nav(`roles.${option.code}`)
        : option.name,
    }),
  );
  const guideQuery = useQuery(MANAGED, {
    client,
    context,
    fetchPolicy: "no-cache",
    skip: entry.kind !== "NEWS" || preview,
    variables: {
      filters: {
        kind: "GUIDE",
        publishedOnly: true,
        search: search || undefined,
        pageSize: 30,
      },
    },
  });
  const guides = guideQuery.data?.editorialManagedEntries.items ?? [];
  const previewGuide = useQuery(ENTRY, {
    client,
    context,
    fetchPolicy: "no-cache",
    skip: !preview || !revision.guideId,
    variables: { id: revision.guideId ?? "" },
  }).data?.editorialManagedEntry;
  const visibleGuide = Boolean(
    previewGuide?.status === "PUBLISHED" &&
      previewGuide.published &&
      matchesEditorialAudience(previewGuide.published.roleCodes, previewRole),
  );
  const visiblePreview =
    (!restricted || revision.roleCodes.length > 0) &&
    matchesEditorialAudience(revision.roleCodes, previewRole);
  const disabled = busy || uploading;
  const showCaptionsWarning = revision.files.some(
    (video) =>
      video.kind === "VIDEO" &&
      !revision.files.some(
        (caption) =>
          caption.kind === "CAPTIONS" &&
          caption.status === "READY" &&
          caption.videoId === video.id &&
          caption.language === video.language,
      ),
  );

  function update(changes: Partial<EditorialRevisionView>) {
    setRevision((current) => ({ ...current, ...changes }));
    setDirty(true);
  }

  async function perform(action: Action) {
    if (action === "save" && restricted && !revision.roleCodes.length) {
      toast.error(t("audience.choose"));
      return;
    }
    setBusy(true);
    setPerformingAction(action);
    const input = { id: entry.id, version: entry.version };
    const operation = (async () => {
      if (action === "reload") return reload();
      if (action === "publish")
        return (
          await client.mutate({
            mutation: PUBLISH,
            variables: { input },
            context,
          })
        ).data?.publishEditorialEntry;
      if (action === "archive")
        return (
          await client.mutate({
            mutation: ARCHIVE,
            variables: { input },
            context,
          })
        ).data?.archiveEditorialEntry;
      if (action === "highlight")
        return (
          await client.mutate({
            mutation: HIGHLIGHT,
            variables: { input, featured: !entry.featured },
            context,
          })
        ).data?.setEditorialFeatured;
      const {
        topic,
        titleEs,
        summaryEs,
        bodyEs,
        titleEn,
        summaryEn,
        bodyEn,
        destination,
        guideId,
        files,
        roleCodes,
      } = revision;
      const draft = {
        ...input,
        topic,
        titleEs,
        summaryEs,
        bodyEs,
        titleEn,
        summaryEn,
        bodyEn,
        destination,
        guideId,
        roleCodes,
        fileIds: files.map((file) => file.id),
      };
      return (
        await client.mutate({
          mutation: SAVE,
          variables: { input: draft },
          context,
        })
      ).data?.saveEditorialDraft;
    })().then((result) => {
      if (!result) throw new Error("EDITORIAL_RESULT_MISSING");
      return result;
    });
    toast.promise(operation, {
      loading: t("admin.working"),
      success: t(`admin.result.${action}`),
      error: t("admin.actionError"),
    });
    try {
      const next = await operation;
      setEntry(next);
      setRevision(next.draft ?? next.published ?? blank);
      setRestricted(!!(next.draft ?? next.published)?.roleCodes.length);
      setDirty(false);
      setConfirmation(null);
    } catch {
      setConfirmation(null);
    } finally {
      setBusy(false);
      setPerformingAction(null);
    }
  }

  function submitDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!disabled && dirty) void perform("save");
  }

  const titleKey = preview
    ? "admin.preview"
    : entry.kind === "NEWS"
      ? "admin.editNews"
      : "admin.editGuide";
  const status = [
    t(`status.${entry.status}`),
    dirty ? t("admin.unsaved") : "",
    entry.draft && entry.status === "PUBLISHED"
      ? t("admin.pendingRevision")
      : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-5">
      <DashboardPageHeader
        title={t(titleKey)}
        subtitle={status}
        actions={
          <Button
            variant="secondary"
            disabled={disabled}
            aria-pressed={preview}
            onClick={() => setPreview((current) => !current)}
          >
            {t(preview ? "admin.returnToEdit" : "admin.preview")}
          </Button>
        }
      />
      {preview ? (
        <EditorialPreview
          entry={entry}
          revision={revision}
          roleOptions={roleOptions}
          previewLanguage={previewLanguage}
          previewRole={previewRole}
          visiblePreview={visiblePreview}
          visibleGuide={visibleGuide}
          rolesFailed={Boolean(roles.error)}
          onLanguageChange={setPreviewLanguage}
          onRoleChange={setPreviewRole}
        />
      ) : (
        <form onSubmit={submitDraft} className="space-y-5">
          <EditorialDraftFields
            entry={entry}
            role={role}
            revision={revision}
            roleOptions={roleOptions}
            restricted={restricted}
            disabled={disabled}
            rolesLoading={roles.loading}
            rolesFailed={Boolean(roles.error)}
            guideSearch={guideSearch}
            guides={guides}
            guideLoading={guideQuery.loading}
            guideFailed={Boolean(guideQuery.error)}
            onGuideSearchChange={setGuideSearch}
            onUpdate={update}
            onAudienceModeChange={(next) => {
              setRestricted(next);
              update({ roleCodes: [] });
            }}
            onFilesBusy={setUploading}
          />
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            {showCaptionsWarning && (
              <p
                id="editorial-captions-warning"
                className="basis-full rounded-lg border border-warning bg-warning-surface px-3 py-2 text-sm text-warning-foreground"
              >
                {t("admin.captionsWarning")}
              </p>
            )}
            <Button
              type="submit"
              disabled={disabled || !dirty}
              loading={performingAction === "save"}
            >
              {t("admin.save")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={
                disabled || dirty || (!entry.draft && entry.status !== "ARCHIVED")
              }
              loading={performingAction === "publish"}
              aria-describedby={
                showCaptionsWarning ? "editorial-captions-warning" : undefined
              }
              onClick={() => void perform("publish")}
            >
              {t(entry.status === "ARCHIVED" ? "admin.republish" : "admin.publish")}
            </Button>
            {entry.status === "PUBLISHED" && (
              <>
                {entry.kind === "NEWS" && (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={disabled || dirty}
                    loading={performingAction === "highlight"}
                    onClick={() => void perform("highlight")}
                  >
                    {t(entry.featured ? "admin.unhighlight" : "admin.highlight")}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="danger"
                  disabled={disabled || dirty || confirmation === "archive"}
                  onClick={() => setConfirmation("archive")}
                >
                  {t("admin.archive")}
                </Button>
              </>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={disabled}
              onClick={() => {
                if (dirty) setConfirmation("reload");
                else void perform("reload");
              }}
            >
              {t("admin.reload")}
            </Button>
          </div>
        </form>
      )}
      {confirmation && (
        <Modal
          isOpen
          onClose={() => setConfirmation(null)}
          size="sm"
          closeLabel={t("admin.cancel")}
          title={t(`admin.${confirmation}`)}
          description={t(
            confirmation === "archive"
              ? "admin.archiveConfirm"
              : "admin.reloadConfirm",
          )}
          footer={
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setConfirmation(null)}
              >
                {t("admin.cancel")}
              </Button>
              <Button
                type="button"
                variant="danger"
                loading={performingAction === confirmation}
                onClick={() => {
                  const action = confirmation;
                  setConfirmation(null);
                  void perform(action);
                }}
              >
                {t(
                  confirmation === "archive"
                    ? "admin.confirmArchive"
                    : "admin.reload",
                )}
              </Button>
            </>
          }
        >
          {null}
        </Modal>
      )}
    </div>
  );
}
