"use client";

import Button from "@/components/ui/Button";
import EmailInput from "@/components/ui/EmailInput";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  LoaderCircle,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import FormModal from "@/components/ui/FormModal";
import { CardsSkeleton } from "@/components/ui/LoadingSkeletons";

export type UserRole = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
};

type PreloadedUser = {
  id: string;
  email: string;
  createdAt: string;
  roles: UserRole[];
};

type PreloadedUsersResponse = { items: PreloadedUser[] };

type PreloadedUsersPanelProps = { roles: UserRole[] };

function fetchPreloads() {
  return apiFetch<PreloadedUsersResponse>("/users/preloads");
}

export default function PreloadedUsersPanel({
  roles,
}: PreloadedUsersPanelProps) {
  const t = useTranslations("UsersPage");
  const locale = useLocale();
  const [preloads, setPreloads] = useState<PreloadedUser[]>([]);
  const [email, setEmail] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formRevision, setFormRevision] = useState(0);

  const loadPreloads = useCallback(async () => {
    try {
      const result = await fetchPreloads();
      setPreloads(result.items);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : t("preloads.loadError"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    void fetchPreloads()
      .then((result) => {
        if (!active) return;
        setPreloads(result.items);
        setError("");
      })
      .catch((cause: unknown) => {
        if (active)
          setError(
            cause instanceof Error ? cause.message : t("preloads.loadError"),
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const resetForm = () => {
    setEmail("");
    setSelectedRoleIds([]);
  };

  const closePreloadDialog = () => {
    if (saving) return;
    setDialogOpen(false);
    resetForm();
    setFormRevision((revision) => revision + 1);
  };

  const submitPreload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedRoleIds.length === 0) return;

    setSaving(true);
    const request = apiFetch<PreloadedUser>("/users/preloads", {
      method: "POST",
      body: JSON.stringify({ email, roleIds: selectedRoleIds }),
    });

    try {
      await toast
        .promise(request, {
          loading: t("preloads.notifications.creating"),
          success: t("preloads.notifications.created"),
          error: (cause) =>
            cause instanceof Error
              ? cause.message
              : t("preloads.notifications.createError"),
        })
        .unwrap();
      setDialogOpen(false);
      resetForm();
      setFormRevision((revision) => revision + 1);
      await loadPreloads();
    } catch {
      // Sonner presents the request error to the administrator.
    } finally {
      setSaving(false);
    }
  };

  const cancelPreload = async (preload: PreloadedUser) => {
    setCancellingId(preload.id);
    const request = apiFetch(`/users/preloads/${preload.id}`, {
      method: "DELETE",
    });
    try {
      await toast
        .promise(request, {
          loading: t("preloads.notifications.cancelling"),
          success: t("preloads.notifications.cancelled"),
          error: (cause) =>
            cause instanceof Error
              ? cause.message
              : t("preloads.notifications.cancelError"),
        })
        .unwrap();
      setPreloads((current) =>
        current.filter((item) => item.id !== preload.id),
      );
    } catch {
      // Sonner presents the request error to the administrator.
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section
      className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
      aria-labelledby="preloaded-users-heading"
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="preloaded-users-heading"
            className="text-lg font-bold text-foreground"
          >
            {t("preloads.title")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {t("preloads.description")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setDialogOpen(true);
          }}
          disabled={roles.length === 0}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {t("preloads.createButton")}
        </button>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-surface px-4 py-3 text-sm text-foreground"
        >
          {error}
        </p>
      )}

      {loading ? (
        <CardsSkeleton count={2} label={t("preloads.loading")} />
      ) : error ? null : preloads.length === 0 ? (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-5">
          <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-sm text-muted-foreground">{t("preloads.empty")}</p>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {preloads.map((preload) => (
            <li
              key={preload.id}
              className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {preload.email}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t("preloads.pendingSince", {
                      date: new Intl.DateTimeFormat(locale, {
                        dateStyle: "medium",
                      }).format(new Date(preload.createdAt)),
                    })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {preload.roles.map((role) => (
                      <span
                        key={role.id}
                        className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary dark:text-primary"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {role.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void cancelPreload(preload)}
                disabled={cancellingId !== null}
                aria-label={t("preloads.cancelFor", { email: preload.email })}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-border px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:border-danger/40 hover:bg-danger-surface hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-wait disabled:opacity-50 sm:self-center"
              >
                {cancellingId === preload.id ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                {t("preloads.cancel")}
              </button>
            </li>
          ))}
        </ul>
      )}

      <FormModal
        key={formRevision}
        isOpen={dialogOpen}
        onClose={closePreloadDialog}
        closeOnEscape={!saving}
        closeOnBackdropClick={!saving}
        showCloseButton={!saving}
        title={t("preloads.dialogTitle")}
        description={t("preloads.dialogDescription")}
        closeLabel={t("preloads.close")}
        size="2xl"
        footer={
          <>
            <Button
              type="button"
              onClick={closePreloadDialog}
              data-modal-dismiss
              disabled={saving}
              variant="tertiary"
            >
              {t("preloads.close")}
            </Button>
            <Button
              type="submit"
              form="preloaded-user-form"
              disabled={saving || selectedRoleIds.length === 0}
            >
              {saving ? (
                <LoaderCircle
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? t("preloads.saving") : t("preloads.save")}
            </Button>
          </>
        }
      >
        <form
          id="preloaded-user-form"
          onSubmit={(event) => void submitPreload(event)}
          aria-busy={saving}
          className="space-y-5"
        >
          <label className="block space-y-2">
            <span className="text-sm font-semibold text-foreground">
              {t("preloads.email")}
            </span>
            <EmailInput
              autoComplete="email"
              required
              disabled={saving}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("preloads.emailPlaceholder")}
            />
          </label>

          <fieldset disabled={saving} className="space-y-3">
            <legend className="text-base font-semibold text-foreground">
              {t("preloads.roles")}
            </legend>
            <p className="text-sm text-muted-foreground">
              {t("preloads.rolesHelp")}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {roles.map((role) => {
                const checked = selectedRoleIds.includes(role.id);
                return (
                  <label
                    key={role.id}
                    className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${checked ? "border-primary/50 bg-primary/10 text-foreground" : "border-border bg-background text-muted-foreground hover:bg-muted/50"}`}
                  >
                    <input
                      type="checkbox"
                      disabled={saving}
                      checked={checked}
                      onChange={(event) =>
                        setSelectedRoleIds((current) =>
                          event.target.checked
                            ? [...current, role.id]
                            : current.filter((id) => id !== role.id),
                        )
                      }
                      className="h-4 w-4 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2"
                    />
                    <span className="min-w-0 truncate">{role.name}</span>
                  </label>
                );
              })}
            </div>
            {selectedRoleIds.length === 0 && (
              <p role="status" className="text-sm text-warning">
                {t("preloads.roleRequired")}
              </p>
            )}
          </fieldset>
        </form>
      </FormModal>
    </section>
  );
}
