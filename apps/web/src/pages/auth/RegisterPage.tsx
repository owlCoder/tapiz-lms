// Registration page with a multi-step wizard for new student accounts.
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { STEPS, defaultForm, validateStep, generateEmail, type RegisterForm } from "../../utils/register";
import { Step0, Step1, Step2 } from "../../components/auth/RegisterSteps";
import { CheckCircle, LogoMark, Check, Alert, ArrowLeft, ArrowRight } from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";
import { DecorativeIllustration } from "../../components/shared/DecorativeIllustration";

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
      // Auto-generate email if user hasn't manually edited it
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
      await authService.register({ smer: form.smer, indexNumber: parseInt(form.indexNumber), enrollmentYear: parseInt(form.enrollmentYear), lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim().toLowerCase(), password: form.password });
      setSuccess(true); setTimeout(() => navigate("/login"), 2800);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? "Greška pri registraciji"); setLoading(false);
    }
  };

  if (success) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 w-full max-w-sm text-center" style={{ animation: "fade-in-up 0.4s ease both" }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-600" style={{ background: "var(--color-primary-50)" }}>
          <CheckCircle size={32} className="text-primary-700" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Nalog kreiran!</h2>
        <p className="text-sm text-gray-500 mb-6">Uspešno ste se registrovali. Za trenutak ćete biti preusmereni na prijavu.</p>
        <div className="w-full bg-gray-100 rounded-full h-1 overflow-hidden">
          <div className="h-1 rounded-full" style={{ background: "var(--color-primary-700)", width: "100%", animation: "progress-fill 2.8s linear both" }} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* LEFT PANEL – modern, same as LoginPage */}
      <div
        className="hidden lg:flex lg:w-[46%] flex-col justify-between relative overflow-hidden
        /* Light mode: deep Prussian navy gradient */
        bg-[radial-gradient(ellipse_at_30%_40%,#1a4a7a,#0e3a5a_50%,#05253a_100%)]
        /* Dark mode: near‑black navy with blue undertone */
        dark:bg-[radial-gradient(ellipse_at_30%_40%,#0a1a2e,#051525_50%,#020c18_100%)]"
      >
        {/* Animated gradient sweep */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none animate-gradient-sweep
          bg-[linear-gradient(125deg,transparent_0%,rgba(124,185,244,0.15)_50%,transparent_100%)]
          dark:bg-[linear-gradient(125deg,transparent_0%,rgba(124,185,244,0.1)_50%,transparent_100%)]"
          style={{ backgroundSize: "200% 100%" }}
        />

        {/* Grain texture overlay */}
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Floating orbs */}
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary-400/20 blur-3xl animate-float-slow" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full bg-primary-300/15 blur-2xl animate-float-reverse" />
        <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-primary-700/70 blur-2xl animate-pulse" />
        <div className="absolute bottom-20 right-20 w-48 h-48 rounded-full bg-primary-500/20 blur-3xl animate-float" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-primary-600/10 blur-3xl animate-spin-slow" />

        {/* Top brand – glass card */}
        <div className="relative z-10 flex items-center gap-3 p-8" style={{ animation: "var(--animate-fade-in-down)" }}>
          <div className="transition-all duration-300 hover:scale-105">
            <LogoMark size={38} />
          </div>
          <div>
            <p className="text-white font-bold text-xl tracking-tight drop-shadow-lg">Tapiz</p>
            <p className="text-white/40 text-xs font-medium">Fakultet tehničkih nauka, UNS</p>
          </div>
        </div>
        {/* Step wizard – glassmorphic list (preserved original content) */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-8 py-6">
          {/* Illustration */}
          <div
            className="relative z-10 flex justify-center py-4"
            style={{ animation: "var(--animate-scale-in)", animationDelay: "150ms" }}
          >
            <div className="relative group">
              <div className="absolute inset-0 rounded-3xl bg-primary-400/20 blur-2xl scale-105 transition-all duration-500 group-hover:scale-110 group-hover:bg-primary-400/30" />
              <div className="relative bg-white/5 backdrop-blur-md p-6 rounded-3xl shadow-2xl border border-white/20 transition-all duration-300 group-hover:border-white/30">
                <DecorativeIllustration />
              </div>
            </div>
          </div>

          <p className="text-white/60 text-xs uppercase tracking-widest mb-6">Koraci registracije</p>
          <div className="space-y-6">
            {STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <div key={i} className="relative flex items-start gap-4 group">
                  {/* Step icon with glass background */}
                  <div className="relative z-10">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${done
                      ? "bg-white text-primary-700 shadow-lg"
                      : current
                        ? "bg-white/20 backdrop-blur-sm border-2 border-white text-white shadow-md"
                        : "bg-white/10 backdrop-blur-sm border border-white/20 text-white/40"
                      }`}>
                      {done ? <Check size={14} /> : <span>{i + 1}</span>}
                    </div>
                    {/* Connecting line */}
                    {i < STEPS.length - 1 && (
                      <div
                        className={`absolute left-5 top-10 w-px h-12 transition-all duration-500 ${i < step ? "bg-white/50" : "bg-white/15"
                          }`}
                      />
                    )}
                  </div>
                  <div className="flex-1 pt-1">
                    <p className={`text-sm font-medium transition-colors ${current || done ? "text-white" : "text-white/40"}`}>
                      {s.label}
                    </p>
                    <p className={`text-xs mt-0.5 transition-colors ${current || done ? "text-white/60" : "text-white/25"}`}>
                      {s.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom link – glassmorphic card */}
        <div className="relative z-10 p-8 border-t border-white/10">
          <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 flex items-center justify-between">
            <p className="text-white/70 text-sm">Već imate nalog?</p>
            <Link to="/login" className="text-white font-medium  transition-all hover:scale-105">Prijavite se →</Link>
          </div>
        </div>

        {/* Edge light reflections */}
        <div className="absolute top-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />
      </div>

      {/* RIGHT PANEL – unchanged (form) */}
      <div className="flex-1 flex flex-col bg-white">
        <div className="h-0.5 bg-gray-100 w-full">
          <div className="h-0.5 transition-all duration-500 ease-out" style={{ width: `${progressPct}%`, background: "var(--color-primary-700)" }} />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <div
            className="lg:hidden mb-8 text-center"
            style={{ animation: "var(--animate-fade-in-down)" }}
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3">
              <LogoMark bgClassName="fill-primary-700/80" size={50} />
            </div>
            <p className="text-sm font-semibold text-gray-900">Tapiz</p>
            <p className="text-xs text-gray-400">Fakultet tehničkih nauka, UNS</p>
          </div>
          <br />
          <div className="w-full max-w-100">
            <div className="mb-7">
              <div className="flex items-center gap-2 mb-4 lg:hidden">
                {STEPS.map((_, i) => <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= step ? "bg-primary-700" : "bg-gray-200"}`} />)}
              </div>
              <p className="text-xs font-semibold text-primary-600 uppercase tracking-widest mb-1">Korak {step + 1} od {STEPS.length}</p>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                {step === 0 && "Podaci o studiranju"}
                {step === 1 && "Lični podaci"}
                {step === 2 && "Zaštita naloga"}
              </h1>
              <p className="text-sm text-gray-400 mt-1">
                {step === 0 && "Unesite vaš smer, broj i godinu indeksa"}
                {step === 1 && "Ime, prezime i UNS email adresa"}
                {step === 2 && "Izaberite jaku lozinku za vaš nalog"}
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700" style={{ animation: "fade-in-up 0.2s ease both" }}>
                <span className="shrink-0 mt-0.5 text-red-400"><Alert size={15} /></span>{error}
              </div>
            )}

            {step === 0 && <Step0 form={form} set={set} />}
            {step === 1 && <Step1 form={form} set={set} setEmail={setEmail} />}
            {step === 2 && <Step2 form={form} set={set} showPw={showPw} setShowPw={setShowPw} showConfirm={showConfirm} setShowConfirm={setShowConfirm} />}

            <div className={`mt-7 flex gap-3 ${step > 0 ? "justify-between" : "justify-end"}`}>
              {step > 0 && <Button variant="secondary" onClick={handleBack} size="lg" icon={<ArrowLeft size={15} />}>Nazad</Button>}
              {step < 2 ? (
                <Button variant="primary" onClick={handleNext} size="lg" iconRight={<ArrowRight size={15} />} className="ml-auto">Dalje</Button>
              ) : (
                <Button variant="primary" size="lg" onClick={handleSubmit} loading={loading} icon={<Check size={15} />} className="ml-auto">
                  {loading ? "Kreiranje naloga..." : "Kreiraj nalog"}
                </Button>
              )}
            </div>

            <p className="mt-6 text-center text-sm text-gray-400 lg:hidden">
              Već imate nalog?{" "}<Link to="/login" className="font-semibold text-primary-700 hover:text-primary-800 transition-colors">Prijavite se</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}