import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Progress, HardDrive, Accordion, ChevronDown, ChevronUp, type AccordionItem } from "@tapizlabs/ui";
import { InfoBanner } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useBillingUsageForecast, useBillingUsageOverview } from "../../features/billing";
import type { FacultyUsageRowDto, UniversityUsageOverviewDto } from "../../features/billing";
import { formatBytes } from "../../features/storage-admin";

function usageTone(usedPct: number): "accent" | "warning" | "danger" {
  if (usedPct >= 100) return "danger";
  if (usedPct >= 80) return "warning";
  return "accent";
}

function usedPctOf(used: number, quota: number | null): number {
  if (quota == null) return 0;
  if (quota <= 0) return 100;
  return (used / quota) * 100;
}

function UsageMeta({ activeStudentCount, storageBytesUsed, storageBytesQuota }: { activeStudentCount: number; storageBytesUsed: number; storageBytesQuota: number | null }) {
  const { t } = useTranslation("admin");
  return (
    <span className="hidden sm:flex items-center gap-4 text-[11px] text-txt-4">
      <span>{activeStudentCount} {t("billingUsage.fields.activeStudents").toLowerCase()}</span>
      <span>{formatBytes(storageBytesUsed)} / {storageBytesQuota != null ? formatBytes(storageBytesQuota) : "∞"}</span>
    </span>
  );
}

function ForecastBanner({ facultyId }: { facultyId: number }) {
  const { t } = useTranslation("admin");
  const forecast = useBillingUsageForecast("faculty", facultyId);
  if (!forecast.data) return null;

  if (forecast.data.sampleSize < 2) return <InfoBanner variant="info" text={t("billingUsage.forecast.notEnoughData")} />;
  if (forecast.data.daysUntilStorageQuotaExceeded === 0) return <InfoBanner variant="warn" text={t("billingUsage.forecast.alreadyExceeded")} />;
  if (forecast.data.daysUntilStorageQuotaExceeded != null) {
    return (
      <InfoBanner
        variant={forecast.data.daysUntilStorageQuotaExceeded <= 30 ? "warn" : "info"}
        text={t("billingUsage.forecast.eta", { count: forecast.data.daysUntilStorageQuotaExceeded })}
      />
    );
  }
  return <InfoBanner variant="info" text={t("billingUsage.forecast.stable")} />;
}

function FacultyUsageRow({ faculty, expanded, onToggle }: { faculty: FacultyUsageRowDto; expanded: boolean; onToggle: () => void }) {
  const { t } = useTranslation("admin");
  const pct = usedPctOf(faculty.storageBytesUsed, faculty.storageBytesQuota);
  return (
    <div className="border-b border-border/60 last:border-b-0 py-3">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between gap-4 text-left">
        <span className="text-sm font-medium text-txt-1">{faculty.facultyName}</span>
        <UsageMeta activeStudentCount={faculty.activeStudentCount} storageBytesUsed={faculty.storageBytesUsed} storageBytesQuota={faculty.storageBytesQuota} />
      </button>
      <div className="mt-2 max-w-100">
        <Progress value={pct} max={100} tone={usageTone(pct)} />
      </div>
      {expanded && (
        <div className="mt-3">
          <ForecastBanner facultyId={faculty.facultyId} />
        </div>
      )}
      <button type="button" onClick={onToggle} className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-primary-300 hover:underline">
        {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {expanded ? t("billingUsage.forecast.hide") : t("billingUsage.forecast.show")}
      </button>
    </div>
  );
}

function UniversityCardContent({ university }: { university: UniversityUsageOverviewDto }) {
  const { t } = useTranslation("admin");
  const [expandedFacultyId, setExpandedFacultyId] = useState<number | null>(null);

  if (university.faculties.length === 0) {
    return <p className="text-xs text-txt-4">{t("billingUsage.noFaculties")}</p>;
  }

  return (
    <div>
      {university.faculties.map((f) => (
        <FacultyUsageRow
          key={f.facultyId}
          faculty={f}
          expanded={expandedFacultyId === f.facultyId}
          onToggle={() => setExpandedFacultyId((cur) => (cur === f.facultyId ? null : f.facultyId))}
        />
      ))}
    </div>
  );
}

export default function AdminBillingUsagePage() {
  const { t } = useTranslation("admin");
  const overview = useBillingUsageOverview();
  const [openIds, setOpenIds] = useState<string[]>([]);

  const items: AccordionItem[] = (overview.data ?? []).map((u) => {
    const pct = usedPctOf(u.storageBytesUsed, u.storageBytesQuota);
    return {
      id: String(u.universityId),
      title: u.universityName,
      meta: (
        <>
          <UsageMeta activeStudentCount={u.activeStudentCount} storageBytesUsed={u.storageBytesUsed} storageBytesQuota={u.storageBytesQuota} />
          <span className="w-20"><Progress value={pct} max={100} tone={usageTone(pct)} /></span>
        </>
      ),
      content: <UniversityCardContent university={u} />,
    };
  });

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<HardDrive size={18} />}
        title={t("billingUsage.title")}
        subtitle={t("billingUsage.subtitle")}
        aside={<InfoBanner text={t("billingUsage.info")} />}
      />

      <section>
        <SectionHeader num="01" title={t("billingUsage.title")} />

        <div className="mt-4">
          {overview.isLoading && <p className="text-xs text-txt-4">{t("billingUsage.empty")}</p>}
          {overview.isError && <p className="text-xs text-signal-400">{t("billingUsage.errors.generic")}</p>}
          {!overview.isLoading && !overview.isError && items.length === 0 && (
            <p className="text-xs text-txt-4">{t("billingUsage.noUniversities")}</p>
          )}
          {!overview.isLoading && !overview.isError && items.length > 0 && (
            <Accordion
              items={items}
              openIds={openIds}
              onToggle={(id) => setOpenIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
            />
          )}
        </div>
      </section>
    </div>
  );
}
