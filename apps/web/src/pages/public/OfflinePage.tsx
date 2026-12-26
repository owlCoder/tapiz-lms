// Full-screen page shown while the browser has no network connection.
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { WifiOff } from "@tapizlabs/ui";
import { CometDodge } from "../../features/offline";
import { WeekStrip } from "../../shared/components/ui/WeekStrip";

export default function OfflinePage() {
  const { t } = useTranslation("misc");

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center gap-5 overflow-hidden bg-ink-100 px-6 py-8 text-center text-txt-1">
      <div className="w-full max-w-sm">
        <WeekStrip gap={9} />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-3" style={{ animation: "var(--animate-fade-in-up,fadeIn 0.4s ease)" }}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-ink-200 border-2 border-txt-1">
          <WifiOff size={30} className="text-txt-2" aria-hidden="true" />
        </div>
        <h1 className="font-editorial text-2xl text-txt-1 leading-tight">{t("offline.title")}</h1>
        <p className="text-txt-2 text-sm leading-relaxed">{t("offline.description")}</p>
      </div>

      <div className="relative z-10 w-full max-w-sm">
        <CometDodge />
      </div>
    </div>
  );
}
