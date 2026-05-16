import { Link } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { ArrowRight } from "./LandingIcons";

export function CTA() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative w-full pb-18 px-6 overflow-hidden bg-ink-000">
      {/* Grid pattern */}
      <div
        className="absolute inset-0 pointer-events-none opacity-50 bg-size-[24px_24px]"
        style={{
          backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
        }}
      />
      {/* Cyan top stripe */}
      <div className="absolute top-0 left-0 right-0 h-px bg-primary-300" />
      <br />
      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center gap-10">
        <div>
          <div className="kicker text-primary-300! mb-4">// deli vas samo jedan klik</div>
          <h2 className="font-display text-[clamp(2rem,5vw,3.25rem)] font-bold tracking-[-0.04em] leading-[1.05] text-txt-1 mb-4">
            Spremni za digitalnu<br />
            <span className="text-primary-300">evidenciju?</span>
          </h2>
          <p className="font-mono text-xs text-txt-3 max-w-110 mx-auto mb-8 leading-[1.7]">
            Pridružite se vec stotinama korisnika koji su pojednostavili evidenciju prisustva i bodova.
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