import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { STEPS, defaultForm, validateStep, generateEmail, type RegisterForm } from "../../utils/register";
import { Step0, Step1, Step2 } from "../../components/auth/RegisterSteps";
import { CheckCircle, Check, Alert, ArrowLeft, ArrowRight } from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegisterForm>(defaultForm);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);

  const set = (k: string, v: string) => {
    setForm(p => {
      const next = { ...p, [k]: v };
      if (!emailManuallyEdited && ["lastName", "smer", "indexNumber", "enrollmentYear"].includes(k)) {
        const auto = generateEmail(
          k === "lastName" ? v : next.lastName,
          k === "smer" ? v : next.smer,
          k === "indexNumber" ? v : next.indexNumber,
          k === "enrollmentYear" ? v : next.enrollmentYear,
        );
        return { ...next, email: auto };
      }
      return next;
    });
  };

  const setEmail = (v: string) => {
    setEmailManuallyEdited(true);
    setForm(p => ({ ...p, email: v }));
  };

  const progressPct = ((step + (success ? 1 : 0)) / STEPS.length) * 100;

  const handleNext = () => { const err = validateStep(step, form); if (err) { setError(err); return; } setError(""); setStep(s => s + 1); };
  const handleBack = () => { setError(""); setStep(s => s - 1); };

  const handleSubmit = async () => {
    const err = validateStep(2, form); if (err) { setError(err); return; }
    setError(""); setLoading(true);
    try {
      const grupaNum = form.grupa.trim() ? parseInt(form.grupa) : null;
      await authService.register({ smer: form.smer, indexNumber: parseInt(form.indexNumber), enrollmentYear: parseInt(form.enrollmentYear), lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim().toLowerCase(), password: form.password, grupa: grupaNum });
      setSuccess(true); setTimeout(() => navigate("/login"), 2800);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Greška pri registraciji"); setLoading(false);
    }
  };

  if (success) return (
    <div style={{ minHeight: "100vh", background: "var(--color-ink-100)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        borderTop: "3px solid var(--color-signal-400)",
        padding: "40px 32px",
        width: "100%",
        maxWidth: 400,
        textAlign: "center",
        animation: "var(--animate-scale-in)",
      }}>
        <div style={{
          width: 56,
          height: 56,
          background: "var(--color-signal-400)",
          display: "grid",
          placeItems: "center",
          margin: "0 auto 20px",
          color: "#000",
        }}>
          <CheckCircle size={28} />
        </div>
        <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 8 }}>// NALOG KREIRAN</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, letterSpacing: "-0.03em", margin: "0 0 8px", color: "var(--color-txt-1)" }}>
          Dobrodošli!
        </h2>
        <p style={{ fontSize: 13, color: "var(--color-txt-2)", marginBottom: 24 }}>
          Uspešno ste se registrovali. Za trenutak ćete biti preusmereni na prijavu.
        </p>
        <div style={{ height: 2, background: "var(--color-ink-400)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: "var(--color-primary-300)", animation: "progress-fill 2.8s linear both" }} />
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "var(--color-ink-100)" }}>

      {/* ── Left brand panel ─────────────────────────────────── */}
      <div
        className="hidden lg:flex lg:w-[46%] flex-col"
        style={{
          borderRight: "1px solid var(--color-border)",
          background: "var(--color-ink-200)",
          backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top cyan stripe */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "var(--color-primary-300)" }} />

        {/* Brand block */}
        <div style={{
          padding: "32px 40px",
          display: "flex",
          alignItems: "center",
          gap: 14,
          animation: "var(--animate-fade-in-down)",
        }}>
          <div style={{
            width: 44, height: 44,
            background: "var(--color-primary-300)",
            display: "grid", placeItems: "center",
            color: "#000",
            fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24,
            boxShadow: "4px 4px 0 0 var(--color-signal-400)",
            flexShrink: 0,
          }}>T</div>
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--color-txt-1)" }}>TAPIZ</div>
            <div className="kicker" style={{ marginTop: 2 }}>academic operations · v2.6</div>
          </div>
        </div>

        {/* Center — step wizard */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 40px 24px", animation: "var(--animate-scale-in)", animationDelay: "100ms" }}>
          <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 20 }}>// NEW ACCOUNT · {step + 1} OD {STEPS.length}</div>
          <h1 style={{
            fontFamily: "var(--font-display)",
            fontSize: 48,
            fontWeight: 600,
            letterSpacing: "-0.04em",
            lineHeight: 1.05,
            margin: "0 0 14px",
            color: "var(--color-txt-1)",
          }}>
            Registracija.<br />
            <span style={{ color: "var(--color-primary-300)" }}>Brzo i sigurno.</span>
          </h1>
          <p style={{ color: "var(--color-txt-2)", fontSize: 13, maxWidth: 380, lineHeight: 1.6, marginBottom: 32 }}>
            Pristup samo za studente sa UNS akademskom adresom. Verifikacija u 3 koraka.
          </p>

          {/* Steps */}
          <div style={{ display: "flex", flexDirection: "column", gap: 0, border: "1px solid var(--color-border-hi)", maxWidth: 400 }}>
            {STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <div
                  key={i}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "40px 1fr",
                    alignItems: "center",
                    borderBottom: i < STEPS.length - 1 ? "1px solid var(--color-border)" : "none",
                    background: current ? "var(--color-ink-300)" : done ? "transparent" : "transparent",
                    borderLeft: current ? "3px solid var(--color-primary-300)" : done ? "3px solid var(--color-signal-400)" : "3px solid transparent",
                  }}
                >
                  <div style={{
                    display: "grid",
                    placeItems: "center",
                    width: 40, height: 40,
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    color: done ? "var(--color-signal-400)" : current ? "var(--color-primary-300)" : "var(--color-txt-4)",
                    borderRight: "1px solid var(--color-border)",
                  }}>
                    {done ? <Check size={14} /> : pad(i + 1)}
                  </div>
                  <div style={{ padding: "10px 14px" }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: current || done ? 600 : 400,
                      color: current ? "var(--color-txt-1)" : done ? "var(--color-txt-2)" : "var(--color-txt-3)",
                    }}>{s.label}</div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-4)", marginTop: 2 }}>{s.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding: "16px 40px",
          borderTop: "1px solid var(--color-border)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          animation: "var(--animate-fade-in-up)",
          animationDelay: "300ms",
        }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.15em", color: "var(--color-txt-4)" }}>
            © 2026 TAPIZ.SITE
          </span>
          <Link
            to="/login"
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              letterSpacing: "0.12em",
              color: "var(--color-primary-300)",
              textDecoration: "none",
              borderBottom: "1px solid var(--color-primary-300)",
              paddingBottom: 1,
            }}
          >PRIJAVITE SE →</Link>
        </div>

        {/* Decorative vertical bars */}
        <div style={{ position: "absolute", right: 28, top: "50%", transform: "translateY(-50%)", display: "flex", gap: 4, pointerEvents: "none" }}>
          {[0, 1, 2].map(i => (
            <div key={i} style={{
              width: 3,
              height: 80 + i * 20,
              background: "var(--color-primary-300)",
              opacity: 0.12 + i * 0.12,
            }} />
          ))}
        </div>
      </div>

      {/* ── Right form panel ─────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--color-ink-100)", borderLeft: "1px solid var(--color-border)" }}>
        {/* Progress bar */}
        <div style={{ height: 2, background: "var(--color-ink-400)", flexShrink: 0 }}>
          <div style={{ height: 2, width: `${progressPct}%`, background: "var(--color-primary-300)", transition: "width 0.4s ease" }} />
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "32px 24px" }}>

          {/* Mobile: logo + steps */}
          <div className="lg:hidden" style={{ marginBottom: 28, textAlign: "center", animation: "var(--animate-fade-in-down)" }}>
            <div style={{
              width: 44, height: 44,
              background: "var(--color-primary-300)",
              display: "grid", placeItems: "center",
              color: "#000",
              fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 22,
              boxShadow: "3px 3px 0 0 var(--color-signal-400)",
              margin: "0 auto 12px",
            }}>T</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, color: "var(--color-txt-1)" }}>TAPIZ</div>
            <div className="kicker" style={{ marginTop: 4 }}>Registracija naloga</div>
          </div>

          <div style={{ width: "100%", maxWidth: 440 }}>
            {/* Step header */}
            <div style={{ marginBottom: 28 }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 14 }} className="lg:hidden">
                {STEPS.map((_, i) => (
                  <div key={i} style={{
                    height: 2,
                    flex: 1,
                    background: i <= step ? "var(--color-primary-300)" : "var(--color-ink-400)",
                    transition: "background 0.3s",
                  }} />
                ))}
              </div>
              <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 6 }}>
                KORAK {pad(step + 1)} OD {pad(STEPS.length)}
              </div>
              <h1 style={{
                fontFamily: "var(--font-display)",
                fontSize: 26,
                fontWeight: 700,
                letterSpacing: "-0.03em",
                margin: 0,
                color: "var(--color-txt-1)",
              }}>
                {step === 0 && "Podaci o studiranju"}
                {step === 1 && "Lični podaci"}
                {step === 2 && "Zaštita naloga"}
              </h1>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-3)", marginTop: 6 }}>
                {step === 0 && "Unesite vaš smer, broj i godinu indeksa"}
                {step === 1 && "Ime, prezime i UNS email adresa"}
                {step === 2 && "Izaberite jaku lozinku za vaš nalog"}
              </p>
            </div>

            {error && (
              <div style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: "12px 14px",
                background: "rgba(255,122,77,.08)",
                border: "1px solid rgba(255,122,77,.25)",
                borderLeft: "3px solid var(--color-warn)",
                marginBottom: 20,
                animation: "var(--animate-fade-in-up)",
              }}>
                <span style={{ color: "var(--color-warn)", flexShrink: 0, marginTop: 1 }}><Alert size={14} /></span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--color-warn)" }}>{error}</span>
              </div>
            )}

            {step === 0 && <Step0 form={form} set={set} />}
            {step === 1 && <Step1 form={form} set={set} setEmail={setEmail} />}
            {step === 2 && <Step2 form={form} set={set} showPw={showPw} setShowPw={setShowPw} showConfirm={showConfirm} setShowConfirm={setShowConfirm} />}

            <div style={{ marginTop: 24, display: "flex", gap: 10, justifyContent: step > 0 ? "space-between" : "flex-end" }}>
              {step > 0 && <Button variant="secondary" onClick={handleBack} size="lg" icon={<ArrowLeft size={14} />}>Nazad</Button>}
              {step < 2 ? (
                <Button variant="primary" onClick={handleNext} size="lg" iconRight={<ArrowRight size={14} />} className="ml-auto">Dalje</Button>
              ) : (
                <Button variant="primary" size="lg" onClick={handleSubmit} loading={loading} icon={<Check size={14} />} className="ml-auto">
                  {loading ? "Kreiranje naloga..." : "Kreiraj nalog"}
                </Button>
              )}
            </div>

            <p style={{ marginTop: 20, textAlign: "center", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--color-txt-3)" }} className="lg:hidden">
              Već imate nalog?{" "}
              <Link to="/login" style={{ color: "var(--color-primary-300)", borderBottom: "1px solid var(--color-primary-300)", paddingBottom: 1 }}>
                Prijavite se
              </Link>
            </p>
          </div>
        </div>

        {/* Bottom footer */}
        <div style={{
          borderTop: "1px solid var(--color-border)",
          padding: "12px 24px",
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "var(--color-txt-4)",
          letterSpacing: "0.12em",
        }}>
          <span>FORM_ID · REGISTRACIJA</span>
          <span>ENCRYPTED · TLS 1.3</span>
        </div>
      </div>
    </div>
  );
}
