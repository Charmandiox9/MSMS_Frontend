"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { CombinedGraphQLErrors } from "@apollo/client/errors";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button";
import { SkeletonStatus } from "@/components/ui/BasicSkeletons";
import Skeleton from "@/components/ui/Skeleton";
import { Link } from "@/i18n/routing";
import { createApiGraphqlClient } from "@/lib/graphql-client";
import { useActiveRole } from "@/context/ActiveRoleContext";
import { EditorialContent } from "@/features/editorial/EditorialContent";
import { PUBLICATION } from "@/features/editorial/graphql";
import {
  linkClass,
  roleHeaders,
} from "@/features/editorial/presentation";
import type { EditorialKind } from "@/features/editorial/schema-types";

export default function PublicationDetail(props: {
  id: string;
  kind: EditorialKind;
}) {
  const { activeRole } = useActiveRole();
  return (
    <RolePublicationDetail
      key={`${props.id}:${activeRole}`}
      {...props}
      role={activeRole}
    />
  );
}

function RolePublicationDetail({
  id,
  kind,
  role,
}: {
  id: string;
  kind: EditorialKind;
  role: string | null;
}) {
  const t = useTranslations("Editorial");
  const [client] = useState(createApiGraphqlClient);
  const { data, loading, error, refetch } = useQuery(PUBLICATION, {
    client,
    context: { headers: roleHeaders(role) },
    fetchPolicy: "no-cache",
    skip: role === null,
    variables: { id },
  });
  const publication = data?.editorialPublication;
  const unavailable =
    CombinedGraphQLErrors.is(error) &&
    error.errors.some((issue) => {
      const original = issue.extensions?.originalError;
      return (
        original &&
        typeof original === "object" &&
        "statusCode" in original &&
        (original.statusCode === 404 || original.statusCode === 400)
      );
    });
  return (
    <div className="space-y-5">
      <Link
        href={
          kind === "GUIDE"
            ? "/dashboard/updates?tab=guides"
            : "/dashboard/updates"
        }
        className={`${linkClass} inline-flex items-center gap-2`}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t(kind === "GUIDE" ? "backGuides" : "backNews")}
      </Link>
      {role === null || loading ? (
        <EditorialArticleSkeleton label={t("loading")} />
      ) : error && !unavailable ? (
        <div role="alert" className="space-y-3">
          <p>{t("loadError")}</p>
          <Button
            variant="secondary"
            onClick={() => void refetch().catch(() => undefined)}
          >
            {t("retry")}
          </Button>
        </div>
      ) : publication?.published && publication.kind === kind ? (
        <EditorialContent
          publication={publication}
          revision={publication.published}
        />
      ) : (
        <p role="status">{t("unavailable")}</p>
      )}
    </div>
  );
}

function EditorialArticleSkeleton({ label }: { label: string }) {
  return (
    <SkeletonStatus label={label}>
      <article className="max-w-4xl space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-8">
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-9 w-3/4 max-w-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6 max-w-full" />
        </div>
        <div className="space-y-3 pt-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3 max-w-full" />
        </div>
      </article>
    </SkeletonStatus>
  );
}
