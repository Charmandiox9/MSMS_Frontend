"use client";

import { usePathname } from "@/i18n/routing";
import { PageSkeleton } from "@/components/ui/LoadingSkeletons";
import { getDashboardSkeletonConfig } from "@/components/ui/dashboard-skeleton-config";

export default function DashboardRouteSkeleton() {
  const pathname = usePathname();
  const config = getDashboardSkeletonConfig(pathname);

  return <PageSkeleton {...config} />;
}
