import { useNamespace } from "../../i18n/useNamespace";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useState } from "react";
import { Link } from "react-router-dom";

import { authService } from "@tapizlabs/sdk/auth";
import { STEPS, defaultForm, validateStep, generateEmail, type RegisterForm } from "../../utils/register";
import { Step1Institution, Step0StudyDetails, Step1, Step2 } from "../../features/auth";
import { Check, ArrowLeft, ArrowRight } from "@tapizlabs/ui";
import { AuthLayout } from "../../features/auth/components/layout/AuthLayout";
import { BotCheck, useBotCheck } from "../../features/auth/bot-check";
import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { PendingApprovalView, RegisterSidePanel } from "../../features/auth";
import { useApiError } from "../../shared/hooks/useApiError";

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function RegisterPage() {
  const { t } = useNamespace("auth");
  const { resolveApiError } = useApiError();
  const botCheck = useBotCheck();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<RegisterForm>(defaultForm);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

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


  const handleNext = () => { const err = validateStep(step, form); if (err) { setError(t(err)); return; } setError(""); setStep(s => s + 1); };
  const handleBack = () => { setError(""); setStep(s => s - 1); };

  const handleSubmit = async () => {
    const err = validateStep(3, form); if (err) { setError(t(err)); return; }
    setError(""); setLoading(true);
    try {
      const grupaNum = form.grupa.trim() ? parseInt(form.grupa) : null;
      const univId = form.universityId ? parseInt(form.universityId) : null;
      const facId = form.facultyId ? parseInt(form.facultyId) : null;
      await authService.register({ studyProgramId: parseInt(form.studyProgramId), indexNumber: parseInt(form.indexNumber), enrollmentYear: parseInt(form.enrollmentYear), lastName: form.lastName.trim(), firstName: form.firstName.trim(), email: form.email.trim().toLowerCase(), password: form.password, grupa: grupaNum, universityId: univId, facultyId: facId }, await botCheck.solution());
      setSuccess(true);
    } catch (err: unknown) {
      botCheck.renew();
      setError(resolveApiError(err, t("register.error"))); setLoading(false);
    }
  };

  if (success) return <PendingApprovalView t={t} />;
  

  return (
    <>
    <SEOHead title="Registracija" description="Kreirajte nalog na Tapiz LMS platformi." canonical="/register" noIndex />
    <AuthLayout wide aside={<RegisterSidePanel step={step} stepsCount={STEPS.length} />}>
      <Link to="/login" className="auth-textlink mb-4 self-start">
        <ArrowLeft size={14} /> {t("common.backToLogin")}
      </Link>
      {/* The bar stands in for the side panel on narrow screens. */}
      <div className="mb-5 flex gap-1 lg:hidden" aria-hidden="true">
        {STEPS.map((_, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-primary-300" : "bg-ink-300"}`} />
        ))}
      </div>
          <div className="w-full max-w-110">
            {/* Step header */}
            <div className="mb-7">
              <div className="kicker mb-1.5 text-primary-300">
                {t("register.stepHeader", { current: pad(step + 1), total: pad(STEPS.length) })}
              </div>

              <h1
                className="auth-title"
              >
                {stepTitles[step]}
              </h1>

              <p className="auth-subtitle">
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

            {step === 3 && <div className="mt-4"><BotCheck status={botCheck.status} onRetry={botCheck.renew} /></div>}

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

          </div>
    </AuthLayout>
    </>
  );
}
