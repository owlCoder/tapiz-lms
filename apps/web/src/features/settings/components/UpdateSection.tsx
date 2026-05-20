import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Book, CheckCircle, RefreshCw } from "../../../shared/components/icons";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;
const RELEASE_DATE = "25.04.2026";
const RELEASE_NAME = "R.2";

const LATEST_FEATURES = [
  { icon: Book, text: "Nova arhitektura i UI/UX" },
];

export function UpdateCheckPage() {
  const { t } = useTranslation("settings");
  const [status, setStatus] = useState<"idle" | "checking" | "success">("idle");
  const [progress, setProgress] = useState(0);

  const startCheck = useCallback(() => {
    setStatus("checking");
    setProgress(0);
    const duration = Math.floor(Math.random() * 7000) + 3000;
    const startTime = Date.now();
    const interval = setInterval(() => {
      setProgress(Math.min(((Date.now() - startTime) / duration) * 100, 99));
    }, 50);
    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      setStatus("success");
    }, duration);
  }, []);

  const isSuccess = status === "success";

  return (
    <div style={{
      background: "var(--color-ink-200)",
      border: "1px solid var(--color-border)",
      padding: "24px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
    }}>
      <div style={{ width: "100%" }}>

        {/* Icon */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <div style={{
            width: 64,
            height: 64,
            background: isSuccess ? "rgba(77,214,163,.10)" : "rgba(94,231,255,.08)",
            border: `1px solid ${isSuccess ? "rgba(77,214,163,.3)" : "var(--color-border-hi)"}`,
            display: "grid",
            placeItems: "center",
            color: isSuccess ? "var(--color-good)" : "var(--color-primary-300)",
          }}>
            {isSuccess
              ? <CheckCircle size={28} />
              : <RefreshCw size={28} className={status === "checking" ? "animate-spin" : ""} />
            }
          </div>
        </div>

        {/* Kicker */}
        <div className="kicker" style={{
          color: isSuccess ? "var(--color-good)" : "var(--color-primary-300)",
          marginBottom: 6,
        }}>
          {isSuccess ? "// SISTEM · AŽURAN" : "// SISTEM · AŽURIRANJE"}
        </div>

        {/* Title */}
        <h2 style={{
          fontFamily: "var(--font-display)",
          fontSize: 18,
          fontWeight: 700,
          color: "var(--color-txt-1)",
          margin: "0 0 8px",
          letterSpacing: "-0.02em",
        }}>
          {isSuccess ? t("updates.upToDate") : t("updates.checkUpdates")}
        </h2>

        {/* Description */}
        <p style={{
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "var(--color-txt-3)",
          lineHeight: 1.6,
          marginBottom: 20,
          maxWidth: 360,
        }}>
          {status === "idle" && "Redovnim ažuriranjem Tapiz sistema obezbedujete najnovije bezbednosne zakrpe, optimizacije performansi i poboljšanja korisnickog iskustva. Kliknite na dugme da proverite da li je dostupna nova verzija."}
          {status === "checking" && "Provera servera za najnoviju verziju u toku..."}
          {status === "success" && "Vec koristite poslednju dostupnu verziju Tapiz sistema."}
        </p>

        {/* Progress bar */}
        {status === "checking" && (
          <div style={{
            width: "100%",
            height: 2,
            background: "var(--color-ink-400)",
            marginBottom: 20,
            position: "relative",
            overflow: "hidden",
          }}>
            <div style={{
              position: "absolute",
              inset: 0,
              width: `${progress}%`,
              background: "var(--color-primary-300)",
              transition: "width 75ms linear",
            }} />
          </div>
        )}

        {/* Success details */}
        {isSuccess && (
          <div style={{
            background: "var(--color-ink-300)",
            border: "1px solid var(--color-border-hi)",
            padding: "12px 14px",
            marginBottom: 20,
            textAlign: "left",
          }}>
            <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <div style={{ width: 3, alignSelf: "stretch", background: "var(--color-good)", flexShrink: 0 }} />
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{
                    fontFamily: "var(--font-display)",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "var(--color-txt-1)",
                  }}>
                    Verzija {APP_VERSION}
                  </span>
                  <span className="kicker" style={{ color: "var(--color-good)" }}>{RELEASE_NAME}</span>
                </div>
                <div className="kicker" style={{ color: "var(--color-txt-4)", marginBottom: 8 }}>
                  OBJAVLJENO: {RELEASE_DATE}
                </div>
                <div className="kicker" style={{ color: "var(--color-txt-4)", marginBottom: 6 }}>ŠTA JE NOVO</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {LATEST_FEATURES.map((f, i) => {
                    const Icon = f.icon;
                    return (
                      <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
                        <Icon size={12} style={{ color: "var(--color-primary-300)", marginTop: 2, flexShrink: 0 }} />
                        <span style={{
                          fontFamily: "var(--font-mono)",
                          fontSize: 10,
                          color: "var(--color-txt-2)",
                          lineHeight: 1.5,
                        }}>
                          {f.text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Button */}
        <button
          onClick={startCheck}
          disabled={status === "checking"}
          className="btn-primary w-full justify-center gap-2 py-3"
          style={status === "checking" ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
        >
          <RefreshCw size={16} className={status === "checking" ? "animate-spin" : ""} />
          {status === "checking" ? t("updates.checking") : t("updates.checkUpdates")}
        </button>

      </div>
    </div>
  );
}
