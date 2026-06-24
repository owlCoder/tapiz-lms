import Layout from "../../layout/UILayout";
import { Skeleton } from "./Skeleton";
import { SkeletonKpiCard } from "./CardSkeletons";
import { SkeletonChart } from "./page-skeletons";

export function DashboardSkeleton() {
  return (
    <Layout wide>
      <div className="animate-pulse" style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {/* Banner row */}
        <div style={{ borderBottom: "1px solid var(--color-border)", padding: "20px 24px", background: "var(--color-ink-200)", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
          <div>
            <Skeleton className="h-2 w-40 mb-3" />
            <Skeleton className="h-8 w-56 mb-2" />
            <Skeleton className="h-2 w-32" />
          </div>
          <div style={{ display: "flex" }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{ padding: "4px 20px", borderLeft: "1px solid var(--color-border)" }}>
                <Skeleton className="h-2 w-14 mb-2" />
                <Skeleton className="h-6 w-10" />
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: "clamp(14px,2vw,24px)", display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Quick actions */}
          <section>
            <Skeleton className="h-2 w-36 mb-3" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 1, background: "var(--color-border)" }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} style={{ background: "var(--color-ink-200)", padding: "14px 16px", display: "flex", gap: 12, alignItems: "center" }}>
                  <Skeleton className="h-8 w-8 shrink-0" />
                  <div style={{ flex: 1 }}>
                    <Skeleton className="h-3 w-24 mb-1.5" />
                    <Skeleton className="h-2 w-32" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* KPI row — 6 cards */}
          <section>
            <Skeleton className="h-2 w-40 mb-3" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 1, background: "var(--color-border)" }}>
              {[...Array(6)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
            </div>
          </section>

          {/* Chart + subjects */}
          <section>
            <Skeleton className="h-2 w-44 mb-3" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,360px),1fr))", gap: 1, background: "var(--color-border)" }}>
              <div style={{ background: "var(--color-ink-200)", padding: 18 }}>
                <Skeleton className="h-4 w-40 mb-4" />
                <SkeletonChart height="h-40" />
              </div>
              <div style={{ background: "var(--color-ink-200)", padding: 18 }}>
                <Skeleton className="h-4 w-48 mb-1" />
                <Skeleton className="h-2 w-32 mb-4" />
                {[...Array(5)].map((_, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
                    <div style={{ flex: 1 }}>
                      <Skeleton className="h-3 w-full mb-1" />
                      <Skeleton className="h-1.5 w-full" />
                    </div>
                    <Skeleton className="h-3 w-10" />
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* At-risk + System */}
          <section>
            <Skeleton className="h-2 w-40 mb-3" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,360px),1fr))", gap: 1, background: "var(--color-border)" }}>
              <div style={{ background: "var(--color-ink-200)", padding: 18 }}>
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-2 w-48 mb-4" />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[...Array(4)].map((_, i) => (
                    <div key={i} style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)", padding: 10 }}>
                      <Skeleton className="h-3 w-20 mb-2" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ background: "var(--color-ink-200)", padding: 18 }}>
                <Skeleton className="h-4 w-32 mb-2" />
                <Skeleton className="h-2 w-48 mb-4" />
                <Skeleton className="h-8 w-full mb-3" />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[...Array(4)].map((_, i) => (
                    <div key={i} style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)", padding: 10 }}>
                      <Skeleton className="h-2 w-20 mb-2" />
                      <Skeleton className="h-3 w-16 mb-1" />
                      <Skeleton className="h-1 w-full" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Monthly + Maintenance + Updates */}
          <section>
            <Skeleton className="h-2 w-36 mb-3" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%,300px),1fr))", gap: 1, background: "var(--color-border)" }}>
              <div style={{ background: "var(--color-ink-200)", padding: 18 }}>
                <Skeleton className="h-4 w-40 mb-1" />
                <Skeleton className="h-2 w-56 mb-4" />
                {[...Array(4)].map((_, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 56px", borderBottom: "1px solid var(--color-border)", padding: "8px 0" }}>
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-10 mx-auto" />
                  </div>
                ))}
              </div>
              <div style={{ background: "var(--color-ink-200)", padding: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Skeleton className="h-16 w-16 mb-2" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-2 w-56" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-10 w-full mt-2" />
              </div>
              <div style={{ background: "var(--color-ink-200)", padding: 24, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Skeleton className="h-16 w-16 mb-2" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-2 w-52" />
                <Skeleton className="h-10 w-full mt-2" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}
