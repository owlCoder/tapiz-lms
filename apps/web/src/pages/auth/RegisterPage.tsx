import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { STEPS, defaultForm, validateStep, type RegisterForm } from "../../helpers/registerHelpers";
import { Step0, Step1, Step2 } from "../../components/auth/RegisterSteps";
import { CheckCircle, LogoMark, Check, Alert, ArrowLeft, ArrowRight } from "../../components/icons";
import { Button } from "../../components/ui/forms/Button";

export default function RegisterPage() {
  const [step, setStep]           = useState(0);
  const [form, setForm]           = useState<RegisterForm>(defaultForm);
  const [showPw, setShowPw]       = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError]         = useState("");
  const [success, setSuccess]     = useState(false);
  const [loading, setLoading]     = useState(false);
  const navigate = useNavigate();

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));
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
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between p-10 relative overflow-hidden"
        style={{ background: "linear-gradient(145deg, var(--color-primary-900) 0%, var(--color-primary-700) 60%, var(--color-primary-500) 100%)" }}>
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }} />
        <div className="relative z-10 flex items-center gap-3">
          <LogoMark />
          <div><p className="text-white font-semibold text-sm leading-tight">Evidentiraj<sup className="pl-1 font-semibold text-primary-700">BETA</sup></p><p className="text-white/50 text-xs">FTN · UNS</p></div>
        </div>
        <div className="relative z-10 space-y-5">
          <p className="text-white/60 text-xs uppercase tracking-widest mb-6">Koraci registracije</p>
          {STEPS.map((s, i) => {
            const done = i < step, current = i === step;
            return (
              <div key={i} className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${done ? "bg-white text-primary-700" : current ? "bg-white/20 border-2 border-white text-white" : "bg-white/10 border border-white/20 text-white/40"}`}>
                  {done ? <Check size={12} /> : <span>{i + 1}</span>}
                </div>
                <div>
                  <p className={`text-sm font-medium ${current || done ? "text-white" : "text-white/40"}`}>{s.label}</p>
                  <p className={`text-xs ${current || done ? "text-white/60" : "text-white/25"}`}>{s.desc}</p>
                </div>
                {i < STEPS.length - 1 && <div className="absolute" style={{ left: "2.75rem", top: `calc(${i * 5 + 4}rem)`, width: "1px", height: "2.5rem", background: i < step ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.15)" }} />}
              </div>
            );
          })}
        </div>
        <div className="relative z-10">
          <p className="text-white/50 text-sm">Već imate nalog?{" "}<Link to="/login" className="text-white font-medium hover:underline">Prijavite se</Link></p>
        </div>
        <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-white/5 pointer-events-none" />
        <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col bg-white">
        <div className="h-0.5 bg-gray-100 w-full">
          <div className="h-0.5 transition-all duration-500 ease-out" style={{ width: `${progressPct}%`, background: "var(--color-primary-700)" }} />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          <div className="lg:hidden mb-8 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3" style={{ background: "linear-gradient(135deg, var(--color-primary-700), var(--color-primary-500))" }}>
              <LogoMark />
            </div>
            <p className="text-sm font-semibold text-gray-900">Evidentiraj<sup className="pl-1 font-semibold text-primary-700">BETA</sup></p>
          </div>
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
            {step === 1 && <Step1 form={form} set={set} />}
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
