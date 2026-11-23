import { PageSkeleton } from "@/components/ui/LoadingSkeletons";

export default function Loading() {
  return <PageSkeleton layout="list" actionCount={1} />;
}
