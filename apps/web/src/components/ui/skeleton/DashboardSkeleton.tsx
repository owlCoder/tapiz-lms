// components/skeletons/DashboardSkeleton.tsx
import Layout from "../../layout/UILayout";
import { Skeleton } from "./Skeleton";
import { SkeletonKpiCard } from "./CardSkeletons";
import { SkeletonChart } from "./PageSkeletons";

export function DashboardSkeleton() {
  return (
    <Layout wide>
      <div className="space-y-5 animate-pulse">
        {/* PageHeader skeleton */}
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-7 w-48 mb-2" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-4 w-4 rounded-full" />
            <Skeleton className="h-7 w-20 rounded-lg" />
          </div>
        </div>

        {/* KPI row: exactly 4 cards with same grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 80} />)}
        </div>

        {/* Chart + Top subjects: 1/4 + 2/4 grid (lg:col-span-2 each) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* AttendanceChart placeholder – should be a card with lg:col-span-2 */}
          <div className="card lg:col-span-2">
            <Skeleton className="h-5 w-40 mb-2" />
            <div className="flex flex-wrap gap-2 mt-2 mb-4">
              <Skeleton className="h-7 w-28 rounded-lg" />
              <div className="flex gap-1">
                <Skeleton className="h-6 w-12 rounded-lg" />
                <Skeleton className="h-6 w-12 rounded-lg" />
              </div>
            </div>
            <SkeletonChart height="h-40" />
          </div>

          {/* Top subjects card – lg:col-span-2 */}
          <div className="card lg:col-span-2">
            <Skeleton className="h-5 w-48 mb-1" />
            <Skeleton className="h-3 w-32 mb-4" />
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-3 w-8" />
                    </div>
                    <Skeleton className="h-1.5 w-full rounded-full" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-3 w-8" />
                    <Skeleton className="h-3 w-8" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* At-risk + System status: 1/2 + 1/2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* AtRiskCard skeleton */}
          <div className="card">
            <div className="flex justify-between mb-1">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-5 w-32" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-48 mb-3" />
            <div className="mb-4">
              <Skeleton className="h-7 w-full sm:w-40 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="p-3 rounded-xl space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-3 w-24" />
                  <div className="flex justify-between">
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-4 w-8" />
                  </div>
                  <Skeleton className="h-2 w-16" />
                </div>
              ))}
            </div>
          </div>

          {/* SystemStatusCard skeleton */}
          <div className="card space-y-4">
            <div className="flex justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded-full" />
                <Skeleton className="h-5 w-32" />
              </div>
            </div>
            <Skeleton className="h-3 w-56" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="p-3 space-y-1">
                  <div className="flex items-center gap-1">
                    <Skeleton className="h-3 w-3 rounded-full" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-2 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly overview + Maintenance + Update check: 2/4 + 1/4 + 1/4 */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Monthly overview card – lg:col-span-2 */}
          <div className="card lg:col-span-2">
            <Skeleton className="h-5 w-48 mb-1" />
            <Skeleton className="h-3 w-64 mb-4" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[...Array(4)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
            </div>
          </div>

          {/* MaintenancePanel skeleton – same width as actual component */}
          <div className="card p-6 flex flex-col items-center text-center">
            <Skeleton className="h-20 w-20 rounded-full mb-5" />
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-16 w-full mb-6" />
            <div className="w-full space-y-2 mb-6">
              <Skeleton className="h-3 w-24 mx-auto" />
              <div className="flex items-center gap-3">
                <Skeleton className="h-2 flex-1 rounded-full" />
                <Skeleton className="h-5 w-12" />
              </div>
            </div>
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>

          {/* UpdateCheckPage skeleton – same width as actual component */}
          <div className="card p-6 flex flex-col items-center text-center">
            <Skeleton className="h-20 w-20 rounded-full mb-5" />
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-16 w-full mb-6" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </Layout>
  );
}
