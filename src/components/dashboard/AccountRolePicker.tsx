"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import Button from "@/components/ui/Button";
import RoleSelectionList from "@/components/auth/RoleSelectionList";
import type { UserRoleCode } from "@/types/auth";

export default function AccountRolePicker({
  roles,
  activeRole,
  onConfirm,
}: {
  roles: readonly UserRoleCode[];
  activeRole: UserRoleCode | null;
  onConfirm: (role: UserRoleCode) => boolean;
}) {
  const t = useTranslations("DashboardNav");
  const pickerId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [pendingRole, setPendingRole] = useState<UserRoleCode | null>(null);
  const hasMultipleRoles = roles.length > 1 && activeRole !== null;
  const activeRoleName = activeRole
    ? t(`roles.${activeRole}`)
    : t("noActiveRole");
  const pendingRoleName = pendingRole ? t(`roles.${pendingRole}`) : "";

  const closePicker = useCallback(() => {
    setIsOpen(false);
    setPendingRole(null);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const selector = pendingRole
      ? '[data-role-cancel]'
      : "button";
    pickerRef.current?.querySelector<HTMLButtonElement>(selector)?.focus();
  }, [isOpen, pendingRole]);

  useEffect(() => {
    if (!isOpen) return;

    function dismissOnOutsidePointer(event: globalThis.PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (containerRef.current?.contains(event.target)) return;

      closePicker();
    }

    document.addEventListener("pointerdown", dismissOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", dismissOnOutsidePointer);
  }, [closePicker, isOpen]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) return;
    closePicker();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!isOpen || event.key !== "Escape") return;

    event.preventDefault();
    event.stopPropagation();

    if (pendingRole) {
      setPendingRole(null);
      return;
    }

    closePicker();
    triggerRef.current?.focus();
  }

  function confirmRoleChange() {
    if (!pendingRole) return;

    const shouldKeepAccountMenuOpen = onConfirm(pendingRole);
    closePicker();
    if (shouldKeepAccountMenuOpen) triggerRef.current?.focus();
  }

  if (!hasMultipleRoles) {
    return (
      <div className="px-2 py-2 text-sm font-medium text-foreground">
        <span className="sr-only">{t("activeRoleLabel")}: </span>
        {activeRoleName}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative"
      data-account-role-picker="true"
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={t("rolePickerButton", { role: activeRoleName })}
        aria-expanded={isOpen}
        aria-controls={pickerId}
        onClick={() => {
          if (isOpen) closePicker();
          else {
            setPendingRole(null);
            setIsOpen(true);
          }
        }}
        className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
      >
        <span className="min-w-0 flex-1 break-words">{activeRoleName}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <section
        ref={pickerRef}
        id={pickerId}
        role="region"
        aria-label={t("availableRolesLabel")}
        hidden={!isOpen}
        className="mt-1 overflow-visible"
      >
        {pendingRole ? (
          <section aria-labelledby={`${pickerId}-confirmation-title`}>
            <h2 id={`${pickerId}-confirmation-title`} className="text-sm font-semibold">
              {t("roleChangeConfirmationTitle")}
            </h2>
            <p role="status" className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {t("roleChangeConfirmationDescription", {
                currentRole: activeRoleName,
                nextRole: pendingRoleName,
              })}
            </p>
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              <Button
                variant="tertiary"
                data-role-cancel="true"
                onClick={() => setPendingRole(null)}
              >
                {t("cancelRoleChange")}
              </Button>
              <Button variant="primary" onClick={confirmRoleChange}>
                {t("confirmRoleChange")}
              </Button>
            </div>
          </section>
        ) : (
          <RoleSelectionList
            roles={roles}
            selectedRole={activeRole}
            onSelect={(role) => {
              if (role !== activeRole) setPendingRole(role);
            }}
            legend={t("activeRoleLabel")}
            roleName={(role) => t(`roles.${role}`)}
            density="compact"
            currentRoleStatus={t("currentRoleStatus")}
          />
        )}
      </section>
    </div>
  );
}
