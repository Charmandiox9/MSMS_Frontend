"use client";

import Image from "next/image";
import { Check, Plus, ShieldCheck, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { sortRoles, type Role, type User } from "./users";

type UserRolesDialogProps = {
  user: User;
  roles: Role[];
  busy: string | null;
  accountBusy: boolean;
  onChange: (role: Role, assign: boolean) => void;
  onClose: () => void;
};

export default function UserRolesDialog({
  user,
  roles,
  busy,
  accountBusy,
  onChange,
  onClose,
}: UserRolesDialogProps) {
  const t = useTranslations("UsersPage");

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="lg"
      eyebrow={t("eyebrow")}
      title={t("manageRolesTitle", { user: user.name })}
      description={t("manageRolesSubtitle")}
      closeLabel={t("close")}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-muted p-4">
          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-selection text-primary">
            {user.avatarUrl ? (
              <Image src={user.avatarUrl} alt="" width={48} height={48} unoptimized className="size-full object-cover" />
            ) : (
              <UserRound className="size-6" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1 wrap-anywhere">
            <p className="font-semibold text-foreground">{user.name}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          <span className="rounded-lg bg-selection px-3 py-1 text-sm text-primary">
            {t("rolesCount", { count: user.roles.length })}
          </span>
        </div>

        <ul className="space-y-2">
          {sortRoles(roles).map((role) => {
            const isAssigned = user.roles.some((assigned) => assigned.id === role.id);
            const isRoleBusy = busy === `${user.id}:${role.id}`;

            return (
              <li key={role.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3">
                <div className="flex min-w-0 items-start gap-2">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-semibold text-foreground">{role.name}</p>
                    <p className="text-sm text-muted-foreground">{role.description || role.code}</p>
                    {isAssigned && (
                      <p className="mt-1 flex items-center gap-1 text-sm text-success">
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                        {t("roleAssigned")}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="secondary"
                  className={isAssigned ? "text-danger not-disabled:hover:bg-danger-surface" : undefined}
                  disabled={busy !== null || accountBusy}
                  loading={isRoleBusy}
                  onClick={() => onChange(role, !isAssigned)}
                >
                  {!isAssigned && !isRoleBusy && <Plus aria-hidden="true" />}
                  {isRoleBusy
                    ? t(isAssigned ? "notifications.revoking" : "notifications.assigning")
                    : t(isAssigned ? "revoke" : "assign")}
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
