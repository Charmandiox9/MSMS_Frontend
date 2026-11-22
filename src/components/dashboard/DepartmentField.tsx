"use client";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/FormControls";
import FormField from "@/components/ui/FormField";
import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { apiFetch } from "@/lib/api";

type Department = { id: string; name: string };
export default function DepartmentField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("DepartmentField");
  const id = useId();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [retry, setRetry] = useState(0);
  const [requestState, setRequestState] = useState<{
    retry: number;
    status: "success" | "error";
  } | null>(null);
  const currentRequestState =
    requestState?.retry === retry ? requestState : null;
  const loading = currentRequestState === null;
  const error = currentRequestState?.status === "error";
  useEffect(() => {
    let active = true;
    apiFetch<Department[]>("/academic/departments/options")
      .then((rows) => {
        if (active) {
          setDepartments(rows);
          setRequestState({ retry, status: "success" });
        }
      })
      .catch(() => {
        if (active) setRequestState({ retry, status: "error" });
      });
    return () => {
      active = false;
    };
  }, [retry]);
  return (
    <div>
      <FormField
        id={id}
        label={t("label")}
        description={t(
          currentRequestState?.status === "success" && departments.length === 0
            ? "empty"
            : "hint",
        )}
      >
        {(attributes) => (
          <Select
            {...attributes}
            name="departmentId"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={disabled || loading || error}
          >
            <option value="">{t(loading ? "loading" : "unassigned")}</option>
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t("error")}{" "}
          <Button
            onClick={() => setRetry((count) => count + 1)}
            variant="tertiary"
          >
            {t("retry")}
          </Button>
        </p>
      )}
    </div>
  );
}
