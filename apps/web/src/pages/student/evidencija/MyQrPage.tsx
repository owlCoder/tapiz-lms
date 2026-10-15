// Student page showing a personal, auto-refreshing identity QR code ("Moj QR")
// that an assistant can scan to record the student's attendance.
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "../../../features/attendance";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { InfoBanner, FormError, QrCode, User, RefreshCw, Check } from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { buildQrDataUrl } from "../../../utils/qrDataUrl";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

// RefreshCw this long before the token expires so the shown QR is never stale.
const REFRESH_MARGIN_S = 30;

export default function MyQrPage() {
  const { t } = useTranslation("misc");
  const { user } = useAuth();
  const [now, setNow] = useState(() => Date.now());

  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: qk.myQrToken(),
    queryFn: () => attendanceService.myQrToken().then((r) => r.data),
    refetchInterval: (query) => {
      const expiresIn = query.state.data?.expiresIn ?? 120;
      return Math.max(expiresIn - REFRESH_MARGIN_S, 15) * 1000;
    },
    refetchIntervalInBackground: false,
    staleTime: 0,
  });

  const token = data?.token;
  const qrDataUrl = useMemo(() => (token ? buildQrDataUrl(token) : null), [token]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const expiresAt = data ? dataUpdatedAt + data.expiresIn * 1000 : null;
  const secondsLeft = expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : null;

  return (
      <div className="space-y-5">
        <PageHeader
          icon={<QrCode size={18} />}
          title={t("myQr.page.title")}
          subtitle={t("myQr.page.subtitle")}
        />

        {/* On phones the code itself comes first; the explanation is for larger screens. */}
        <div className="hidden sm:block">
          <InfoBanner text={t("myQr.page.info")} />
        </div>

        <section className="relative isolate w-full overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm animate-scale-in [animation-delay:80ms]">
          <div aria-hidden="true" className="absolute -left-24 -top-28 z-0 h-80 w-80 rounded-full bg-primary-300/8 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
            <QrCode className="absolute -right-10 -top-12 h-40 w-40 rotate-12 opacity-[0.08]" />
            <QrCode className="absolute -bottom-12 -left-10 h-40 w-40 -rotate-12 opacity-[0.07]" />
            <QrCode className="absolute bottom-12 left-[58%] h-20 w-20 rotate-6 opacity-[0.04]" />
          </div>

          <div className="relative z-10 grid min-h-105 lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,0.8fr)]">
            <div className="flex items-center justify-center px-6 py-12 sm:px-10">
              {isLoading ? <PageLoadingState /> : null}
              {isError ? <FormError message={t("myQr.page.loadError")} /> : null}
              {qrDataUrl && !isError ? (
                <div className="rounded-3xl border border-border/60 bg-white p-3.5 shadow-xl shadow-black/15">
                  <img
                    src={qrDataUrl}
                    alt={t("myQr.page.title")}
                    className="h-64 w-64 rounded-xl"
                  />
                </div>
              ) : null}
            </div>

            <div className="flex flex-col justify-center gap-3 border-t border-border/50 bg-ink-300/35 p-5 sm:p-6 lg:border-l lg:border-t-0">
              <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-ink-200/80 p-3.5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/8 text-primary-300">
                  <User size={17} />
                </span>
                <span className="text-sm font-semibold text-txt-2">
                  {user?.firstName} {user?.lastName}
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-ink-200/80 p-3.5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/8 text-primary-300">
                  <RefreshCw size={17} className={secondsLeft === 0 ? "animate-spin" : undefined} />
                </span>
                <span aria-live="polite" className="text-sm font-semibold text-txt-2">
                  {secondsLeft !== null && secondsLeft > 0
                    ? t("myQr.page.refreshesIn", { seconds: secondsLeft })
                    : t("myQr.page.refreshing")}
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-ink-200/80 p-3.5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/8 text-primary-300">
                  <Check size={17} />
                </span>
                <span className="text-sm font-semibold leading-snug text-txt-2">{t("myQr.page.hint")}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
  );
}
