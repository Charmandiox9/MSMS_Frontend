"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { SkeletonStatus } from "@/components/ui/BasicSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { Link } from "@/i18n/routing";
import { createApiGraphqlClient } from "@/lib/graphql-client";
import { ENTRY } from "@/features/editorial/graphql";
import {
  linkClass,
  roleHeaders,
} from "@/features/editorial/presentation";
import DraftEditor from "./DraftEditor";

export default function EditorialEntry({ id }: { id: string }) {
  const { activeRole } = useActiveRole();
  return (
    <RoleEditorialEntry
      key={`${id}:${activeRole}`}
      id={id}
      activeRole={activeRole}
    />
  );
}

function RoleEditorialEntry({
  id,
  activeRole,
}: {
  id: string;
  activeRole: string | null;
}) {
  const t = useTranslations("Editorial");
  const [client] = useState(createApiGraphqlClient);
  const { data, loading, error, refetch } = useQuery(ENTRY, {
    client,
    variables: { id },
    context: { headers: roleHeaders(activeRole) },
    fetchPolicy: "no-cache",
    skip: activeRole === null,
  });
  const entry = data?.editorialManagedEntry;
  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/editorial"
        className={`${linkClass} inline-flex items-center gap-2`}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t("admin.back")}
      </Link>
      {activeRole === null || loading ? (
        <EditorialDraftSkeleton label={t("loading")} />
      ) : error || !entry || !activeRole ? (
        <div role="alert" className="space-y-3">
          <p>{t("admin.loadError")}</p>
          <Button
            variant="secondary"
            onClick={() => void refetch().catch(() => undefined)}
          >
            {t("retry")}
          </Button>
        </div>
      ) : (
        <DraftEditor
          key={`${entry.id}:${activeRole}`}
          initial={entry}
          client={client}
          role={activeRole}
          reload={async () => (await refetch()).data?.editorialManagedEntry}
        />
      )}
    </div>
  );
}

function EditorialDraftSkeleton({ label }: { label: string }) {
  return (
    <SkeletonStatus label={label}>
      <div className="space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-11 w-32 rounded-lg" />
        </header>
        <section className="max-w-5xl space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="space-y-3 rounded-xl border border-border p-4">
            <Skeleton className="h-4 w-28" />
            <div className="flex flex-wrap gap-3">
              <Skeleton className="h-11 w-36 rounded-lg" />
              <Skeleton className="h-11 w-36 rounded-lg" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((field) => (
              <Skeleton key={field} className="h-11 w-full rounded-lg" />
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            {[0, 1].map((language) => (
              <div
                key={language}
                className="space-y-4 rounded-xl border border-border p-4"
              >
                <Skeleton className="h-4 w-24" />
                {[0, 1, 2].map((field) => (
                  <div key={field} className="space-y-2">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton
                      className={
                        field === 0
                          ? "h-11 w-full rounded-lg"
                          : "h-24 w-full rounded-lg"
                      }
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-xl border border-border p-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-11 w-full rounded-lg" />
          </div>
        </section>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {[0, 1, 2, 3].map((action) => (
            <Skeleton key={action} className="h-11 w-28 rounded-lg" />
          ))}
        </div>
      </div>
    </SkeletonStatus>
  );
}
