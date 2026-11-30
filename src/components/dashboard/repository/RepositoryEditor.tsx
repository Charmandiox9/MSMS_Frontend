"use client";
import Button from "@/components/ui/Button";
import { Select } from "@/components/ui/FormControls";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import FormModal from "@/components/ui/FormModal";
import RepositoryEditorSkeleton from "./RepositoryEditorSkeleton";
import { apiFetch } from "@/lib/api";
import { createApiGraphqlClient } from '@/lib/graphql-client';
import { PROJECT_OPTIONS, type ProjectOption } from './repository-queries';
import type { ApolloClient } from '@apollo/client';
import { fetchAllTeachers } from "@/lib/teachers";
import type { Teacher } from "@/types/justifications";
import type {
  RepositoryKind,
  RepositoryParticipant,
  RepositoryRecord,
} from "@/types/academic-repository";
import DepartmentField from "../DepartmentField";
import RepositoryFields from "./RepositoryFields";
import RepositoryParticipants from "./RepositoryParticipants";
import { fieldsPayload, initialValues } from "./repository-fields";

async function projectOptions(client: ApolloClient, errorMessage: string) {
  const first = await client.query({ query: PROJECT_OPTIONS, variables: { filters: { page: 1, pageSize: 100 } }, fetchPolicy: 'no-cache' });
  if (!first.data) throw new Error(errorMessage);
  const items = [...first.data.repositoryProjectOptions.items];
  for (let page = 2; page <= first.data.repositoryProjectOptions.totalPages; page++) {
    const result = await client.query({ query: PROJECT_OPTIONS, variables: { filters: { page, pageSize: 100 } }, fetchPolicy: 'no-cache' });
    if (!result.data) throw new Error(errorMessage);
    items.push(...result.data.repositoryProjectOptions.items);
  }
  return items;
}

export default function RepositoryEditor({
  kind,
  record,
  onClose,
  onSaved,
}: {
  kind: RepositoryKind;
  record: RepositoryRecord | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("AcademicRepository");
  const [graphqlClient] = useState(createApiGraphqlClient);
  const [values, setValues] = useState(() => initialValues(kind, record));
  const [participants, setParticipants] = useState<RepositoryParticipant[]>(
    record?.participants ?? [],
  );
  const [departmentId, setDepartmentId] = useState(record?.departmentId ?? "");
  const [projectId, setProjectId] = useState(record?.projectId ?? "");
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);
  const errorLabel = t("loadError");
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAllTeachers(),
      kind === "research" ? projectOptions(graphqlClient, errorLabel) : Promise.resolve([]),
    ])
      .then(([teacherRows, projectRows]) => {
        if (active) {
          setTeachers(teacherRows);
          setProjects(projectRows);
          setLoadError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setLoadError(cause instanceof Error ? cause.message : errorLabel);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind, graphqlClient, retry, errorLabel]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || loading || loadError) return;
    setSaving(true);
    const payload = {
      ...fieldsPayload(kind, values),
      ...(kind === "projects" ? {departmentId: departmentId || null} : {}),
      participants: participants.map(
        ({ name, role, teacherId, contactEmail, gender }) => ({
          name: name.trim(),
          role: role.trim(),
          teacherId,
          ...(kind === "projects"
            ? {
                contactEmail: contactEmail?.trim() || null,
                gender: gender?.trim() || null,
              }
            : {}),
        }),
      ),
      ...(kind === "research" ? { projectId: projectId || null } : {}),
      ...(record ? { expectedUpdatedAt: record.updatedAt } : {}),
    };
    const operation = apiFetch<RepositoryRecord>(
      `/academic/${kind}${record ? `/${record.id}` : ""}`,
      { method: record ? "PUT" : "POST", body: JSON.stringify(payload) },
    );
    toast.promise(operation, {
      loading: t("saving"),
      success: t(record ? "updated" : "created"),
      error: (cause: unknown) =>
        cause instanceof Error ? cause.message : t("saveError"),
    });
    try {
      await operation;
      onSaved();
    } catch {
      /* The toast reports the error; retain the user's form. */
    } finally {
      setSaving(false);
    }
  };
  return (
    <FormModal
      isOpen
      title={t(`${kind}.${record ? "edit" : "create"}`)}
      description={t("formHint")}
      size="4xl"
      onClose={() => {
        if (!saving) onClose();
      }}
      closeOnEscape={!saving}
      closeOnBackdropClick={!saving}
      closeLabel={t("close")}
      footer={
        <>
          <Button
            type="button"
            disabled={saving}
            variant="tertiary"
            data-modal-dismiss
            onClick={onClose}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form="repository-editor"
            disabled={saving || loading || Boolean(loadError)}
            loading={saving}
          >
            {t(saving ? "saving" : "save")}
          </Button>
        </>
      }
    >
      {loading ? (
        <RepositoryEditorSkeleton
          kind={kind}
          participantCount={participants.length}
          label={t("loading")}
        />
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger-surface p-4 text-sm text-foreground"
        >
          {loadError}
          <Button
            type="button"
            variant="secondary"
            className="ml-3"
            disabled={loading}
            onClick={() => {
              setLoadError(null);
              setLoading(true);
              setRetry((value) => value + 1);
            }}
          >
            {t("retry")}
          </Button>
        </div>
      ) : (
        <form
          id="repository-editor"
          onSubmit={(event) => void submit(event)}
          aria-busy={saving}
          className="space-y-5"
        >
          {kind === "projects" && (
            <DepartmentField
              value={departmentId}
              onChange={setDepartmentId}
              disabled={saving}
            />
          )}
          <RepositoryFields
            kind={kind}
            values={values}
            disabled={saving}
            onChange={(key, value) =>
              setValues((current) => ({ ...current, [key]: value }))
            }
          />
          {kind === "research" && (
            <fieldset
              disabled={saving}
              className="rounded-2xl border border-border p-5"
            >
              <legend className="px-2 text-sm font-bold">
                {t("groups.project")}
              </legend>
              <label className="text-sm font-medium">
                {t("fields.projectId")}
                <Select
                  value={projectId}
                  className="mt-2"
                  onChange={(event) => setProjectId(event.target.value)}
                >
                  <option value="">{t("noProject")}</option>
                  {projects.map((project) => (
                    <option
                      key={project.id}
                      value={project.id}
                      disabled={
                        !!project.researchId && project.researchId !== record?.id
                      }
                    >
                      {project.code ? `${project.code} · ` : ""}
                      {project.title}
                    </option>
                  ))}
                </Select>
              </label>
              <p className="mt-2 text-xs text-muted-foreground">
                {t("projectHint")}
              </p>
            </fieldset>
          )}
          <RepositoryParticipants
            kind={kind}
            value={participants}
            teachers={teachers}
            disabled={saving}
            onChange={setParticipants}
          />
        </form>
      )}
    </FormModal>
  );
}
