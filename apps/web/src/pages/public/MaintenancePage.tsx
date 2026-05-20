// Full-screen maintenance mode page shown to non-activating users.
import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useMaintenance } from "../../features/dashboard/hooks/useMaintenance";
import { LogoMark } from "../../shared/components/icons";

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
      <div className="bg-white/10 rounded-xl px-4 py-2 text-center">
        <span className="text-2xl font-bold font-mono text-white">{pad(m)}</span>
        <p className="text-[10px] text-white/60 mt-0.5">{minLabel}</p>
      </div>
      <span className="text-xl text-white/50 font-bold mb-4">:</span>
      <div className="bg-white/10 rounded-xl px-4 py-2 text-center">
        <span className="text-2xl font-bold font-mono text-white">{pad(s)}</span>
        <p className="text-[10px] text-white/60 mt-0.5">{secLabel}</p>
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
      className="fixed inset-0 flex flex-col items-center justify-center px-6 text-center overflow-hidden"
      style={{ background: "linear-gradient(135deg, var(--color-primary-900,#1e1b4b) 0%, var(--color-primary-700,#4338ca) 100%)" }}
    >
        <div className="absolute top-0 left-0 w-64 h-64 rounded-full opacity-10 bg-white -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full opacity-10 bg-white translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-4" style={{ animation: "var(--animate-fade-in-up,fadeIn 0.4s ease)" }}>
        <div className="flex justify-center">
          <div className="track">
            <div className="pulse-line" />
            <div className="sliding-logo">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center">
                <LogoMark size={40} bgFill="transparent" bgOpacity={0} />
              </div>
            </div>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white leading-tight">{t("maintenance.title")}</h1>
          <p className="text-white/70 text-sm mt-2 leading-relaxed text-justify">
            {t("maintenance.description")}
            <br/><br/>
            {t("maintenance.redirect")}
          </p>
        </div>

        {expiresAt && (
          <div>
            <p className="text-xs text-white/50 mb-1">{t("maintenance.estimatedTime")}</p>
            <Countdown expiresAt={expiresAt} minLabel={t("maintenance.min")} secLabel={t("maintenance.sec")} />
          </div>
        )}
      </div>
    </div>
  );
}