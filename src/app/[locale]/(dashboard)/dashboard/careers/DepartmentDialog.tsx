"use client";

import Button from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/FormControls";
import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import FormField from "@/components/ui/FormField";
import FormModal from "@/components/ui/FormModal";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

export type Department = {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  updatedAt: string;
  _count: { careers: number; projects: number; outputs: number };
};

export type DepartmentAction =
  { type: "create" } | { type: "edit" | "delete"; department: Department };

export default function DepartmentDialog({
  action,
  onClose,
  onSaved,
}: {
  action: DepartmentAction;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("Departments");
  const id = useId();
  const [saving, setSaving] = useState(false);
  const department = action.type === "create" ? null : action.department;
  const deleting = action.type === "delete";
  const Dialog = deleting ? Modal : FormModal;
  const title = department
    ? t(deleting ? "deleteTitle" : "editTitle", { name: department.name })
    : t("create");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    const fields = new FormData(event.currentTarget);
    const version = department ? { updatedAt: department.updatedAt } : {};
    const body = deleting
      ? version
      : {
          ...version,
          name: fields.get("name"),
          code: fields.get("code"),
          description: fields.get("description"),
        };
    const operation = apiFetch(
      department
        ? `/academic/departments/${department.id}`
        : "/academic/departments",
      {
        method: deleting ? "DELETE" : department ? "PUT" : "POST",
        body: JSON.stringify(body),
      },
    );
    toast.promise(operation, {
      loading: t(deleting ? "deleting" : "saving"),
      success: t(deleting ? "deleted" : department ? "updated" : "created"),
      error: (error: unknown) => {
        if (error instanceof ApiError && error.status === 409)
          return t(deleting ? "deleteConflict" : "saveConflict");
        return t(deleting ? "deleteError" : "saveError");
      },
    });
    try {
      await operation;
      onSaved();
    } catch {
      // The toast reports the failure while the form keeps its values.
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      isOpen
      title={title}
      size={deleting ? "md" : "lg"}
      closeLabel={t("close")}
      onClose={() => {
        if (!saving) onClose();
      }}
      showCloseButton={!saving}
      closeOnEscape={!saving}
      closeOnBackdropClick={!saving}
      footer={
        <>
          <Button
            data-modal-dismiss
            disabled={saving}
            onClick={onClose}
            variant="tertiary"
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form={id}
            loading={saving}
            variant={deleting ? "danger" : "primary"}
          >
            {t(
              deleting
                ? saving
                  ? "deleting"
                  : "delete"
                : saving
                  ? "saving"
                  : "save",
            )}
          </Button>
        </>
      }
    >
      <form
        id={id}
        method="post"
        aria-busy={saving}
        aria-label={title}
        onSubmit={(event) => void submit(event)}
        className="space-y-4"
      >
        {deleting ? (
          <p className="text-sm text-muted-foreground">
            {t("deleteDescription")}
          </p>
        ) : (
          <>
            <FormField id={`${id}-name`} label={t("name")}>
              {(attributes) => (
                <Input
                  {...attributes}
                  name="name"
                  required
                  pattern={String.raw`.*\S.*`}
                  maxLength={160}
                  defaultValue={department?.name}
                  disabled={saving}
                />
              )}
            </FormField>
            <FormField id={`${id}-code`} label={t("code")}>
              {(attributes) => (
                <Input
                  {...attributes}
                  name="code"
                  maxLength={30}
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  defaultValue={department?.code ?? ""}
                  disabled={saving}
                />
              )}
            </FormField>
            <FormField id={`${id}-description`} label={t("description")}>
              {(attributes) => (
                <Textarea
                  {...attributes}
                  name="description"
                  rows={3}
                  maxLength={500}
                  defaultValue={department?.description ?? ""}
                  disabled={saving}
                />
              )}
            </FormField>
          </>
        )}
      </form>
    </Dialog>
  );
}
