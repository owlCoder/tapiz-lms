import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader, Progress, HardDrive } from "@tapizlabs/ui";
import { InfoBanner, Field, adminInputClass as inputClass, useUniversities, useFacultiesByUniversity } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
import { useBillingUsage, useBillingUsageForecast } from "../../features/billing";
import { formatBytes } from "../../features/storage-admin";

interface Institution { id: number; name: string }

function usageTone(usedPct: number): "accent" | "warning" | "danger" {
  if (usedPct >= 100) return "danger";
  if (usedPct >= 80) return "warning";
  return "accent";
}

function formatDate(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

export default function AdminBillingUsagePage() {
  const { t } = useTranslation("admin");

  const [boundType, setBoundType] = useState<"faculty" | "university">("faculty");
  const [universityId, setUniversityId] = useState<number | null>(null);
  const [boundId, setBoundId] = useState<number | null>(null);

  const { data: universities = [] } = useUniversities();
  const { data: faculties = [] } = useFacultiesByUniversity(boundType === "faculty" ? universityId : null);
  const institutions: Institution[] = boundType === "faculty" ? faculties : universities;

  const usage = useBillingUsage(boundId != null ? boundType : null, boundId);
  const forecast = useBillingUsageForecast(boundId != null ? boundType : null, boundId);

  const quota = usage.data?.storageBytesQuota;
  const hasQuota = quota != null;
  const usedPct = hasQuota && quota > 0 ? (usage.data!.storageBytesUsed / quota) * 100 : hasQuota ? 100 : 0;

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader icon={<HardDrive size={18} />} title={t("billingUsage.title")} subtitle={t("billingUsage.subtitle")} />
      <InfoBanner text={t("billingUsage.info")} />

      <section>
        <SectionHeader num="01" title={t("billingUsage.form.pickInstitution")} />
        <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3 sm:max-w-160">
          <Field label={t("billingUsage.form.boundType")}>
            <select
              value={boundType}
              onChange={(e) => { setBoundType(e.target.value as "faculty" | "university"); setUniversityId(null); setBoundId(null); }}
              className={inputClass}
            >
              <option value="faculty">{t("billingUsage.form.faculty")}</option>
              <option value="university">{t("billingUsage.form.university")}</option>
            </select>
          </Field>

          {boundType === "faculty" && (
            <Field label={t("billingUsage.form.university")}>
              <select
                value={universityId ?? ""}
                onChange={(e) => { setUniversityId(Number(e.target.value) || null); setBoundId(null); }}
                className={inputClass}
              >
                <option value="">—</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </Field>
          )}

          <Field label={boundType === "faculty" ? t("billingUsage.form.faculty") : t("billingUsage.form.university")}>
            <select
              value={boundId ?? ""}
              onChange={(e) => setBoundId(Number(e.target.value) || null)}
              className={inputClass}
              disabled={boundType === "faculty" && !universityId}
            >
              <option value="">—</option>
              {institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select>
          </Field>
        </div>
      </section>

      {boundId == null ? (
        <p className="text-xs text-txt-4">{t("billingUsage.empty")}</p>
      ) : usage.isLoading ? (
        <p className="text-xs text-txt-4">{t("billingUsage.empty")}</p>
      ) : usage.isError ? (
        <p className="text-xs text-signal-400">{t("billingUsage.errors.generic")}</p>
      ) : usage.data ? (
        <section className="rounded-lg border border-border bg-ink-200 p-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold text-txt-4">{t("billingUsage.fields.activeStudents")}</p>
              <p className="mt-1 text-2xl font-semibold text-txt-1">{usage.data.activeStudentCount}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-txt-4">{t("billingUsage.fields.period")}</p>
              <p className="mt-1 text-sm text-txt-2">{formatDate(usage.data.periodStart)} – {formatDate(usage.data.periodEnd)}</p>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-semibold text-txt-4">{t("billingUsage.fields.storage")}</p>
            <div className="mt-2 max-w-100">
              <Progress value={usedPct} max={100} tone={usageTone(usedPct)} />
              <div className="mt-1 text-[11px] text-txt-4">
                {formatBytes(usage.data.storageBytesUsed)} / {usage.data.storageBytesQuota != null ? formatBytes(usage.data.storageBytesQuota) : "∞"}
                {usage.data.storageBytesQuota != null ? ` · ${Math.round(usedPct)}%` : ""}
              </div>
            </div>
          </div>

          {forecast.data && (
            forecast.data.sampleSize < 2 ? (
              <InfoBanner variant="info" text={t("billingUsage.forecast.notEnoughData")} />
            ) : forecast.data.daysUntilStorageQuotaExceeded === 0 ? (
              <InfoBanner variant="warn" text={t("billingUsage.forecast.alreadyExceeded")} />
            ) : forecast.data.daysUntilStorageQuotaExceeded != null ? (
              <InfoBanner
                variant={forecast.data.daysUntilStorageQuotaExceeded <= 30 ? "warn" : "info"}
                text={t("billingUsage.forecast.eta", { count: forecast.data.daysUntilStorageQuotaExceeded })}
              />
            ) : (
              <InfoBanner variant="info" text={t("billingUsage.forecast.stable")} />
            )
          )}
        </section>
      ) : null}
    </div>
  );
}
