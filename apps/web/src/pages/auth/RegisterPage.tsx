import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authService } from "../../services/authService";
import { LogoMark, AlertIcon, MailIcon, LockIcon, EyeOffIcon, EyeIcon, ArrowRightIcon, SpinnerIcon } from "../../components/icons";
import { ChevronDownIcon, StepDoneIcon, HashIcon, CalendarIcon, UserIcon, ArrowLeftIcon, CheckCircleIcon } from "../../components/icons/AuthIcons";

// ─── Constants ────────────────────────────────────────────────────────────────

const SMERS = ["PR", "RN", "SI", "IT", "AR", "MR"];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 2012 + 1 }, (_, i) => CURRENT_YEAR - i);

const STEPS = [
  { label: "Studije", desc: "Smer i indeks" },
  { label: "Lični podaci", desc: "Ime i kontakt" },
  { label: "Lozinka", desc: "Pristup nalogu" },
];

// ─── Field wrappers ───────────────────────────────────────────────────────────

function FieldWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10">
        {icon}
      </span>
      {children}
    </div>
  );
}

function SelectWrapper({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10">
        {icon}
      </span>
      {children}
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
        <ChevronDownIcon />
      </span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    smer:           "PR",
    indexNumber:    "",
    enrollmentYear: String(CURRENT_YEAR),
    lastName:       "",
    firstName:      "",
    email:          "",
    password:       "",
    confirmPassword:"",
  });
  const [showPw, setShowPw]         = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error,   setError]         = useState("");
  const [success, setSuccess]       = useState(false);
  const [loading, setLoading]       = useState(false);
  const navigate = useNavigate();

  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const validateStep = (s: number): string | null => {
    if (s === 0) {
      const idx = parseInt(form.indexNumber);
      if (isNaN(idx) || idx < 1 || idx > 300) return "Broj indeksa mora biti između 1 i 300";
    }
    if (s === 1) {
      if (!form.lastName.trim() || !form.firstName.trim()) return "Ime i prezime su obavezni";
      if (!form.email.endsWith("@uns.ac.rs")) return "Email mora završavati sa @uns.ac.rs";
    }
    if (s === 2) {
      if (form.password.length < 6) return "Lozinka mora imati najmanje 6 karaktera";
      if (form.password !== form.confirmPassword) return "Lozinke se ne poklapaju";
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) { setError(err); return; }
    setError("");
    setStep((s) => s + 1);
  };

  const handleBack = () => {
    setError("");
    setStep((s) => s - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStep(2);
    if (err) { setError(err); return; }
    setError("");
    setLoading(true);
    try {
      await authService.register({
        smer: form.smer,
        indexNumber: parseInt(form.indexNumber),
        enrollmentYear: parseInt(form.enrollmentYear),
        lastName: form.lastName.trim(),
        firstName: form.firstName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2800);
    } catch (err: unknown) {
      const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
      setError(axiosErr.response?.data?.message ?? "Greška pri registraciji");
      setLoading(false);
    }
  };

  // Progress percentage
  const progressPct = ((step + (success ? 1 : 0)) / STEPS.length) * 100;

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 w-full max-w-sm text-center"
          style={{ animation: "fade-in-up 0.4s ease both" }}
        >
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-600"
            style={{ background: "var(--color-primary-50)" }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary-700)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Nalog kreiran!</h2>
          <p className="text-sm text-gray-500 mb-6">
            Uspešno ste se registrovali. Za trenutak ćete biti preusmereni na prijavu.
          </p>
          <div className="w-full bg-gray-100 rounded-full h-1 overflow-hidden">
            <div
              className="h-1 rounded-full"
              style={{
                background: "var(--color-primary-700)",
                width: "100%",
                animation: "progress-fill 2.8s linear both",
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* ── Left panel ── */}
      <div
        className="hidden lg:flex lg:w-[46%] flex-col justify-between p-10 relative overflow-hidden"
        style={{ background: "linear-gradient(145deg, var(--color-primary-900) 0%, var(--color-primary-700) 60%, var(--color-primary-500) 100%)" }}
      >
        {/* Noise */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}/>

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <LogoMark />
          <div>
            <p className="text-white font-semibold text-sm leading-tight">Evidencija Prisustva</p>
            <p className="text-white/50 text-xs">FTN · UNS</p>
          </div>
        </div>

        {/* Steps progress (left panel) */}
        <div className="relative z-10 space-y-5">
          <p className="text-white/60 text-xs uppercase tracking-widest mb-6">Koraci registracije</p>
          {STEPS.map((s, i) => {
            const done    = i < step;
            const current = i === step;
            return (
              <div key={i} className="flex items-center gap-4">
                {/* Step circle */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                  done    ? "bg-white text-primary-700"
                  : current ? "bg-white/20 border-2 border-white text-white"
                  : "bg-white/10 border border-white/20 text-white/40"
                }`}>
                  {done ? <StepDoneIcon /> : <span>{i + 1}</span>}
                </div>
                <div>
                  <p className={`text-sm font-medium ${current || done ? "text-white" : "text-white/40"}`}>
                    {s.label}
                  </p>
                  <p className={`text-xs ${current || done ? "text-white/60" : "text-white/25"}`}>
                    {s.desc}
                  </p>
                </div>
                {/* Connector line */}
                {i < STEPS.length - 1 && (
                  <div className="absolute" style={{
                    left: "2.75rem",
                    top: `calc(${i * 5 + 4}rem)`,
                    width: "1px",
                    height: "2.5rem",
                    background: i < step ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.15)",
                  }}/>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom */}
        <div className="relative z-10">
          <p className="text-white/50 text-sm">Već imate nalog?{" "}
            <Link to="/login" className="text-white font-medium hover:underline">Prijavite se</Link>
          </p>
        </div>

        {/* Decorative */}
        <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-white/5 pointer-events-none"/>
        <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/5 pointer-events-none"/>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 flex flex-col bg-white">
        {/* Top progress bar */}
        <div className="h-0.5 bg-gray-100 w-full">
          <div
            className="h-0.5 transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%`, background: "var(--color-primary-700)" }}
          />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8 text-center">
            <div
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl mb-3"
              style={{ background: "linear-gradient(135deg, var(--color-primary-700), var(--color-primary-500))" }}
            >
              <LogoMark />
            </div>
            <p className="text-sm font-semibold text-gray-900">Evidencija Prisustva</p>
          </div>

          <div className="w-full max-w-100">
            {/* Step header */}
            <div className="mb-7">
              {/* Mobile steps */}
              <div className="flex items-center gap-2 mb-4 lg:hidden">
                {STEPS.map((_, i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full transition-all ${
                    i <= step ? "bg-primary-700" : "bg-gray-200"
                  }`}/>
                ))}
              </div>
              <p className="text-xs font-semibold text-primary-600 uppercase tracking-widest mb-1">
                Korak {step + 1} od {STEPS.length}
              </p>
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

            {/* Error */}
            {error && (
              <div
                className="mb-5 flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700"
                style={{ animation: "fade-in-up 0.2s ease both" }}
              >
                <span className="shrink-0 mt-0.5 text-red-400"><AlertIcon /></span>
                {error}
              </div>
            )}

            {/* ── STEP 0: Studije ── */}
            {step === 0 && (
              <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Smer</label>
                    <SelectWrapper icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>}>
                      <select
                        className="input-field pl-10 pr-8 appearance-none"
                        value={form.smer}
                        onChange={(e) => set("smer", e.target.value)}
                      >
                        {SMERS.map((s) => <option key={s}>{s}</option>)}
                      </select>
                    </SelectWrapper>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Broj indeksa</label>
                    <FieldWrapper icon={<HashIcon />}>
                      <input
                        type="number"
                        className="input-field pl-10"
                        min={1} max={300}
                        placeholder="npr. 42"
                        value={form.indexNumber}
                        onChange={(e) => set("indexNumber", e.target.value)}
                      />
                    </FieldWrapper>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Godina upisa</label>
                  <SelectWrapper icon={<CalendarIcon />}>
                    <select
                      className="input-field pl-10 pr-8 appearance-none"
                      value={form.enrollmentYear}
                      onChange={(e) => set("enrollmentYear", e.target.value)}
                    >
                      {YEARS.map((y) => <option key={y}>{y}</option>)}
                    </select>
                  </SelectWrapper>
                </div>
              </div>
            )}

            {/* ── STEP 1: Lični podaci ── */}
            {step === 1 && (
              <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Prezime</label>
                    <FieldWrapper icon={<UserIcon />}>
                      <input
                        type="text"
                        className="input-field pl-10"
                        placeholder="Prezimić"
                        value={form.lastName}
                        onChange={(e) => set("lastName", e.target.value)}
                        autoFocus
                      />
                    </FieldWrapper>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Ime</label>
                    <FieldWrapper icon={<UserIcon />}>
                      <input
                        type="text"
                        className="input-field pl-10"
                        placeholder="Ana"
                        value={form.firstName}
                        onChange={(e) => set("firstName", e.target.value)}
                      />
                    </FieldWrapper>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email adresa</label>
                  <FieldWrapper icon={<MailIcon />}>
                    <input
                      type="email"
                      className="input-field pl-10"
                      placeholder="prezime.pr.1.2026@uns.ac.rs"
                      value={form.email}
                      onChange={(e) => set("email", e.target.value)}
                      autoComplete="email"
                    />
                  </FieldWrapper>
                  <p className="mt-1.5 text-xs text-gray-400 flex items-center gap-1">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>
                    </svg>
                    Koristite UNS institucionalnu adresu (@uns.ac.rs)
                  </p>
                </div>
              </div>
            )}

            {/* ── STEP 2: Lozinka ── */}
            {step === 2 && (
              <div className="space-y-4" style={{ animation: "fade-in-up 0.3s ease both" }}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Lozinka</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <LockIcon />
                    </span>
                    <input
                      type={showPw ? "text" : "password"}
                      className="input-field pl-10 pr-10"
                      placeholder="Minimalno 6 karaktera"
                      value={form.password}
                      onChange={(e) => set("password", e.target.value)}
                      autoFocus
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
                      {showPw ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                  {/* Password strength bar */}
                  {form.password.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1">
                        {[1,2,3,4].map((lvl) => {
                          const strength = form.password.length >= 12 ? 4
                            : form.password.length >= 9 ? 3
                            : form.password.length >= 6 ? 2 : 1;
                          return (
                            <div key={lvl} className={`h-1 flex-1 rounded-full transition-all ${
                              lvl <= strength
                                ? strength >= 4 ? "bg-emerald-500"
                                  : strength >= 3 ? "bg-primary-500"
                                  : strength >= 2 ? "bg-amber-400" : "bg-red-400"
                                : "bg-gray-100"
                            }`}/>
                          );
                        })}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {form.password.length < 6 ? "Suviše kratka" :
                         form.password.length < 9 ? "Prihvatljiva" :
                         form.password.length < 12 ? "Dobra" : "Odlična"}
                      </p>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Potvrda lozinke</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <LockIcon />
                    </span>
                    <input
                      type={showConfirm ? "text" : "password"}
                      className={`input-field pl-10 pr-10 transition-colors ${
                        form.confirmPassword && form.password !== form.confirmPassword
                          ? "border-red-300 focus:ring-red-400"
                          : form.confirmPassword && form.password === form.confirmPassword
                          ? "border-emerald-400 focus:ring-emerald-400"
                          : ""
                      }`}
                      placeholder="Ponovite lozinku"
                      value={form.confirmPassword}
                      onChange={(e) => set("confirmPassword", e.target.value)}
                      autoComplete="new-password"
                    />
                    <button type="button" onClick={() => setShowConfirm(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors" tabIndex={-1}>
                      {showConfirm ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className={`mt-7 flex gap-3 ${step > 0 ? "justify-between" : "justify-end"}`}>
              {step > 0 && (
                <button type="button" onClick={handleBack} className="btn-secondary gap-1.5 px-5 py-2.5 text-sm">
                  <ArrowLeftIcon /> Nazad
                </button>
              )}
              {step < 2 ? (
                <button type="button" onClick={handleNext} className="btn-primary gap-1.5 px-5 py-2.5 text-sm ml-auto">
                  Dalje <ArrowRightIcon />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubmit({ preventDefault: () => undefined } as React.FormEvent)}
                  disabled={loading}
                  className="btn-primary gap-2 px-5 py-2.5 text-sm ml-auto"
                >
                  {loading ? <><SpinnerIcon /> Kreiranje naloga...</> : <><CheckCircleIcon /> Kreiraj nalog</>}
                </button>
              )}
            </div>

            {/* Footer */}
            <p className="mt-6 text-center text-sm text-gray-400 lg:hidden">
              Već imate nalog?{" "}
              <Link to="/login" className="font-semibold text-primary-700 hover:text-primary-800 transition-colors">
                Prijavite se
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
