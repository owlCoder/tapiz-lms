// Attendance by QR for students: the camera, and a floating button that shows their own code.
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, QrCode } from "@tapizlabs/ui";
import { MyCodeDialog, ScanViewfinder, useQrScanner } from "../../../features/attendance";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";

export default function QrPage() {
  const { t } = useNamespace("misc");
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const scanner = useQrScanner();
  const subjectId = searchParams.get("subjectId");
  const showsCode = searchParams.has("code");

  // Once the browser has permission there is nothing to confirm, so the camera starts by itself.
  const { start } = scanner;
  useEffect(() => {
    let cancelled = false;
    if (!showsCode) {
      void navigator.permissions?.query({ name: "camera" as PermissionName })
        .then((status) => { if (!cancelled && status.state === "granted") void start(); })
        .catch(() => {});
    }
    return () => { cancelled = true; };
    // Only on arrival: restarting after the code is closed would surprise.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showCode = (show: boolean) => {
    if (show) scanner.stop();
    setSearchParams((current) => {
      if (show) current.set("code", "1");
      else current.delete("code");
      return current;
    }, { replace: true });
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <ScreenTitle title={t("scan.page.title")} subtitle={t("scan.page.subtitle")}>
        {subjectId && (
          <Link to={`/dashboard?tab=attendance&subjectId=${encodeURIComponent(subjectId)}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-txt-2">
            <ArrowLeft size={16} aria-hidden />{t("notFound.back")}
          </Link>
        )}
      </ScreenTitle>

      <ScanViewfinder scanner={scanner} />

      <button
        type="button"
        data-help="actions"
        onClick={() => showCode(true)}
        className="fixed bottom-24 right-4 z-30 inline-flex min-h-14 cursor-pointer items-center gap-2 rounded-full bg-(--tapiz-selected) px-5 text-base font-semibold text-(--tapiz-selected-fg) shadow-lg lg:bottom-8 lg:right-8"
      >
        <QrCode size={20} aria-hidden />{t("myQr.page.title")}
      </button>

      {showsCode && <MyCodeDialog name={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim()} onClose={() => showCode(false)} />}
    </div>
  );
}
