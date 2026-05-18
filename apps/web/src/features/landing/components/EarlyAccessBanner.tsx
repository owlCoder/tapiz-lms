import { useState } from "react";
import { Link } from "react-router-dom";

const PERKS = [
  "Besplatno tokom beta faze",
  "Prioritetna podrška",
  "Rani pristup novim funkcijama",
  "Bez kreditne kartice",
];

export function EarlyAccessBanner() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  };

  return (
    <section style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }} className="py-20 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

          {/* Left copy */}
          <div>
            <span
              className="inline-block text-[11px] font-bold tracking-wider mb-4 px-3 py-1"
              style={{ color: "var(--color-primary-300)", background: "color-mix(in srgb, var(--color-primary-300) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 25%, transparent)" }}
            >
              RANI PRISTUP
            </span>
            <h2
              className="text-[clamp(1.5rem,3vw,2.4rem)] font-black tracking-tight leading-tight mb-4"
              style={{ color: "var(--color-txt-1)" }}
            >
              Budite prvi koji<br />
              <span style={{ color: "var(--color-primary-300)" }}>digitalizuju evidenciju.</span>
            </h2>
            <p className="text-sm leading-relaxed mb-6" style={{ color: "var(--color-txt-3)" }}>
              Tapiz je u aktivnom razvoju. Prijavite se za rani pristup i dobijte besplatnu licencu dok je platforma u beta fazi.
            </p>
            <ul className="flex flex-col gap-2.5">
              {PERKS.map((perk, i) => (
                <li key={i} className="flex items-center gap-2.5 text-sm" style={{ color: "var(--color-txt-2)" }}>
                  <span style={{ color: "var(--color-primary-300)" }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
          </div>

          {/* Right form */}
          <div className="p-8" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
            {sent ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center"
                  style={{ background: "color-mix(in srgb, var(--color-primary-300) 15%, transparent)", color: "var(--color-primary-300)" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold mb-2" style={{ color: "var(--color-txt-1)" }}>Prijava primljena!</h3>
                <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
                  Kontaktiraćemo vas čim otvorimo rani pristup za vašu instituciju.
                </p>
              </div>
            ) : (
              <>
                <h3 className="text-base font-bold mb-1" style={{ color: "var(--color-txt-1)" }}>Prijavite se za rani pristup</h3>
                <p className="text-[13px] mb-5" style={{ color: "var(--color-txt-3)" }}>
                  Unesite email vaše institucije ili lični kontakt.
                </p>
                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@university.ac.rs"
                    className="w-full px-4 py-3 text-sm outline-none transition-all"
                    style={{
                      background: "var(--color-ink-200)",
                      border: "1px solid var(--color-border-hi)",
                      color: "var(--color-txt-1)",
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = "var(--color-primary-300)")}
                    onBlur={(e) => (e.currentTarget.style.borderColor = "var(--color-border-hi)")}
                  />
                  <button type="submit" className="btn-primary w-full py-3 justify-center">
                    Zatraži rani pristup
                  </button>
                </form>
                <p className="text-[11px] mt-4 text-center" style={{ color: "var(--color-txt-4)" }}>
                  Ili{" "}
                  <Link to="/register" className="underline" style={{ color: "var(--color-primary-300)" }}>
                    kreirajte nalog odmah
                  </Link>
                  {" "}— besplatno.
                </p>
              </>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
