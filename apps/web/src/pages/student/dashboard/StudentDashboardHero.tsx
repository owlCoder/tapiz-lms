import { useTranslation } from "react-i18next";
import { BookOpen, Icons } from "@tapizlabs/ui";
import { DashboardHeroActions } from "../../../features/dashboard";
import { latinToCyrillic, nameInitials } from "../../../utils/latinToCyrillic";

interface StudentDashboardHeroProps {
  dayName: string;
  dateStr: string;
  timeStr: string;
  greeting: string;
  firstName: string;
  facultyLogoUrl?: string | null;
  facultyName?: string | null;
  facultyShortName?: string | null;
  universityName?: string | null;
  universityShortName?: string | null;
}

/**
 * Student dashboard hero, same composition as the staff DashboardHero: soft layered surface, a
 * dash caption with the live date, a large greeting and the institution. On tablets and desktop
 * the right side holds the two attendance shortcuts; on phones the bottom bar already carries
 * them (with QR scan as the raised action), so they are not repeated here.
 */
export function StudentDashboardHero({
  dayName,
  dateStr,
  timeStr,
  greeting,
  firstName,
  facultyLogoUrl,
  facultyName,
  facultyShortName,
  universityName,
  universityShortName,
}: StudentDashboardHeroProps) {
  const { t, i18n } = useTranslation(["dashboard", "common"]);
  const isCyrl = i18n.language === "sr-Cyrl";
  const label = (text: string | null | undefined) =>
    text ? (isCyrl ? latinToCyrillic(text) : text) : null;
  const shortLabel = (short: string | null | undefined, full: string | null | undefined) => {
    const s = short ?? (full ? nameInitials(full) : null);
    return label(s);
  };
  const hasInstitution = Boolean(facultyName || facultyShortName || universityName || universityShortName);

  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-linear-to-b from-ink-300 to-ink-200 shadow-sm">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 size-80 rounded-full bg-primary-300/10 blur-3xl" />

      <div className="grid gap-7 p-5 sm:p-7 lg:p-9 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] xl:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest text-txt-3">
            <span aria-hidden="true" className="h-px w-4 bg-current" />
            <span>{dayName} · {dateStr} · {timeStr}</span>
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-good tz-pulse" />
          </div>

          <h1 className="mt-5 max-w-2xl font-display text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.04] tracking-tight text-txt-1">
            <span className="font-medium text-txt-3">{greeting},</span> {firstName}.
          </h1>

          {hasInstitution ? (
            <div className="mt-6 flex max-w-xl items-center gap-3 border-t border-border/60 pt-5">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-ink-200">
                {facultyLogoUrl ? (
                  <img src={facultyLogoUrl} alt={facultyName ?? "Faculty logo"} className="faculty-logo h-7 w-auto max-w-8 object-contain" />
                ) : (
                  <BookOpen size={17} className="text-primary-300" />
                )}
              </span>
              <span className="min-w-0">
                {(universityName || universityShortName) ? (
                  <span className="block truncate text-xs text-txt-3">
                    {label(universityName) ?? shortLabel(universityShortName, universityName)}
                  </span>
                ) : null}
                {(facultyName || facultyShortName) ? (
                  <span className="block truncate text-sm font-semibold text-txt-1">
                    {label(facultyName) ?? shortLabel(facultyShortName, facultyName)}
                  </span>
                ) : null}
              </span>
            </div>
          ) : null}
        </div>

        <div className="hidden sm:block">
          <DashboardHeroActions
            actions={[
              { label: t("common:nav.scanQr"), meta: t("student.heroScanMeta"), icon: Icons.scan, to: "/dashboard/scan" },
              { label: t("common:nav.myQr"), meta: t("student.heroMyQrMeta"), icon: Icons.qrCode, to: "/dashboard/my-qr" },
            ]}
          />
        </div>
      </div>
    </section>
  );
}
