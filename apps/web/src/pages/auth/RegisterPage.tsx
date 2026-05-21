import { useNamespace } from '../../i18n/useNamespace';
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import { authService } from "../../services/authService";
import { STEPS, defaultForm, validateStep, generateEmail, type RegisterForm } from "../../utils/register";
import { Step0 } from "../../features/auth/components/register/Step0";
import { Step1Institution } from "../../features/auth/components/register/Step1Institution";
import { Step1 } from "../../features/auth/components/register/Step1";
import { Step2 } from "../../features/auth/components/register/Step2";
import { CheckCircle, Check, Alert, ArrowLeft, ArrowRight, LogoMark } from "../../shared/components/icons";
import { Button } from "../../shared/components/ui/forms/Button";

function pad(n: number) { return String(n).padStart(2, "0"); }

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;


export default function RegisterPage() {
  const { t } = useNamespace('auth');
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
    const err = validateStep(3, form); if (err) { setError(err); return; }
    setError(""); setLoading(true);
    try {
      const grupaNum = form.grupa.trim() ? parseInt(form.grupa) : null;
      const univId = form.universityId ? parseInt(form.universityId) : null;
      const facId = form.facultyId ? parseInt(form.facultyId) : null;
      await authService.register({ smer: form.smer, indexNumber: parseInt(form.indexNumber), enrollmentYear: parseInt(form.enrollmentYear), lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim().toLowerCase(), password: form.password, grupa: grupaNum, universityId: univId, facultyId: facId });
      setSuccess(true); setTimeout(() => navigate("/login"), 2800);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? t("register.error")); setLoading(false);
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
        <div className="kicker" style={{ color: "var(--color-primary-300)", marginBottom: 8 }}>{t("register.accountCreated")}</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, letterSpacing: "-0.03em", margin: "0 0 8px", color: "var(--color-txt-1)" }}>
          {t("register.welcome")}
        </h2>
        <p style={{ fontSize: 13, color: "var(--color-txt-2)", marginBottom: 24 }}>
          {t("register.successMessage")}
        </p>
        <div style={{ height: 2, background: "var(--color-ink-400)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", inset: 0, background: "var(--color-primary-300)", animation: "progress-fill 2.8s linear both" }} />
        </div>
      </div>
    </div>
  );
  

  return (
    <>
    <SEOHead title="Registracija" description="Kreirajte nalog na Tapiz LMS platformi." canonical="/register" noIndex />
    <div className="flex min-h-screen bg-ink-100">
      {/* -- Left brand panel ----------------------------------- */}
      <div
        className="relative hidden overflow-hidden border-r border-border bg-ink-200 lg:flex lg:w-[46%] lg:flex-col"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
         {/* Brand */}
              <div className="relative z-10 flex items-center gap-3 p-10 animate-fade-in-down">
                <LogoMark size={50} className="bg-primary-900 text-white" />
                <div>
                  <div className="font-display text-[22px] font-bold tracking-tight text-txt-1">
                    Tapiz LMS
                  </div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-txt-4 mt-0.5">
                    RELEASE · v{APP_VERSION}
                  </div>
                </div>
              </div>

        {/* Center — step wizard */}
        <div
          className="flex flex-1 flex-col justify-center px-10 pb-6"
          style={{
            animation: "var(--animate-scale-in)",
            animationDelay: "100ms",
          }}
        >
          <div className="kicker mb-5 text-primary-300">
            {t("register.stepIndicator", { current: step + 1, total: STEPS.length })}
          </div>

          <h1
            className="mb-3.5 text-5xl font-semibold leading-[1.05] tracking-[-0.04em] text-txt-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t("register.headline").split(".")[0]}.<br />
            <span className="text-primary-300">
              {t("register.headline").split(".").slice(1).join(".").trim()}
            </span>
          </h1>

          <p className="mb-8 max-w-95 text-[13px] leading-[1.6] text-txt-2">
            {t("register.subheadline", { steps: STEPS.length - 1 })}
          </p>

          {/* Steps */}
          <div className="flex max-w-100 flex-col border border-border-hi">
            {STEPS.map((_, i) => {
              const done = i < step;
              const current = i === step;

              return (
                <div
                  key={i}
                  className={`grid grid-cols-[40px_1fr] items-center ${i < STEPS.length - 1
                      ? "border-b border-border"
                      : ""
                    } ${current ? "bg-ink-300" : "bg-transparent"
                    } ${current
                      ? "border-l-[3px] border-l-primary-300"
                      : done
                        ? "border-l-[3px] border-l-signal-400"
                        : "border-l-[3px] border-l-transparent"
                    }`}
                >
                  <div
                    className={`grid h-10 w-10 place-items-center border-r border-border text-[11px] ${done
                        ? "text-signal-400"
                        : current
                          ? "text-primary-300"
                          : "text-txt-4"
                      }`}
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {done ? <Check size={14} /> : pad(i + 1)}
                  </div>

                  <div className="px-3.5 py-2.5">
                    <div
                      className={`text-xs ${current
                          ? "font-semibold text-txt-1"
                          : done
                            ? "font-semibold text-txt-2"
                            : "font-normal text-txt-3"
                        }`}
                    >
                      {[t("register.steps.study"), t("register.steps.institution"), t("register.steps.personal"), t("register.steps.security")][i]}
                    </div>

                    <div
                      className="mt-0.5 text-[10px] text-txt-4"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {[t("register.stepDescriptions.study"), t("register.stepDescriptions.institution"), t("register.stepDescriptions.personal"), t("register.stepDescriptions.security")][i]}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between border-t border-border px-10 py-4"
          style={{
            animation: "var(--animate-fade-in-up)",
            animationDelay: "300ms",
          }}
        >
          <span
            className="text-[10px] tracking-[0.15em] text-txt-4"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {t("register.copyright")}
          </span>

          <Link
            to="/login"
            className="border-b border-primary-300 pb-px text-[10px] tracking-[0.12em] text-primary-300 no-underline"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            {t("register.signIn")}
          </Link>
        </div>

        {/* Decorative vertical bars */}
        <div className="pointer-events-none absolute right-7 top-1/2 flex -translate-y-1/2 gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-0.75 bg-primary-300"
              style={{
                height: 80 + i * 20,
                opacity: 0.12 + i * 0.12,
              }}
            />
          ))}
        </div>
      </div>

      {/* -- Right form panel ----------------------------------- */}
      <div className="flex flex-1 flex-col bg-ink-100 lg:border-l lg:border-border">
        {/* Progress bar */}
        <div className="h-0.5 shrink-0 bg-ink-400">
          <div
            className="h-0.5 bg-primary-300 transition-[width] duration-300 ease-in-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
          {/* Mobile: logo + steps */}
          <div
            className="mb-7 text-center lg:hidden"
            style={{ animation: "var(--animate-fade-in-down)" }}
          >
            <div
              className="mx-auto mb-3 grid h-12 w-12 place-items-center"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <LogoMark bgClassName="fill-primary-700/80" size={52} />
            </div>

            <div
              className="text-base font-bold text-txt-1"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Tapiz
            </div>

            <div className="kicker mt-1">
              {t("register.mobileTitle")}
            </div>
          </div>

          <div className="w-full max-w-110">
            {/* Step header */}
            <div className="mb-7">
              <div className="mb-3.5 flex gap-1 lg:hidden">
                {STEPS.map((_, i) => (
                  <div
                    key={i}
                    className={`h-0.5 flex-1 transition-colors duration-300 ${i <= step
                        ? "bg-primary-300"
                        : "bg-ink-400"
                      }`}
                  />
                ))}
              </div>

              <div className="kicker mb-1.5 text-primary-300">
                {t("register.stepHeader", { current: pad(step + 1), total: pad(STEPS.length) })}
              </div>

              <h1
                className="m-0 text-[26px] font-bold tracking-[-0.03em] text-txt-1"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {step === 0 && t("register.steps.study")}
                {step === 1 && t("register.steps.institution")}
                {step === 2 && t("register.steps.personal")}
                {step === 3 && t("register.steps.security")}
              </h1>

              <p
                className="mt-1.5 text-[11px] text-txt-3"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {step === 0 && t("register.stepDescriptions.study")}
                {step === 1 && t("register.stepDescriptions.institution")}
                {step === 2 && t("register.stepDescriptions.personal")}
                {step === 3 && t("register.stepDescriptions.security")}
              </p>
            </div>

            {error && (
              <div
                className="mb-5 flex items-start gap-2.5 border border-[rgba(255,122,77,.25)] border-l-[3px] border-l-warn bg-[rgba(255,122,77,.08)] px-3.5 py-3"
                style={{ animation: "var(--animate-fade-in-up)" }}
              >
                <span className="mt-px shrink-0 text-warn">
                  <Alert size={14} />
                </span>

                <span
                  className="text-xs text-warn"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {error}
                </span>
              </div>
            )}

            {step === 0 && <Step0 form={form} set={set} />}

            {step === 1 && <Step1Institution form={form} set={set} />}

            {step === 2 && (
              <Step1
                form={form}
                set={set}
                setEmail={setEmail}
              />
            )}

            {step === 3 && (
              <Step2
                form={form}
                set={set}
                showPw={showPw}
                setShowPw={setShowPw}
                showConfirm={showConfirm}
                setShowConfirm={setShowConfirm}
              />
            )}

            <div
              className={`mt-6 flex gap-2.5 ${step > 0
                  ? "justify-between"
                  : "justify-end"
                }`}
            >
              {step > 0 && (
                <Button
                  variant="secondary"
                  onClick={handleBack}
                  size="lg"
                  icon={<ArrowLeft size={14} />}
                >
                  {t("register.back")}
                </Button>
              )}

              {step < 3 ? (
                <Button
                  variant="primary"
                  onClick={handleNext}
                  size="lg"
                  iconRight={<ArrowRight size={14} />}
                  className="ml-auto"
                >
                  {t("register.next")}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleSubmit}
                  loading={loading}
                  icon={<Check size={14} />}
                  className="ml-auto"
                >
                  {loading ? t("register.creating") : t("register.create")}
                </Button>
              )}
            </div>

            <p
              className="mt-5 text-center text-[11px] text-txt-3 lg:hidden"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {t("register.alreadyHaveAccount")}{" "}
              <Link
                to="/login"
                className="border-b border-primary-300 pb-px text-primary-300"
              >
                {t("register.signInLink")}
              </Link>
            </p>
          </div>
        </div>

        {/* Bottom footer */}
        <div
          className="flex justify-between border-t border-border px-6 py-3 text-[10px] tracking-[0.12em] text-txt-4"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          <span>{t("register.formId")}</span>
          <span>ENCRYPTED · TLS 1.3</span>
        </div>
      </div>
    </div>
    </>
  );
}
