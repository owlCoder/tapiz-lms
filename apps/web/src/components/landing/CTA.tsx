import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ArrowRight } from "./LandingIcons";

export function CTA() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative w-full pb-18 px-6 overflow-hidden" style={{ background: "var(--color-ink-000)" }}>
      {/* Grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          opacity: 0.5,
        }}
      />
      {/* Cyan top stripe */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "var(--color-primary-300)" }} />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center gap-10">
        <div>
          <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 16 }}>// POZIV NA AKCIJU</div>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2rem, 5vw, 3.25rem)",
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
              color: "var(--color-txt-1)",
              marginBottom: 16,
            }}
          >
            Spremni za digitalnu<br />
            <span style={{ color: "var(--color-primary-300)" }}>evidenciju?</span>
          </h2>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--color-txt-3)", maxWidth: 440, margin: "0 auto 32px", lineHeight: 1.7 }}>
            Pridružite se već stotinama korisnika koji su pojednostavili evidenciju prisustva i bodova.
          </p>
          {!isLoading && (
            isAuthenticated ? (
              <Link
                to={user?.role === "assistant" ? "/assistant" : "/dashboard"}
                className="btn-primary gap-2 text-sm"
              >
                Prelazak na dashboard <ArrowRight />
              </Link>
            ) : (
              <div className="flex gap-3 justify-center flex-wrap">
                <Link to="/register" className="btn-primary gap-2 text-sm">
                  Kreirajte nalog <ArrowRight />
                </Link>
                <Link to="/login" className="btn-secondary gap-2 text-sm">
                  Imam nalog
                </Link>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}
