// Student page showing a personal, auto-refreshing identity QR code ("Moj QR")
// that an assistant can scan to record the student's attendance.
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "../../../features/attendance";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader, InfoBanner, FormError, Skeleton, QrCode } from "@tapizlabs/ui";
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
    <Layout wide>
      <div className="space-y-5">
        <div className="animate-fade-in-up">
          <PageHeader
            icon={<QrCode size={18} className="text-primary-600 mt-1" />}
            title={t("myQr.page.title")}
            subtitle={t("myQr.page.subtitle")}
          />
        </div>

        <InfoBanner text={t("myQr.page.info")} />

        <div className="md:max-w-sm md:mx-auto card flex flex-col items-center gap-4 py-8 animate-scale-in [animation-delay:80ms]">
          {isLoading && <Skeleton className="h-64 w-64 rounded-xl" />}

          {isError && <FormError message={t("myQr.page.loadError")} />}

          {qrDataUrl && !isError && (
            <>
              <img
                src={qrDataUrl}
                alt={t("myQr.page.title")}
                className="h-64 w-64 rounded-xl bg-white p-2"
              />
              <div className="text-center">
                <p className="font-semibold text-base text-txt-1">
                  {user?.firstName} {user?.lastName}
                </p>
                {secondsLeft !== null && (
                  <p className="text-xs text-txt-3 mt-1">
                    {secondsLeft > 0
                      ? t("myQr.page.refreshesIn", { seconds: secondsLeft })
                      : t("myQr.page.refreshing")}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <p className="md:max-w-sm md:mx-auto text-xs text-txt-3 text-center animate-fade-in-up [animation-delay:160ms]">
          {t("myQr.page.hint")}
        </p>
      </div>
    </Layout>
  );
}
