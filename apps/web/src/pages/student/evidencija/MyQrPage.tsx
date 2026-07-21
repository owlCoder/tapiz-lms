// Student page showing a personal, auto-refreshing identity QR code ("Moj QR")
// that an assistant can scan to record the student's attendance.
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "../../../features/attendance";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { InfoBanner, FormError, Skeleton, QrCode } from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { buildQrDataUrl } from "../../../utils/qrDataUrl";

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

        <InfoBanner text={t("myQr.page.info")} />

        <section className="relative isolate mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-5 shadow-sm animate-scale-in [animation-delay:80ms] sm:p-7">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
            <QrCode className="absolute -right-9 -top-10 h-40 w-40 rotate-12 opacity-[0.065]" />
            <QrCode className="absolute -bottom-10 -left-8 h-28 w-28 -rotate-12 opacity-[0.04]" />
          </div>

          <div className="relative z-10 grid min-h-90 items-center gap-8 md:grid-cols-[minmax(0,300px)_1fr]">
            <div className="flex justify-center">
              {isLoading ? <Skeleton className="h-68 w-68 rounded-2xl" /> : null}
              {isError ? <FormError message={t("myQr.page.loadError")} /> : null}
              {qrDataUrl && !isError ? (
                <div className="rounded-2xl border border-border/60 bg-white p-3 shadow-lg">
                  <img
                    src={qrDataUrl}
                    alt={t("myQr.page.title")}
                    className="h-64 w-64 rounded-xl"
                  />
                </div>
              ) : null}
            </div>

            <div className="text-center md:text-left">
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary-300/18 bg-primary-300/9 text-primary-300 md:mx-0">
                <QrCode size={21} />
              </span>
              <p className="text-lg font-semibold text-txt-1">
                {user?.firstName} {user?.lastName}
              </p>
              {secondsLeft !== null ? (
                <p aria-live="polite" className="mt-2 inline-flex rounded-full border border-primary-300/18 bg-primary-300/8 px-3 py-1.5 text-xs font-medium text-primary-300">
                  {secondsLeft > 0
                    ? t("myQr.page.refreshesIn", { seconds: secondsLeft })
                    : t("myQr.page.refreshing")}
                </p>
              ) : null}
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-txt-3">
                {t("myQr.page.hint")}
              </p>
            </div>
          </div>
        </section>
      </div>
  );
}
