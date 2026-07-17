// Full-screen maintenance mode page shown to non-activating users.
import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useMaintenance } from "../../features/dashboard/hooks/useMaintenance";
import { EcosystemLogoMark } from "../../shared/components/ui/EcosystemLogoMark";
import { CometDodge } from "../../features/offline";

function pad(n: number) { return String(n).padStart(2, "0"); }

function Countdown({ expiresAt, minLabel, secLabel }: { expiresAt: number; minLabel: string; secLabel: string }) {
  const [remaining, setRemaining] = useState(0);
  const expiresAtRef = useRef(expiresAt);

  useEffect(() => {
    expiresAtRef.current = expiresAt;
  }, [expiresAt]);

  useEffect(() => {
    const updateRemaining = () => {
      setRemaining(Math.max(0, expiresAtRef.current - Date.now()));
    };
    updateRemaining();
    const id = setInterval(updateRemaining, 1000);
    return () => clearInterval(id);
  }, []);

  const m = Math.floor(remaining / 60_000);
  const s = Math.floor((remaining % 60_000) / 1000);

  return (
    <div className="flex items-center justify-center gap-2 mt-2">
      <div className="rounded-xl px-4 py-2 text-center border border-border bg-ink-200/70 backdrop-blur-sm">
        <span className="text-2xl font-bold text-txt-1">{pad(m)}</span>
        <p className="text-[10px] text-txt-3 mt-0.5">{minLabel}</p>
      </div>
      <span className="text-xl text-txt-3 font-bold mb-4">:</span>
      <div className="rounded-xl px-4 py-2 text-center border border-border bg-ink-200/70 backdrop-blur-sm">
        <span className="text-2xl font-bold text-txt-1">{pad(s)}</span>
        <p className="text-[10px] text-txt-3 mt-0.5">{secLabel}</p>
      </div>
    </div>
  );
}

export default function MaintenancePage() {
  const { t } = useTranslation("misc");
  const { expiresAt } = useMaintenance();

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center gap-6 px-6 py-10 text-center overflow-y-auto text-txt-1"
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

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-4" style={{ animation: "var(--animate-fade-in-up,fadeIn 0.4s ease)" }}>
        <div className="flex justify-center">
          <div className="track">
            <div className="pulse-line" />
            <div className="sliding-logo">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center border border-border bg-ink-200/70 backdrop-blur-sm">
                <EcosystemLogoMark variant="lms" size={40} />
              </div>
            </div>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-txt-1 leading-tight font-display">{t("maintenance.title")}</h1>
          <p className="text-txt-2 text-sm mt-2 leading-relaxed text-justify">
            {t("maintenance.description")}
            <br/><br/>
            {t("maintenance.redirect")}
          </p>
        </div>

        {expiresAt && (
          <div>
            <p className="text-xs text-txt-3 mb-1">{t("maintenance.estimatedTime")}</p>
            <Countdown expiresAt={expiresAt} minLabel={t("maintenance.min")} secLabel={t("maintenance.sec")} />
          </div>
        )}
      </div>

      <div className="relative z-10 flex w-full max-w-sm flex-col items-center gap-3">
        <p className="text-txt-3 text-xs max-w-xs">{t("maintenance.gameIntro")}</p>
        <CometDodge />
      </div>
    </div>
  );
}

