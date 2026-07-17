// Full-screen page shown while the browser has no network connection.
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { WifiOff } from "@tapizlabs/ui";
import { CometDodge } from "../../features/offline";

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
    <div
      className="fixed inset-0 flex flex-col items-center justify-center gap-5 px-6 py-8 text-center overflow-hidden text-txt-1"
      style={{
        background:
          "radial-gradient(38rem 28rem at 8% -6%, color-mix(in srgb, var(--color-primary-300) 13%, transparent), transparent), radial-gradient(32rem 26rem at 100% 4%, color-mix(in srgb, var(--color-signal-400) 9%, transparent), transparent), var(--color-ink-000)",
      }}
    >
      <div
        className="absolute top-0 left-0 w-64 h-64 rounded-full opacity-40 -translate-x-1/2 -translate-y-1/2 pointer-events-none blur-3xl"
        style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-primary-300) 40%, transparent), transparent 65%)" }}
      />
      <div
        className="absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-30 translate-x-1/3 translate-y-1/3 pointer-events-none blur-3xl"
        style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-signal-400) 30%, transparent), transparent 65%)" }}
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-3" style={{ animation: "var(--animate-fade-in-up,fadeIn 0.4s ease)" }}>
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center border border-border bg-ink-200/70 backdrop-blur-sm">
          <WifiOff size={30} className="text-txt-2" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-txt-1 leading-tight font-display">{t("offline.title")}</h1>
        <p className="text-txt-2 text-sm leading-relaxed">{t("offline.description")}</p>
      </div>

      <div className="relative z-10 w-full max-w-sm">
        <CometDodge />
      </div>
    </div>
  );
}
