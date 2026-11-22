"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  Users,
  ShieldCheck,
  UserRound,
  Power,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { PageSkeleton, TableSkeleton } from "@/components/ui/LoadingSkeletons";
import { useActiveRole } from "@/context/ActiveRoleContext";
import Modal from "@/components/ui/Modal";
import PreloadedUsersPanel from "@/components/dashboard/users/PreloadedUsersPanel";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import { Select } from "@/components/ui/FormControls";
import PaginationControls from "@/components/ui/PaginationControls";
import SearchField from "@/components/ui/SearchField";
import UserRolesDialog from "./UserRolesDialog";
import { sortRoles, type Role, type User, type UserPage } from "./users";

function getRoleBadgeStyle(roleCode: string) {
  switch (roleCode) {
    case "SYSTEM_ADMIN":
      return "border-primary/30 bg-primary/10 text-primary";
    case "ACADEMIC_SECRETARY":
      return "border-primary/30 bg-primary/10 text-primary";
    case "TEACHING_SUPPORT_COORDINATOR":
    case "ACADEMIC_PROCESS_ANALYST":
      return "border-primary/20 bg-selection text-primary";
    default:
      return "border-border bg-muted/60 text-foreground";
  }
}

export default function UsersPage() {
  const t = useTranslations("UsersPage");
  const { activeRole } = useActiveRole();
  const isAdmin = activeRole === "SYSTEM_ADMIN";
  const [data, setData] = useState<UserPage | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [accountBusy, setAccountBusy] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [roleTarget, setRoleTarget] = useState<User | null>(null);

  const load = useCallback(
    async (showLoading = true) => {
      if (showLoading) setLoading(true);
      setError("");
      try {
        const query = new URLSearchParams({
          page: String(page),
          pageSize: "10",
          search,
          role: roleFilter,
        });
        const result = await apiFetch<UserPage>(`/users?${query.toString()}`, {
          cache: "no-store",
        });
        setData(result);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : t("errors.load"));
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [page, search, roleFilter, t],
  );

  useEffect(() => {
    if (!isAdmin) return;
    const timer = window.setTimeout(() => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [isAdmin, load]);

  const mutateRole = async (user: User, role: Role, assign: boolean) => {
    const key = `${user.id}:${role.id}`;
    setBusy(key);
    try {
      const request = assign
        ? apiFetch(`/users/${user.id}/roles`, {
            method: "POST",
            body: JSON.stringify({ roleId: role.id }),
          })
        : apiFetch(`/users/${user.id}/roles/${role.id}`, { method: "DELETE" });
      // unwrap(): espera la respuesta y relanza el error; sin él la UI seguiría aunque el backend rechace.
      await toast
        .promise(request, {
          loading: t(
            assign ? "notifications.assigning" : "notifications.revoking",
          ),
          success: t(
            assign ? "notifications.assigned" : "notifications.revoked",
            { role: role.name, user: user.name },
          ),
          error: (cause) =>
            cause instanceof Error ? cause.message : t("errors.update"),
        })
        .unwrap();
      let pageWillChange = false;
      if (!assign && roleFilter === role.code && data) {
        const lastPage = Math.max(
          1,
          Math.ceil((data.total - 1) / data.pageSize),
        );
        if (page > lastPage) {
          setPage(lastPage);
          pageWillChange = true;
        }
      }
      setData((current) => {
        if (!current) return current;
        const items = current.items.map((item) => {
          if (item.id !== user.id) return item;
          const roles = assign
            ? [...item.roles, role]
            : item.roles.filter((itemRole) => itemRole.id !== role.id);
          return { ...item, roles };
        });
        const changedUser = items.find((item) => item.id === user.id);
        const shouldRemoveFromRoleFilter =
          roleFilter &&
          changedUser &&
          !changedUser.roles.some((itemRole) => itemRole.code === roleFilter);
        const visibleItems = shouldRemoveFromRoleFilter
          ? items.filter((item) => item.id !== user.id)
          : items;
        const total = shouldRemoveFromRoleFilter
          ? Math.max(0, current.total - 1)
          : current.total;
        return {
          ...current,
          items: visibleItems,
          total,
          totalPages: Math.max(1, Math.ceil(total / current.pageSize)),
        };
      });
      setRoleTarget((curr) => {
        if (!curr || curr.id !== user.id) return curr;
        const roles = assign
          ? [...curr.roles, role]
          : curr.roles.filter((r) => r.id !== role.id);
        return { ...curr, roles };
      });
      if (!pageWillChange) await load(false);
    } catch {
      // Sonner presents error notifications to the administrator.
    } finally {
      setBusy(null);
    }
  };

  const setUserActive = async (user: User) => {
    const isActive = !user.isActive;
    setAccountBusy(user.id);
    try {
      await toast
        .promise(
          apiFetch(`/users/${user.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive }),
          }),
          {
            loading: t(
              isActive
                ? "notifications.activating"
                : "notifications.deactivating",
            ),
            success: t(
              isActive
                ? "notifications.activated"
                : "notifications.deactivated",
              { user: user.name },
            ),
            error: (cause) =>
              cause instanceof Error ? cause.message : t("errors.updateStatus"),
          },
        )
        .unwrap();
      setData(
        (current) =>
          current && {
            ...current,
            items: current.items.map((item) =>
              item.id === user.id ? { ...item, isActive } : item,
            ),
          },
      );
      setRoleTarget((curr) =>
        curr && curr.id === user.id ? { ...curr, isActive } : curr,
      );
      await load(false);
    } catch {
      // Sonner presenta el error de la operación.
    } finally {
      setAccountBusy(null);
    }
  };

  const permanentlyDeleteUser = async () => {
    if (!deleteTarget) return;
    const user = deleteTarget;
    setAccountBusy(user.id);
    try {
      await toast
        .promise(apiFetch(`/users/${user.id}`, { method: "DELETE" }), {
          loading: t("notifications.deleting"),
          success: t("notifications.deleted", { user: user.name }),
          error: (cause) =>
            cause instanceof Error ? cause.message : t("errors.delete"),
        })
        .unwrap();
      if (data) {
        const total = Math.max(0, data.total - 1);
        const totalPages = Math.max(1, Math.ceil(total / data.pageSize));
        const pageWillChange = page > totalPages;
        if (pageWillChange) setPage(totalPages);
        setData(
          (current) =>
            current && {
              ...current,
              items: current.items.filter((item) => item.id !== user.id),
              total,
              totalPages,
            },
        );
        setDeleteTarget(null);
        if (roleTarget?.id === user.id) setRoleTarget(null);
        if (!pageWillChange) await load(false);
      } else {
        setDeleteTarget(null);
        if (roleTarget?.id === user.id) setRoleTarget(null);
        await load(false);
      }
    } catch {
      // Sonner presenta el error; si existe historial, el backend conserva la cuenta para trazabilidad.
    } finally {
      setAccountBusy(null);
    }
  };

  if (activeRole === null) return <PageSkeleton label={t("loading")} />;
  if (!isAdmin)
    return (
      <p className="py-16 text-center text-sm text-muted-foreground">
        {t("errors.access")}
      </p>
    );

  return (
    <section className="space-y-5">
      <DashboardPageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={(
          <p className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            <Users className="size-4 text-primary" aria-hidden="true" />
            {t("count", { count: data?.total ?? 0 })}
          </p>
        )}
      />

      <div className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2">
        <SearchField
          label={t("search")}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <FormField id="users-role" label={t("filterRole")}>
          {(field) => (
            <Select
              {...field}
              value={roleFilter}
              onChange={(event) => {
                setRoleFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t("allRoles")}</option>
              {sortRoles(data?.roles ?? []).map((role) => (
                <option key={role.id} value={role.code}>
                  {role.name}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      </div>

      <PreloadedUsersPanel roles={data?.roles ?? []} />
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-surface px-4 py-3 text-sm text-foreground"
        >
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        {loading ? (
          <TableSkeleton
            columns={3}
            label={t("loading")}
            className="rounded-none border-0"
          />
        ) : !data?.items.length ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Users className="h-6 w-6" />
            </div>
            <h2 className="font-bold text-foreground">{t("emptyTitle")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1fr)] gap-4 border-b border-border bg-muted/40 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground lg:grid">
              <span>{t("userColumn")}</span>
              <span>{t("rolesColumn")}</span>
              <span>{t("actionsColumn")}</span>
            </div>
            <ul className="divide-y divide-border">
              {data.items.map((user) => (
                <li
                  key={user.id}
                  className="grid gap-x-4 gap-y-3 px-4 py-3.5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center lg:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
                      {user.avatarUrl ? (
                        <Image
                          src={user.avatarUrl}
                          alt=""
                          width={40}
                          height={40}
                          unoptimized
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <UserRound className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                      <div className="mt-1">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${user.isActive ? "bg-success-surface text-success" : "bg-muted text-muted-foreground"}`}
                        >
                          {t(user.isActive ? "active" : "inactive")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {user.roles.length > 0 ? (
                      sortRoles(user.roles).map((role) => (
                        <span
                          key={role.id}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold ${getRoleBadgeStyle(role.code)}`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          <span>{role.name}</span>
                        </span>
                      ))
                    ) : (
                      <span className="rounded-xl border border-warning/40 bg-warning-surface px-2.5 py-1 text-xs font-semibold text-warning">
                        {t("noRoles")}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setRoleTarget(user)}
                    >
                      <ShieldCheck aria-hidden="true" />
                      {t("manageRoles")}
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      disabled={accountBusy !== null || busy !== null}
                      onClick={() => void setUserActive(user)}
                      aria-label={t(
                        user.isActive ? "deactivateUser" : "activateUser",
                        { user: user.name },
                      )}
                      title={t(
                        user.isActive ? "deactivateUser" : "activateUser",
                        { user: user.name },
                      )}
                    >
                      <Power aria-hidden="true" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="icon"
                      disabled={accountBusy !== null || busy !== null}
                      onClick={() => setDeleteTarget(user)}
                      aria-label={t("deleteUser", { user: user.name })}
                      title={t("deleteUser", { user: user.name })}
                      className="text-danger not-disabled:hover:bg-danger-surface"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <PaginationControls
              page={data.page}
              totalPages={Math.max(1, data.totalPages)}
              variant="tableFooter"
              showSinglePage
              onPageChange={setPage}
              summary={t("pagination", {
                page: data.page,
                totalPages: Math.max(1, data.totalPages),
                total: data.total,
              })}
            />
          </>
        )}
      </div>

      {roleTarget && (
        <UserRolesDialog
          user={roleTarget}
          roles={data?.roles ?? []}
          busy={busy}
          accountBusy={accountBusy !== null}
          onChange={(role, assign) => void mutateRole(roleTarget, role, assign)}
          onClose={() => setRoleTarget(null)}
        />
      )}

      {deleteTarget && (
        <Modal
          isOpen={Boolean(deleteTarget)}
          onClose={() => { if (!accountBusy) setDeleteTarget(null); }}
          closeOnEscape={!accountBusy}
          closeOnBackdropClick={!accountBusy}
          size="md"
          title={t("deleteDialog.title")}
          closeLabel={t("deleteDialog.cancel")}
          footer={
            <>
              <Button
                variant="secondary"
                disabled={accountBusy !== null}
                onClick={() => setDeleteTarget(null)}
              >
                {t("deleteDialog.cancel")}
              </Button>
              <Button
                variant="danger"
                disabled={accountBusy !== null}
                loading={accountBusy === deleteTarget.id}
                onClick={() => void permanentlyDeleteUser()}
              >
                {accountBusy === deleteTarget.id
                  ? t("deleteDialog.deleting")
                  : t("deleteDialog.confirm")}
              </Button>
            </>
          }
        >
          <div className="flex flex-col items-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <Trash2 className="h-6 w-6" />
            </div>
            <p className="text-sm text-muted-foreground">
              {t("deleteDialog.description", { user: deleteTarget.name })}
            </p>
          </div>
        </Modal>
      )}
    </section>
  );
}
