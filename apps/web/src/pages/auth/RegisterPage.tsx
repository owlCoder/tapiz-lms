import { useNamespace } from "../../i18n/useNamespace";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import { authService } from "../../services/authService";
import { STEPS, defaultForm, validateStep, generateEmail, type RegisterForm } from "../../utils/register";
import { Step1Institution } from "../../features/auth/components/register/Step1Institution";
import { Step0StudyDetails } from "../../features/auth/components/register/Step0StudyDetails";
import { Step1 } from "../../features/auth/components/register/Step1";
import { Step2 } from "../../features/auth/components/register/Step2";
import { Check, ArrowLeft, ArrowRight, LogoMark } from "../../shared/components/icons";
import { FormError } from "../../shared/components/ui/feedback/FormError";
import { Button } from "../../shared/components/ui/forms/Button";
import { RegisterSuccessView } from "../../features/auth/components/register/RegisterSuccessView";
import { RegisterSidePanel } from "../../features/auth/components/register/RegisterSidePanel";

function pad(n: number) { return String(n).padStart(2, "0"); }

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;


export default function RegisterPage() {
  const { t } = useNamespace("auth");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegisterForm>(defaultForm);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [emailManuallyEdited, setEmailManuallyEdited] = useState(false);
  const stepTitles = [t("register.steps.institution"), t("register.steps.study"), t("register.steps.personal"), t("register.steps.security")];
  const stepDescriptions = [
    t("register.stepDescriptions.institution"),
    t("register.stepDescriptions.study"),
    t("register.stepDescriptions.personal"),
    t("register.stepDescriptions.security"),
  ];

  const set = (k: string, v: string) => {
    setForm(p => {
      const next = { ...p, [k]: v };
      if (!emailManuallyEdited && ["lastName", "studyProgramShortName", "indexNumber", "enrollmentYear"].includes(k)) {
        const auto = generateEmail(
          k === "lastName" ? v : next.lastName,
          k === "studyProgramShortName" ? v : next.studyProgramShortName,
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
      await authService.register({ studyProgramId: parseInt(form.studyProgramId), indexNumber: parseInt(form.indexNumber), enrollmentYear: parseInt(form.enrollmentYear), lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim().toLowerCase(), password: form.password, grupa: grupaNum, universityId: univId, facultyId: facId });
      setSuccess(true); setTimeout(() => navigate("/login"), 2800);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      setError(ax.response?.data?.message ?? t("register.error")); setLoading(false);
    }
  };

  if (success) return <RegisterSuccessView t={t} />;
  

  return (
    <>
    <SEOHead title="Registracija" description="Kreirajte nalog na Tapiz LMS platformi." canonical="/register" noIndex />
    <div className="flex min-h-screen bg-ink-100">
      <RegisterSidePanel step={step} stepsCount={STEPS.length} appVersion={APP_VERSION} />

      {/* -- Right form panel ----------------------------------- */}
      <div className="flex flex-1 flex-col bg-ink-100 lg:border-l lg:border-border">
        {/* Progress bar */}
        <div className="h-0.5 shrink-0 bg-ink-400">
          <div
            className="h-0.5 bg-primary-300 transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
          {/* Mobile: logo + steps */}
          <div
            className="mb-7 text-center lg:hidden animate-fade-in-down"
          >
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center font-display">
              <LogoMark bgClassName="fill-primary-700/80" size={52} />
            </div>

            <div className="text-base font-display font-bold text-txt-1">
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
                className="m-0 text-[26px] font-display font-bold tracking-[-0.03em] text-txt-1"
              >
                {stepTitles[step]}
              </h1>

              <p className="mt-1.5 text-[11px] text-txt-3 font-mono">
                {stepDescriptions[step]}
              </p>
            </div>

            <FormError message={error} className="mb-5" />

            {step === 0 && <Step1Institution form={form} set={set} />}

            {step === 1 && <Step0StudyDetails form={form} set={set} />}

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
              className="mt-5 text-center text-[11px] text-txt-3 font-mono lg:hidden"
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
          className="flex justify-between border-t border-border px-6 py-3 text-[10px] tracking-[0.12em] text-txt-4 font-mono"
        >
          <span>{t("register.formId")}</span>
          <span>ENCRYPTED · TLS 1.3</span>
        </div>
      </div>
    </div>
    </>
  );
}
