import { SkeletonBanner } from "../../shared/components/ui/skeleton/CardSkeletons";

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 p-6 space-y-4">
      <SkeletonBanner />
    </div>
  );
}
