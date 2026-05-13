import { useState, useEffect } from "react";
import { Shield, Clock, X, Ban, Check } from "../../../components/icons";
import { useMaintenance } from "../../../hooks/maintenance/useMaintenanceHook";

function pad(n: number) { return String(n).padStart(2, "0"); }

export function MaintenancePanel({ userId }: { userId: number }) {
  const { isActive, expiresAt, start, stop } = useMaintenance();
  const [duration, setDuration] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!isActive || !expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isActive, expiresAt]);

  const remM = Math.floor(remaining / 60_000);
  const remS = Math.floor((remaining % 60_000) / 1000);

  return (
    <div style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", padding: "24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <div style={{ width: "100%" }}>
        {/* Icon */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <div style={{
            width: 64, height: 64,
            background: isActive ? "color-mix(in srgb, var(--color-warn) 10%, transparent)" : "var(--color-primary-950)",
            border: `1px solid ${isActive ? "color-mix(in srgb, var(--color-warn) 30%, transparent)" : "var(--color-border-hi)"}`,
            display: "grid", placeItems: "center",
            color: isActive ? "var(--color-warn)" : "var(--color-primary-300)",
            position: "relative",
          }}>
            {isActive ? (
              <>
                <div style={{
                  position: "absolute", inset: 0,
                  border: "1px solid var(--color-warn)",
                  animation: "tz-pulse 1.8s ease-in-out infinite",
                  opacity: 0.4,
                }} />
                <Shield size={28} />
              </>
            ) : (
              <Shield size={28} />
            )}
          </div>
        </div>

        {/* Title */}
        <div className="kicker" style={{ color: isActive ? "var(--color-warn)" : "var(--color-primary-300)", marginBottom: 6 }}>
          {isActive ? "// MAINTANANCE AKTIVAN" : "// SISTEM · ODRŽAVANJE"}
        </div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700, color: "var(--color-txt-1)", margin: "0 0 8px", letterSpacing: "-0.02em" }}>
          {isActive ? "Sistem je u režimu održavanja" : "Režim održavanja sistema"}
        </h2>
        <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-3)", lineHeight: 1.6, marginBottom: 20, maxWidth: 360 }}>
          {isActive
            ? "Svi studenti i ostali korisnici vide obaveštenje o nadogradnji. Vi imate potpuni pristup."
            : "Kada pokrenete režim, korisnici biće preusmereni na stranicu „Sistem u nadogradnji“."}
        </p>

        {isActive ? (
          <>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 16px",
              border: "1px solid color-mix(in srgb, var(--color-warn) 35%, transparent)",
              background: "color-mix(in srgb, var(--color-warn) 8%, transparent)",
              marginBottom: 20,
            }}>
              <Clock size={14} style={{ color: "var(--color-warn)" }} />
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 600, color: "var(--color-warn)" }}>
                Preostalo: {pad(remM)}:{pad(remS)}
              </span>
            </div>
            <button onClick={stop} className="btn-danger w-full justify-center gap-2 py-3">
              <Ban size={16} />
              Zaustavite režim održavanja
            </button>
          </>
        ) : confirm ? (
          <>
            <div style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)", padding: "12px 14px", marginBottom: 16, textAlign: "left" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <div style={{ width: 3, alignSelf: "stretch", background: "var(--color-warn)", flexShrink: 0 }} />
                <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-2)", lineHeight: 1.6 }}>
                  Potvrdite pokretanje u trajanju od <span style={{ color: "var(--color-warn)", fontWeight: 600 }}>{duration} minuta</span>. Svi studenti biće odjavljeni.
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => { start(duration, userId); setConfirm(false); }}
                className="btn-primary flex-1 justify-center gap-2 py-2.5"
              >
                <Check size={14} /> Potvrda
              </button>
              <button onClick={() => setConfirm(false)} className="btn-secondary flex-1 justify-center gap-2 py-2.5">
                <X size={14} /> Odustani
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ width: "100%", marginBottom: 20 }}>
              <div className="kicker" style={{ marginBottom: 8, textAlign: "left" }}>Trajanje (minuta)</div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <input
                  type="range" min={1} max={60} value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  style={{ flex: 1, height: 2, cursor: "pointer", accentColor: "var(--color-primary-300)", background: "var(--color-border-hi)" }}
                />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 13, fontWeight: 700, color: "var(--color-primary-300)", width: 52, textAlign: "right" }}>
                  {duration} min
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span className="kicker">1 min</span>
                <span className="kicker">60 min</span>
              </div>
            </div>
            <button onClick={() => setConfirm(true)} className="btn-primary w-full justify-center gap-2 py-3">
              <Shield size={16} /> Pokrenite režim održavanja
            </button>
          </>
        )}
      </div>
    </div>
  );
}
