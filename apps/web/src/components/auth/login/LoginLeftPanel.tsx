// Grid Brutalism auth left panel — dark grid bg, big display headline, stat block
import { } from "react";

export default function LoginLeftPanel() {
  return (
    <div
      className="hidden lg:flex lg:w-[46%] flex-col justify-between relative overflow-hidden auth-panel-bg"
      style={{
        borderRight: "1px solid var(--color-border)",
        background: "var(--color-ink-200)",
        backgroundImage:
          "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Cyan top stripe */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "var(--color-primary-300)" }} />

      {/* Brand */}
      <div
        className="relative z-10 flex items-center gap-3"
        style={{ padding: "32px 40px", animation: "var(--animate-fade-in-down)" }}
      >
        <div style={{
          width: 44,
          height: 44,
          background: "var(--color-primary-300)",
          display: "grid",
          placeItems: "center",
          color: "#000",
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 24,
          boxShadow: "4px 4px 0 0 var(--color-signal-400)",
          flexShrink: 0,
        }}>T</div>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--color-txt-1)" }}>TAPIZ</div>
          <div className="kicker" style={{ marginTop: 2 }}>academic operations · v2.6</div>
        </div>
      </div>

      {/* Center pitch */}
      <div
        className="relative z-10 flex-1 flex flex-col justify-center"
        style={{ padding: "0 40px 24px", animation: "var(--animate-scale-in)", animationDelay: "100ms" }}
      >
        <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 16 }}>// WELCOME BACK</div>
        <h1 style={{
          fontFamily: "var(--font-display)",
          fontSize: 52,
          fontWeight: 600,
          letterSpacing: "-0.04em",
          lineHeight: 1.0,
          margin: "0 0 16px",
          color: "var(--color-txt-1)",
        }}>
          Prisustvo.<br/>
          Bodovi.<br/>
          <span style={{ color: "var(--color-primary-300)" }}>Sve na jednom</span><br/>
          mestu.
        </h1>
        <p style={{ color: "var(--color-txt-2)", fontSize: 14, maxWidth: 380, lineHeight: 1.6, marginBottom: 32 }}>
          QR sken za 2 sekunde, automatsko bodovanje, kalendar svih sesija — od asistenta do dekanata.
        </p>

        {/* Stat block */}
        <div style={{
          border: "1px solid var(--color-border-hi)",
          background: "var(--color-ink-300)",
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          maxWidth: 460,
        }}>
          {[["ETF · 248 grupa","142 sesija/dan"],["FON · 91 grupa","58 sesija/dan"],["PMF · 67 grupa","34 sesija/dan"]].map(([a,b],i)=>(
            <div key={i} style={{ padding: "14px 16px", borderLeft: i > 0 ? "1px solid var(--color-border)" : "none" }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 13, color: "var(--color-txt-1)" }}>{a}</div>
              <div className="kicker" style={{ marginTop: 4 }}>{b}</div>
            </div>
          ))}
        </div>

        {/* Feature chips */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 20 }}>
          {["QR skeniranje","Bodovne tabele","Statistike","2FA sigurnost","Centralizovani pristup"].map((f,i)=>(
            <span key={i} style={{
              padding: "4px 10px",
              border: "1px solid var(--color-border-hi)",
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "var(--color-txt-3)",
              background: "var(--color-ink-300)",
            }}>{f}</span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div
        className="relative z-10"
        style={{
          padding: "16px 40px",
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          animation: "var(--animate-fade-in-up)",
          animationDelay: "300ms",
        }}
      >
        <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--color-txt-4)" }}>
          © 2026 TAPIZ.SITE
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)" }}>
          <span style={{ width: 6, height: 6, background: "var(--color-good)" }} className="tz-pulse" />
          STATUS · OPERATIONAL
        </span>
      </div>

      {/* Decorative vertical bars */}
      <div style={{ position: "absolute", right: 28, top: "50%", transform: "translateY(-50%)", display: "flex", gap: 4, pointerEvents: "none" }}>
        {[0,1,2].map(i=>(
          <div key={i} style={{
            width: 3,
            height: 80 + i * 20,
            background: "var(--color-primary-300)",
            opacity: 0.12 + i * 0.12,
          }}/>
        ))}
      </div>
    </div>
  );
}
